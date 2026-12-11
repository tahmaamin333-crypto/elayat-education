#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""أداة باب «الدورات المتاحة» في بوابة إدارة العياط التعليمية.

بتدور على دورات حقيقية في مجال التربية والتعليم في مصر، الأولوية للجيزة،
وبتفحص كل لينك لحظة النشر: لازم الصفحة تفتح (200) ونصها يطابق اسم الدورة.
أي لينك واقف أو مش مطابق بيتشال. مفيش أي بيانات بتتألف: العنوان والجهة
واللينك بس، وأي حقل مش مقروء من المصدر بيفضل فاضي.

المخرجات: courses-available.json في جذر الريبو.
التشغيل: python3 tools/fill_available_courses.py
"""

import concurrent.futures as cf
import datetime
import hashlib
import html
import json
import os
import re
import sys
import urllib.error
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "courses-available.json")

UA = {
    "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/126.0 Safari/537.36",
    "Accept-Language": "ar,en;q=0.8",
}

MAX_ITEMS = 24
TIMEOUT = 25

# كلمات مجال التربية والتعليم: الدورة لازم عنوانها يلمس واحدة منها
EDU_AR = [
    "تعليم", "تدريس", "معلم", "معلمين", "تربوي", "تربية", "مناهج", "منهج",
    "صعوبات التعلم", "منتسوري", "رياض أطفال", "إدارة صف", "مدرس", "طلاب",
    "مدرسة", "مدارس", "تقويم", "قياس", "إرشاد طلابي", "موهبة", "موهوبين",
]
EDU_EN = [
    "education", "educational", "teacher", "teachers", "teaching", "edtech",
    "educator", "pedagogy", "classroom", "instructor", "school", "learning",
    "curriculum", "assessment", "montessori", "tutoring",
]

# كلمات البحث في مصادر الدورات
SEARCH_TERMS = ["تعليم", "تدريس", "معلم", "تربية", "مناهج", "صعوبات التعلم"]

# عناوين بتلمس كلمة تعليم بس مش في مجال التربية (لغات وتحضير لاختبارات)
DENY = ["اللغة الإنجليزية", "اللغة الانجليزية", "التحصيلي", "قدرات الجامعيين",
        "اختبار القدرات", "تحديد المستوى", "الآيلتس", "التوفل"]

# علامات إن الدورة خلصت أو الصفحة مش دورة
DEAD_MARKERS = [
    "الدورة منتهية", "انتهت الدورة", "تم إغلاق التسجيل", "التسجيل مغلق",
    "course not found", "page not found", "404 not found",
]


# ---------- أدوات نصية ----------

def norm(t):
    """توحيد النص العربي/الإنجليزي للمقارنة."""
    t = html.unescape(str(t or "")).lower()
    t = re.sub(r"[\u064B-\u0652\u0640]", "", t)  # تشكيل وتطويل
    for a, b in (("أ", "ا"), ("إ", "ا"), ("آ", "ا"), ("ة", "ه"), ("ى", "ي"),
                 ("ـ", ""), ("\u200f", ""), ("\u200e", "")):
        t = t.replace(a, b)
    t = re.sub(r"[^\w\u0600-\u06FF]+", " ", t)
    return re.sub(r"\s+", " ", t).strip()


def title_tokens(title):
    """أطول كلمتين في العنوان، للمطابقة في صفحة الدورة."""
    words = [w for w in norm(title).split() if len(w) >= 4]
    words.sort(key=len, reverse=True)
    return words[:3]


def is_education(title):
    n = norm(title)
    for bad in DENY:
        if norm(bad) in n:
            return False
    for k in EDU_AR:
        if norm(k) in n:
            return True
    for k in EDU_EN:
        if k in n:
            return True
    return False


def clean(s):
    s = re.sub(r"<[^>]+>", " ", str(s or ""))
    return re.sub(r"\s+", " ", html.unescape(s)).strip()


def fetch(url, timeout=TIMEOUT, limit=600000):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        raw = r.read(limit)
        return r.getcode(), r.geturl(), r.headers.get("Content-Type", ""), raw


# ---------- التحقق ----------

def verify(item):
    """يفتح اللينك ويتأكد إنه شغال ومطابق. بيرجع (ok, status, final_url, note)."""
    try:
        code, final, ctype, raw = fetch(item["url"])
    except urllib.error.HTTPError as e:
        return False, e.code, item["url"], "الصفحة رجّعت %s" % e.code
    except Exception as e:
        return False, 0, item["url"], "اللينك مش بيفتح: %s" % type(e).__name__

    if code != 200:
        return False, code, final, "الصفحة رجّعت %s" % code

    if item.get("kind") == "pdf":
        head = raw[:5]
        if "pdf" not in ctype.lower() and head != b"%PDF-":
            return False, code, final, "المستند مش PDF"
        return True, code, final, "المستند فتح"

    text = raw.decode("utf-8", "ignore")
    low = norm(text)
    for m in DEAD_MARKERS:
        if norm(m) in low:
            return False, code, final, "الصفحة بتقول إن الدورة مش متاحة"

    toks = title_tokens(item["title"])
    if toks and not any(t in low for t in toks):
        return False, code, final, "الصفحة مش مطابقة لعنوان الدورة"
    note = "العنوان مطابق في الصفحة"
    if "مجاني" in low:
        item["free"] = True
        note += " · مجاني"
    if "شهاده متضمنه" in low or "شهادة متضمنة" in text:
        item["cert"] = True
        note += " · بشهادة"
    return True, code, final, note


# ---------- المصادر ----------

def rwaq_candidates():
    """رواق: تصنيف التربية + مناهج وطرق التدريس + بحث بكلمات المجال."""
    out = []
    base = "https://www.rwaq.org/wp-json/wp/v2/course"
    urls = ["%s?course-category=%s&per_page=30&orderby=modified&order=desc" % (base, c)
            for c in (81, 90)]
    urls += ["%s?search=%s&per_page=20" % (base, urllib.parse.quote(t)) for t in SEARCH_TERMS]
    for u in urls:
        try:
            code, _, _, raw = fetch(u)
            data = json.loads(raw.decode("utf-8", "ignore"))
        except Exception:
            continue
        if not isinstance(data, list):
            continue
        for c in data:
            title = clean((c.get("title") or {}).get("rendered"))
            link = c.get("link") or ""
            if not title or not link.startswith("http"):
                continue
            if not is_education(title):
                continue
            out.append({
                "title": title,
                "url": link,
                "provider": "رواق",
                "source": "rwaq",
                "topic": "دورات رواق في التربية ومناهج وطرق التدريس",
                "kind": "دورة",
                "giza": False,
            })
    return out


def maharatech_candidates():
    """مهارة تك (وزارة الاتصالات): بحث بكلمات المجال، وفلترة العناوين التعليمية."""
    out = []
    for term in SEARCH_TERMS[:4]:
        u = "https://maharatech.gov.eg/course/search.php?search=%s" % urllib.parse.quote(term)
        try:
            code, _, _, raw = fetch(u)
        except Exception:
            continue
        text = raw.decode("utf-8", "ignore")
        for block in text.split('class="top_courses')[1:]:
            m = re.search(r'href="(https://maharatech\.gov\.eg/course/view\.php\?id=\d+)"', block)
            t = re.search(r"<h5>(.*?)</h5>", block, re.S)
            tag = re.search(r'<div class="tag">(.*?)</div>', block, re.S)
            if not (m and t):
                continue
            title = clean(t.group(1))
            if not title or not is_education(title):
                continue
            out.append({
                "title": title,
                "url": m.group(1),
                "provider": "مهارة تك — وزارة الاتصالات وتكنولوجيا المعلومات",
                "source": "maharatech",
                "topic": clean(tag.group(1)) if tag else "دورات مهارة تك",
                "kind": "دورة",
                "giza": False,
            })
    return out


def probe_source(name, url, note_ok, note_bad):
    """بيجرّب مصدر رسمي ويسجّل حالته من غير ما يخترع منه دورات."""
    try:
        code, _, _, _ = fetch(url, timeout=20)
        if code == 200:
            return {"id": name, "status": "ok", "note": note_ok}
        return {"id": name, "status": "blocked", "note": "%s (HTTP %s)" % (note_bad, code)}
    except Exception as e:
        return {"id": name, "status": "blocked",
                "note": "%s (%s)" % (note_bad, type(e).__name__)}


# ---------- التجميع ----------

def main():
    sources = []
    candidates = []

    rw = rwaq_candidates()
    sources.append({"id": "rwaq", "name": "رواق", "url": "https://www.rwaq.org/",
                    "status": "ok" if rw else "empty",
                    "note": "تصنيف التربية ومناهج وطرق التدريس + بحث بكلمات المجال"})
    candidates += rw

    mh = maharatech_candidates()
    sources.append({"id": "maharatech", "name": "مهارة تك", "url": "https://maharatech.gov.eg/",
                    "status": "ok" if mh else "empty",
                    "note": "منصة وزارة الاتصالات — بحث بعنوان الدورة في مجال التعليم"})
    candidates += mh

    # مصادر الجيزة الرسمية: بتتفحص وبتتسجل حالتها، ومبتنشرش منها غير دورة متحققة
    sources.append(probe_source(
        "gizaedu", "https://www.gizaedu.net/",
        "بوابة مديرية التربية والتعليم بالجيزة فتحت — مفيش فيها قائمة دورات مقروءة آليًا",
        "بوابة مديرية التربية والتعليم بالجيزة مش بترد"))
    sources.append(probe_source(
        "giza_gov", "http://giza.gov.eg/tadreebsakara.aspx",
        "صفحة التدريب على موقع محافظة الجيزة فتحت (خطة تدريب سقارة — موظفين، مش دورات معلمين)",
        "صفحة التدريب على موقع محافظة الجيزة مش بتفتح"))
    sources.append(probe_source(
        "pat_etraining", "https://www.pat.edu.eg/eTraining/",
        "منصة المعلم فتحت — قائمة الدورات جواها بعد تسجيل الدخول بس",
        "منصة المعلم مش بترد"))
    sources.append(probe_source(
        "pat", "https://www.pat.edu.eg/",
        "الأكاديمية المهنية للمعلمين فتحت — مفيش منها دورات مقروءة آليًا دلوقتي",
        "الأكاديمية المهنية للمعلمين مش بترد"))
    sources.append(probe_source(
        "moe", "https://moe.gov.eg/",
        "موقع وزارة التربية والتعليم فتح",
        "موقع وزارة التربية والتعليم رافض الطلب"))

    # شيل التكرار
    seen, uniq = set(), []
    for c in candidates:
        key = norm(c["title"])[:90]
        if key in seen:
            continue
        seen.add(key)
        uniq.append(c)

    # جيزة الأول، وبعدين رواق، وبعدين مهارة تك
    order = {"giza": 0, "rwaq": 1, "maharatech": 2}
    uniq.sort(key=lambda c: order.get(c["source"], 9))

    # فحص كل لينك
    def check(c):
        ok, code, final, note = verify(dict(c))
        c2 = dict(c)
        c2.update({"httpStatus": code, "finalUrl": final, "verifyNote": note})
        return ok, c2

    checked, kept = 0, []
    with cf.ThreadPoolExecutor(max_workers=8) as ex:
        for ok, c in ex.map(check, uniq[:MAX_ITEMS * 3]):
            checked += 1
            if not ok:
                continue
            c["id"] = "a-" + hashlib.md5((c["title"] + "|" + c["url"]).encode("utf-8")).hexdigest()[:8]
            c["free"] = c.get("free")
            c["cert"] = c.get("cert")
            c["verifiedAt"] = now_iso()
            c.pop("field_ok", None)
            kept.append(c)
            if len(kept) >= MAX_ITEMS:
                break

    for s in sources:
        s["published"] = sum(1 for k in kept if k["source"] == s["id"])

    giza_sources = [x for x in sources if x["id"].startswith(("giza", "pat"))]
    giza_note = "؛ ".join("%s: %s" % (x["id"], x["note"]) for x in giza_sources)
    data = {
        "generatedAt": now_iso(),
        "generator": "tools/fill_available_courses.py",
        "scope": "دورات في مجال التربية والتعليم داخل مصر — الأولوية للجيزة",
        "counts": {"candidates": len(uniq), "checked": checked, "published": len(kept)},
        "gizaNote": giza_note,
        "sources": sources,
        "items": kept,
    }
    if not kept and os.path.exists(OUT):
        try:
            old = json.load(open(OUT, encoding="utf-8"))
            if old.get("items"):
                print("مفيش دورة متحققة في التشغيل ده — سبت الملف القديم زي ما هو (%d دورة)" % len(old["items"]))
                for s in sources:
                    print(" source", s["id"], s["status"], "|", s["note"])
                return 0
        except Exception:
            pass
    write(data)
    print("checked=%d published=%d" % (checked, len(kept)))
    for k in kept:
        print(" -", k["source"], "|", k["title"][:70], "|", k["url"])
    for s in sources:
        print(" source", s["id"], s["status"], "|", s["note"])


def now_iso():
    return datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def write(data):
    new = json.dumps(data, ensure_ascii=False, indent=1) + "\n"
    old = ""
    if os.path.exists(OUT):
        with open(OUT, encoding="utf-8") as f:
            old = f.read()
    if old.strip() == new.strip():
        print("no change")
        return
    with open(OUT, "w", encoding="utf-8") as f:
        f.write(new)


if __name__ == "__main__":
    sys.exit(main())
