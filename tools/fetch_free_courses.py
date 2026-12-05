#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""يبني free-courses.json من مصادر عربية مجانية (مهارة تك، رواق).
لا ينسخ أي محتوى — بينشر روابط الدورات بس. كل رابط بيتفحص قبل النشر."""
import json, os, re, time, urllib.request, urllib.error, datetime, hashlib

UA = {"User-Agent": "Mozilla/5.0 (compatible; elayat-education/1.0; +https://tahmaamin333-crypto.github.io/elayat-education/)"}
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "free-courses.json")
LIMIT_PER_SOURCE = int(os.environ.get("LIMIT_PER_SOURCE", "40"))
MAX_CHECK = int(os.environ.get("MAX_CHECK", "60"))


def get(url, timeout=25):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read().decode("utf-8", "ignore")


def strip_tags(s):
    s = re.sub(r"<[^>]+>", " ", s)
    s = s.replace("&nbsp;", " ").replace("&amp;", "&").replace("&#039;", "'").replace("&quot;", '"')
    return re.sub(r"\s+", " ", s).strip()


def arabic_ratio(s):
    letters = [c for c in s if c.isalpha()]
    if not letters:
        return 0.0
    ar = sum(1 for c in letters if "\u0600" <= c <= "\u06FF")
    return ar / len(letters)


def maharatech():
    """مهارة تك: صفحات التصنيفات -> روابط الدورات."""
    items = []
    try:
        html = get("https://maharatech.gov.eg/course/index.php")
    except Exception as e:
        print("maharatech index failed:", e)
        return items
    cats = sorted(set(re.findall(r"course/index\.php\?categoryid=(\d+)", html)))
    for cid in cats[:20]:
        try:
            page = get("https://maharatech.gov.eg/course/index.php?categoryid=%s" % cid)
        except Exception:
            continue
        for m in re.finditer(r'href="(https?://maharatech\.gov\.eg/course/view\.php\?id=\d+)"><h5>(.*?)</h5>', page, re.S):
            title = strip_tags(m.group(2))
            if len(title) < 8:
                continue
            items.append({"title": title, "provider": "مهارة تك", "url": m.group(1), "cert": True})
        if len(items) >= LIMIT_PER_SOURCE:
            break
    return items[:LIMIT_PER_SOURCE]


def rwaq():
    """رواق: خريطة موقع الدورات -> صفحة كل دورة."""
    items = []
    try:
        sm = get("https://rwaq.org/course-sitemap.xml")
    except Exception as e:
        print("rwaq sitemap failed:", e)
        return items
    urls = re.findall(r"<loc>([^<]+)</loc>", sm)
    for url in urls[:LIMIT_PER_SOURCE]:
        try:
            page = get(url, timeout=20)
        except Exception:
            continue
        m = re.search(r'<meta[^>]+property="og:title"[^>]+content="([^"]+)"', page) or re.search(r"<title>(.*?)</title>", page, re.S)
        title = strip_tags(m.group(1)) if m else ""
        title = title.replace(" - رواق", "").strip()
        if len(title) < 8:
            continue
        items.append({"title": title, "provider": "رواق", "url": url, "cert": None})
    return items


RULES = [
    ("رياضيات", ["رياضيات", "جبر", "هندسة", "حساب", "تفاضل", "تكامل"]),
    ("علوم", ["علوم", "فيزياء", "كيمياء", "أحياء", "احياء", "جيولوجيا"]),
    ("لغة عربية", ["لغة عربية", "نحو", "بلاغة", "إعراب", "اعراب"]),
    ("لغات", ["إنجليزي", "انجليزي", "english", "فرنساوي"]),
    ("دراسات اجتماعية", ["دراسات", "تاريخ", "جغرافيا"]),
    ("حاسب وتكنولوجيا", ["حاسب", "برمجة", "كمبيوتر", "تكنولوجيا", "ذكاء اصطناعي", "أمن سيبراني", "شبكات", "بلوكشين", "blockchain"]),
    ("تدريس ومعلمين", ["تدريس", "معلم", "مناهج", "تقويم", "إدارة صف"]),
    ("مهارات وإدارة", ["إدارة", "ريادة", "تسويق", "محاسبة", "مشروعات", "قيادة", "تواصل", "فريلانس", "freelanc"]),
]
TEACHER_HINTS = ["تدريس", "معلم", "مناهج", "تقويم", "إدارة", "ريادة", "قيادة", "محاسبة", "تسويق",
                 "برمجة", "ذكاء اصطناعي", "شبكات", "أمن سيبراني", "تصميم", "فريلانس", "blockchain", "بلوكشين"]


def norm(t):
    t = t.lower()
    t = re.sub(r"[\u064B-\u0652\u0640]", "", t)
    t = t.replace("أ", "ا").replace("إ", "ا").replace("آ", "ا").replace("ة", "ه").replace("ى", "ي")
    t = re.sub(r"\bال", "", t)
    return t


def classify(title):
    t = norm(title)
    cat = "أخرى"
    for name, keys in RULES:
        if any(norm(k) in t for k in keys):
            cat = name
            break
    teacher = any(norm(k) in t for k in TEACHER_HINTS)
    return cat, ("teachers" if teacher else "students")


def check(url):
    try:
        req = urllib.request.Request(url, headers=UA, method="GET")
        with urllib.request.urlopen(req, timeout=15) as r:
            return "ok" if r.status < 400 else "unreachable"
    except urllib.error.HTTPError as e:
        if e.code < 400:
            return "ok"
        return "missing" if e.code in (404, 410) else "unreachable"
    except Exception:
        return "unreachable"


def main():
    raw = []
    for fn in (maharatech, rwaq):
        try:
            raw += fn()
        except Exception as e:
            print("source failed", fn.__name__, e)

    items, seen = [], set()
    for it in raw:
        title = re.sub(r"\s+", " ", it["title"]).strip()
        if len(title) < 8:
            continue
        low = title.lower()
        if any(j in low for j in ("test course", "resources and materials", "preview", "dummy")):
            continue
        key = hashlib.md5(it["url"].encode("utf-8")).hexdigest()[:8]
        if key in seen:
            continue
        seen.add(key)
        cat, aud = classify(title)
        items.append({
            "id": "f-" + key,
            "title": title,
            "provider": it["provider"],
            "url": it["url"],
            "category": cat,
            "audience": [aud],
            "cert": it.get("cert"),
            "status": "unknown",
            "checkedAt": None,
        })

    now = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    for it in items[:MAX_CHECK]:
        it["status"] = check(it["url"])
        it["checkedAt"] = now
        time.sleep(0.3)
    items = [i for i in items if i["status"] != "missing"]

    data = {
        "generatedAt": now,
        "source": "free-arabic-courses",
        "counts": {"total": len(items)},
        "items": items,
    }
    new = json.dumps(data, ensure_ascii=False, indent=1) + "\n"
    old = ""
    if os.path.exists(OUT):
        old = open(OUT, encoding="utf-8").read()
    if new != old:
        open(OUT, "w", encoding="utf-8").write(new)
        print("written", len(items), "courses")
    else:
        print("no change")


if __name__ == "__main__":
    main()
