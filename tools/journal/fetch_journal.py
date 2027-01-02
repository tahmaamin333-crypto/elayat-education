#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
جورنال اليوم — أداة تجيب أعداد الجرائد المصرية اليومية وتجهّزها للنشر.

تشتغل من GitHub Actions كل يوم ٥ الصبح بتوقيت القاهرة، وتكتب النتيجة في:
  journal/<YYYY-MM-DD>/<paper>/page-XX.jpg   صور الصفحات
  journal/<YYYY-MM-DD>/<paper>/thumb-XX.jpg  صور مصغّرة
  journal/<YYYY-MM-DD>/<paper>/edition.pdf   العدد كامل PDF
  journal/index.json                         بيانات القسم اللي الموقع بيقرأها
  journal/log.txt                            سجل بكل جريدة نجحت أو فشلت وليه

قاعدة أساسية: الجريدة اللي مش بنقدر نجيب عدد النهاردة بتتكتب "مش متاحة"
بالسبب، ومفيش أي صورة من عدد قديم بتتحط مكانها.
"""

from __future__ import annotations

import io
import json
import os
import re
import shutil
import sys
import traceback
import urllib.parse
from datetime import datetime, timedelta
from pathlib import Path

import pymupdf
from curl_cffi import requests as creq
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "journal"
KEEP_DAYS = 2          # عدد الأيام اللي بنحتفظ بيها (النهاردة وإمبارح)
PAGE_W = 1000          # عرض صورة الصفحة اللي بتتعرض على الموقع
THUMB_W = 300          # عرض الصورة المصغّرة
JPEG_Q = 70
THUMB_Q = 65
WEEKLY_MAX_AGE_DAYS = 21   # أقدم عدد أسبوعي نقبله
CAIRO_OFFSET_H = 2     # القاهرة UTC+2 شتاء / UTC+3 صيف — بنحسبها من التاريخ

UA = ("Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36")

AR_DAYS = ["الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت", "الأحد"]
AR_MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو",
             "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"]

AR_DIGITS = str.maketrans("٠١٢٣٤٥٦٧٨٩", "0123456789")


class Missing(Exception):
    """العدد مش متاح، والسبب بيظهر للمستخدم."""


# ---------------------------------------------------------------- helpers

def log(msg: str) -> None:
    line = f"[{datetime.now().strftime('%Y-%m-%d %H:%M:%S')}] {msg}"
    print(line, flush=True)
    try:
        OUT.mkdir(parents=True, exist_ok=True)
        with open(OUT / "log.txt", "a", encoding="utf-8") as fh:
            fh.write(line + "\n")
    except Exception:
        pass


def get(url: str, **kw):
    kw.setdefault("impersonate", "chrome")
    kw.setdefault("timeout", 60)
    kw.setdefault("allow_redirects", True)
    headers = {"User-Agent": UA, "Accept-Language": "ar,en;q=0.8"}
    headers.update(kw.pop("headers", {}) or {})
    return creq.get(url, headers=headers, **kw)


def post(url: str, **kw):
    kw.setdefault("impersonate", "chrome")
    kw.setdefault("timeout", 60)
    headers = {"User-Agent": UA, "Accept-Language": "ar,en;q=0.8"}
    headers.update(kw.pop("headers", {}) or {})
    return creq.post(url, headers=headers, **kw)


def is_challenge(resp) -> bool:
    """هل الرد ده صفحة حماية Cloudflare بدل المحتوى الحقيقي؟"""
    head = resp.content[:200]
    if head[:4] == b"%PDF":
        return False
    try:
        text = resp.text[:6000].lower()
    except Exception:
        return False
    marks = ("just a moment", "لحظة", "challenges.cloudflare.com", "cf-browser-verification",
             "attention required", "enable javascript and cookies")
    return any(m in text for m in marks)


def norm_digits(s: str) -> str:
    return (s or "").translate(AR_DIGITS)


def date_keys(d: datetime) -> list[str]:
    """أشكال كتابة التاريخ اللي بتظهر في أسامي الملفات."""
    dd, mm, yy, yyyy = d.day, d.month, d.year, d.year
    out = []
    for sep in ("-", ""):
        out += [f"{dd:02d}{sep}{mm:02d}{sep}{yyyy}", f"{dd}{sep}{mm}{sep}{yyyy}"]
        out += [f"{yyyy}{sep}{mm:02d}{sep}{dd:02d}"]
    return out


def name_has_date(name: str, d: datetime) -> bool:
    n = norm_digits(urllib.parse.unquote(name))
    return any(k in n for k in date_keys(d))


def img_bytes_to_jpeg(data: bytes, width: int, quality: int) -> bytes:
    im = Image.open(io.BytesIO(data))
    if im.mode in ("RGBA", "P", "LA"):
        im = im.convert("RGB")
    if im.width > width:
        h = round(im.height * width / im.width)
        im = im.resize((width, h), Image.LANCZOS)
    buf = io.BytesIO()
    im.save(buf, "JPEG", quality=quality, optimize=True, progressive=True)
    return buf.getvalue()


def pdf_pages_to_jpegs(pdf_bytes: bytes, width: int) -> list[bytes]:
    doc = pymupdf.open(stream=pdf_bytes, filetype="pdf")
    pages = []
    for page in doc:
        # دقة الرندر: نخلي عرض الصفحة ~1.6 ضعف العرض المطلوب ثم نصغّرها
        rect = page.rect
        zoom = max(1.2, min(4.0, (width * 1.6) / max(rect.width, 1)))
        pix = page.get_pixmap(matrix=pymupdf.Matrix(zoom, zoom), alpha=False)
        pages.append(img_bytes_to_jpeg(pix.tobytes("png"), width, JPEG_Q))
    doc.close()
    return pages


def jpegs_to_pdf(pages: list[bytes]) -> bytes:
    doc = pymupdf.open()
    for raw in pages:
        im = Image.open(io.BytesIO(raw))
        w, h = im.size
        page = doc.new_page(width=w * 0.75, height=h * 0.75)  # 96dpi -> 72dpi points
        page.insert_image(pymupdf.Rect(0, 0, w * 0.75, h * 0.75), stream=raw)
    out = doc.tobytes(garbage=4, deflate=True)
    doc.close()
    return out


# ---------------------------------------------------------------- adapters

def fetch_gomhuria(today: datetime) -> dict:
    """الجمهورية: ملف PDF بينزل على مكتبة الوسائط في موقع الجريدة."""
    api = ("https://algomhuria.gomhuriaonline.com/wp-json/wp/v2/media"
           "?per_page=60&mime_type=application/pdf&orderby=date&order=desc")
    r = get(api)
    if is_challenge(r):
        raise Missing("موقع الجمهورية محمي بحماية Cloudflare ورفض طلب السيرفر")
    if r.status_code != 200:
        raise Missing(f"واجهة موقع الجمهورية رجّعت خطأ {r.status_code}")
    items = json.loads(r.content.decode("utf-8", "surrogateescape"))

    picked = None
    for it in items:
        url = it.get("source_url") or ""
        fname = urllib.parse.unquote(url.rsplit("/", 1)[-1])
        if name_has_date(fname, today):
            picked = it
            break
    if not picked:
        raise Missing("عدد النهاردة لسه ما اتنشرش على موقع الجمهورية")

    url = urllib.parse.quote(picked["source_url"], safe=":/?&=%")
    pdf = get(url, timeout=180)
    if pdf.status_code != 200 or pdf.content[:4] != b"%PDF":
        raise Missing("ملف PDF لعدد الجمهورية مش قابل للتحميل")
    return {
        "pdf": pdf.content,
        "source": "https://algomhuria.gomhuriaonline.com/",
        "note": "",
    }


def fetch_shorouk(today: datetime) -> dict:
    """الشروق: أرشيف PDF رسمي على الموقع، والرابط بيطلع من نقطة AJAX."""
    api = "https://www.shorouknews.com/pdf/default.aspx/loadPDFfile"
    body = "{date:'%02d-%02d-%02d'}" % (today.day, today.month, today.year % 100)
    r = post(api, data=body,
             headers={"Content-Type": "application/json; charset=utf-8",
                      "X-Requested-With": "XMLHttpRequest",
                      "Referer": "https://www.shorouknews.com/pdf/default.aspx"})
    if is_challenge(r):
        raise Missing("موقع الشروق محمي بحماية Cloudflare ورفض طلب السيرفر")
    try:
        arr = json.loads(r.text)["d"]
        fname, size, title = arr[0], arr[1], arr[2]
    except Exception:
        raise Missing("أرشيف الشروق ما رجّعش بيانات العدد")
    if not fname or fname == "#":
        raise Missing("عدد النهاردة لسه ما اتنشرش في أرشيف الشروق")
    pdf_url = "https://www.shorouknews.com/uploadedfiles/issues/" + urllib.parse.quote(fname)
    pdf = get(pdf_url, timeout=180, headers={"Referer": "https://www.shorouknews.com/pdf/default.aspx"})
    if pdf.status_code != 200 or pdf.content[:4] != b"%PDF":
        raise Missing("ملف PDF لعدد الشروق مش قابل للتحميل")
    return {
        "pdf": pdf.content,
        "source": "https://www.shorouknews.com/pdf/",
        "note": norm_digits(title or "").split("-")[0].strip(),
    }


def fetch_dostor(today: datetime) -> dict:
    """الدستور: أرشيف «الدستور الورقي» المفتوح للعامة، وبيتنشر متأخر (بعد ١٠ الصبح)."""
    api = ("https://www.dostor.org/article/GetNewsPaperByDate?date="
           + today.strftime("%Y-%m-%d"))
    r = get(api, headers={"Accept": "application/json",
                          "Referer": "https://www.dostor.org/custom/digital/"})
    if is_challenge(r):
        raise Missing("عدد الدستور مفتوح للعامة في المتصفح بس — سيرفر الجريدة بيرفض طلبات السيرفرات (Cloudflare)")
    if r.status_code != 200:
        raise Missing(f"واجهة موقع الدستور رجّعت خطأ {r.status_code}")
    try:
        paper = (json.loads(r.content.decode("utf-8", "surrogateescape")) or {}).get("newspaper")
    except Exception:
        raise Missing("أرشيف الدستور ما رجّعش بيانات العدد")
    if not paper:
        raise Missing("عدد النهاردة لسه ما اتنشرش على موقع الدستور")
    url = paper.get("filePath") or paper.get("customFilePath") or ""
    if not url:
        raise Missing("أرشيف الدستور رجّع العدد من غير ملف")
    url = urllib.parse.quote(url, safe=":/?&=%")
    pdf = get(url, timeout=180)
    if pdf.status_code != 200 or pdf.content[:4] != b"%PDF":
        raise Missing("ملف PDF لعدد الدستور مش قابل للتحميل")
    return {
        "pdf": pdf.content,
        "source": "https://www.dostor.org/custom/digital/",
        "note": "",
    }


def fetch_youm7(today: datetime) -> dict:
    """اليوم السابع: العدد منشور على Issuu باسم _DD-MM-YYYY."""
    doc = "_%02d-%02d-%04d" % (today.day, today.month, today.year)
    page_url = f"https://issuu.com/youm7/docs/{doc}"
    r = get(page_url)
    if r.status_code == 404:
        raise Missing("عدد النهاردة لسه ما اتنشرش على Issuu")
    if r.status_code != 200:
        raise Missing(f"Issuu رجّع خطأ {r.status_code}")

    html = r.text
    m = re.search(r'pageCount\\?":\s*(\d+)', html)
    base = re.search(r"https://image\.isu\.pub/[A-Za-z0-9_\-]+/jpg", html)
    if not m or not base:
        raise Missing("ما قدرناش نقرا بيانات العدد من Issuu")
    count = int(m.group(1))
    base = base.group(0)

    pages = []
    for n in range(1, count + 1):
        p = get(f"{base}/page_{n}.jpg", timeout=90)
        if p.status_code != 200 or len(p.content) < 5000:
            raise Missing(f"صفحة {n} من عدد اليوم السابع مش قابلة للتحميل")
        pages.append(img_bytes_to_jpeg(p.content, PAGE_W, JPEG_Q))
    return {
        "pages": pages,
        "source": page_url,
        "note": f"{count} صفحة",
    }


def _blocked(name: str, url: str, reason: str, no_pdf_reason: str) -> None:
    """بنحاول نتأكد الموقع رافض ولا مش ناشر عدد رقمي، وبعدها بنرمي سبب واضح."""
    try:
        r = get(url, timeout=25)
        if is_challenge(r) or r.status_code == 403:
            raise Missing(reason)
        if r.status_code >= 400:
            raise Missing(no_pdf_reason)
        raise Missing(no_pdf_reason)
    except Missing:
        raise
    except Exception:
        raise Missing(reason)


def fetch_ahram(today: datetime) -> dict:
    _blocked("الأهرام", "https://gate.ahram.org.eg/daily/Index.aspx",
             "موقع الأهرام محمي بحماية Cloudflare وبيرفض طلبات السيرفرات",
             "موقع الأهرام مش بينشر العدد الورقي كملف PDF")


def fetch_ahbar(today: datetime) -> dict:
    _blocked("الأخبار", "https://www.akhbarelyom.com/",
             "موقع أخبار اليوم محمي بحماية Cloudflare وبيرفض طلبات السيرفرات",
             "موقع الجريدة (akhbarelyom.com) مش بينشر العدد الورقي كملف PDF")


def fetch_masry(today: datetime) -> dict:
    url = "https://pdf.almasryalyoum.com/al-masry-al-youm/" + today.strftime("%Y%m%d")
    r = get(url, timeout=30)
    if is_challenge(r) or r.status_code == 403:
        raise Missing("نسخة المصري اليوم الرقمية على PressReader ومحتاجة اشتراك مدفوع")
    if "prcdn" in r.text or "pressreader" in r.text.lower():
        raise Missing("نسخة المصري اليوم الرقمية على PressReader ومحتاجة اشتراك مدفوع")
    raise Missing("ما لقيناش عدد المصري اليوم بصيغة قابلة للتحميل")


def fetch_wafd(today: datetime) -> dict:
    url = ("https://www.alwafd.news/Upload/pdf/%02d-%02d-%04d/1.pdf"
           % (today.day, today.month, today.year))
    _blocked("الوفد", url, "موقع الوفد محمي بحماية Cloudflare وبيرفض طلبات السيرفرات",
             "عدد الوفد PDF مش منشور للتحميل")


def fetch_aqidati(today: datetime) -> dict:
    """عقيدتي أسبوعية: بندوّر على آخر عدد ورقي متاح (مش شرط عدد النهاردة)."""
    api = ("https://aqidati.gomhuriaonline.com/wp-json/wp/v2/media"
           "?per_page=100&mime_type=application/pdf&orderby=date&order=desc")
    try:
        r = get(api, timeout=30)
        items = json.loads(r.content.decode("utf-8", "surrogateescape")) if r.status_code == 200 else []
    except Exception:
        items = []

    best = None
    for it in items:
        fname = urllib.parse.unquote((it.get("source_url") or "").rsplit("/", 1)[-1])
        n = norm_digits(fname)
        m = re.search(r"(\d{1,2})[-_ ]?(\d{1,2})[-_ ]?(20\d{2})", n)
        if not m:
            continue
        try:
            d = datetime(int(m.group(3)), int(m.group(2)), int(m.group(1)))
        except Exception:
            continue
        if best is None or d > best[0]:
            best = (d, it)

    if best and (today - best[0]).days <= WEEKLY_MAX_AGE_DAYS:
        d, it = best
        url = urllib.parse.quote(it["source_url"], safe=":/?&=%")
        pdf = get(url, timeout=180)
        if pdf.content[:4] == b"%PDF":
            return {"pdf": pdf.content, "source": "https://aqidati.gomhuriaonline.com/",
                    "note": "", "issue_date": d}
    raise Missing("عقيدتي أسبوعية، ومفيش عدد ورقي رقمي متاح على موقعها — بتعرض مقالات بس")


PAPERS = [
    {"id": "ahram",    "name": "الأهرام",      "fetch": fetch_ahram},
    {"id": "akhbar",   "name": "الأخبار",      "fetch": fetch_ahbar},
    {"id": "gomhuria", "name": "الجمهورية",    "fetch": fetch_gomhuria},
    {"id": "shorouk",  "name": "الشروق",       "fetch": fetch_shorouk},
    {"id": "dostor",   "name": "الدستور",      "fetch": fetch_dostor},
    {"id": "masry",    "name": "المصري اليوم", "fetch": fetch_masry},
    {"id": "youm7",    "name": "اليوم السابع", "fetch": fetch_youm7},
    {"id": "wafd",     "name": "الوفد",        "fetch": fetch_wafd},
    {"id": "aqidati",  "name": "عقيدتي",       "fetch": fetch_aqidati, "cadence": "weekly"},
]


# ---------------------------------------------------------------- publish

def publish(spec: dict, data: dict, day_dir: Path, today: datetime) -> dict:
    cadence = spec.get("cadence", "daily")
    issue_date = data.get("issue_date") or today
    paper_dir = day_dir / spec["id"]
    paper_dir.mkdir(parents=True, exist_ok=True)

    pages = data.get("pages")
    if not pages:
        pages = pdf_pages_to_jpegs(data["pdf"], PAGE_W)
    if not pages:
        raise Missing("العدد اتجاب بس مفيش صفحات قابلة للعرض")

    thumbs = []
    for i, raw in enumerate(pages, start=1):
        (paper_dir / f"page-{i:02d}.jpg").write_bytes(raw)
        thumb = img_bytes_to_jpeg(raw, THUMB_W, THUMB_Q)
        (paper_dir / f"thumb-{i:02d}.jpg").write_bytes(thumb)
        thumbs.append(f"journal/{today:%Y-%m-%d}/{spec['id']}/thumb-{i:02d}.jpg")

    pdf_bytes = jpegs_to_pdf(pages)
    (paper_dir / "edition.pdf").write_bytes(pdf_bytes)

    return {
        "id": spec["id"],
        "name": spec["name"],
        "status": "ok",
        "cadence": cadence,
        "issue_date": issue_date.strftime("%Y-%m-%d"),
        "issue_label": f"{issue_date.day} {AR_MONTHS[issue_date.month - 1]} {issue_date.year}",
        "pages": len(pages),
        "thumb": thumbs[0],
        "thumbs": thumbs,
        "dir": f"journal/{today:%Y-%m-%d}/{spec['id']}",
        "pdf": f"journal/{today:%Y-%m-%d}/{spec['id']}/edition.pdf",
        "pdf_mb": round(len(pdf_bytes) / 1048576, 1),
        "source": data.get("source", ""),
        "note": data.get("note", ""),
        "fetched_at": datetime.now().strftime("%H:%M"),
    }


def entry_day(p: dict) -> str:
    """تاريخ المدخل: issue_date، وإلا التاريخ اللي في مسار المجلد."""
    d = str(p.get("issue_date") or "").strip()
    if re.fullmatch(r"\d{4}-\d{2}-\d{2}", d):
        return d
    m = re.search(r"(\d{4}-\d{2}-\d{2})", str(p.get("dir") or ""))
    return m.group(1) if m else ""


def prune(keep_dir: Path) -> None:
    """بنسيب آخر KEEP_DAYS أيام بس ونمسح الأقدم."""
    if not OUT.is_dir():
        return
    days = sorted((c for c in OUT.iterdir()
                   if c.is_dir() and re.fullmatch(r"\d{4}-\d{2}-\d{2}", c.name)),
                  key=lambda c: c.name, reverse=True)
    keep = {d.name for d in days[:KEEP_DAYS]} | {keep_dir.name}
    for child in days:
        if child.name not in keep:
            shutil.rmtree(child, ignore_errors=True)
            log(f"مسحنا مجلد قديم: {child.name}")


def main() -> int:
    now = datetime.now()  # التوقيت مضبوط على القاهرة من الـ workflow
    today = now.replace(hour=0, minute=0, second=0, microsecond=0)
    event = os.environ.get("GITHUB_EVENT_NAME", "")
    # التشغيل اليدوي (workflow_dispatch) بيمشي على نفس نوافذ الوقت،
    # عشان المشغّل الخارجي بينادي كل ساعة. لو عايز تشغيلة قسرية: force=true
    force = os.environ.get("INPUT_FORCE", "").strip().lower() in ("true", "1")

    OUT.mkdir(parents=True, exist_ok=True)
    marker = OUT / ".last_run"
    ran_flag = Path(os.environ.get("RUNNER_TEMP", "/tmp")) / "journal-ran"

    fill_mode = False
    existing: dict = {}
    prev: dict = {}
    try:
        prev = json.loads((OUT / "index.json").read_text(encoding="utf-8")) or {}
    except Exception:
        prev = {}
    # مدخلات اللي بيتصوّروا من المتصفح (mode=screenshots) بتتاخد من آخر ملف
    # مهما كان تاريخه — التشغيلة دي مسؤوليتها جرايدها هي بس، وممنوع تمسح شغل غيرها.
    shots = [p for p in (prev.get("papers") or []) if p.get("mode") == "screenshots"]
    existing = prev if prev.get("date") == today.strftime("%Y-%m-%d") else {}

    if event in ("schedule", "workflow_dispatch", "push") and not force:
        primary = 5 <= now.hour <= 7      # ٥ الصبح القاهرة (2/3 UTC حسب الفصل)
        second = 8 <= now.hour <= 12      # تشغيلة تانية بتكمّل اللي ناقص (الدستور بينشر متأخر)
        if not (primary or second):
            log(f"بره نوافذ التشغيل (الساعة {now.hour}) — مفيش شغل في التشغيلة دي")
            ran_flag.unlink(missing_ok=True)
            return 0
        already = marker.exists() and marker.read_text().strip() == today.strftime("%Y-%m-%d")
        if primary and already:
            log("شغلنا النهاردة خلاص — مفيش تكرار")
            ran_flag.unlink(missing_ok=True)
            return 0
        if second:
            if not already:
                log("مفيش تشغيلة أساسية النهاردة — التشغيلة التانية بتشتغل كأساسية")
            else:
                still_missing = [p for p in existing.get("papers", []) if p.get("status") != "ok"]
                if not still_missing:
                    log("كل الجرايد نزلت — مفيش داعي للتشغيلة التانية")
                    ran_flag.unlink(missing_ok=True)
                    return 0
                fill_mode = True
                log(f"تشغيلة تكميلية: بنحاول في {len(still_missing)} جريدة ناقصة")

    log(f"بداية التشغيل — {today:%Y-%m-%d} (تشغيل: {event or 'يدوي'})")

    day_dir = OUT / today.strftime("%Y-%m-%d")
    day_dir.mkdir(parents=True, exist_ok=True)
    results = []

    keep = {p["id"]: p for p in existing.get("papers", []) if p.get("status") == "ok"}
    new_ids = []

    for spec in PAPERS:
        if fill_mode and spec["id"] in keep:
            results.append(keep[spec["id"]])
            continue
        log(f"… {spec['name']}")
        try:
            data = spec["fetch"](today)
            entry = publish(spec, data, day_dir, today)
            new_ids.append(entry["id"])
            log(f"✔ {spec['name']}: {entry['pages']} صفحة ({entry['pdf_mb']} ميجا)")
        except Missing as exc:
            entry = {"id": spec["id"], "name": spec["name"], "status": "missing",
                     "cadence": spec.get("cadence", "daily"), "reason": str(exc)}
            log(f"✘ {spec['name']}: {exc}")
        except Exception as exc:  # أي خطأ غير متوقع ما يوقفش باقي الجرايد
            entry = {"id": spec["id"], "name": spec["name"], "status": "missing",
                     "cadence": spec.get("cadence", "daily"),
                     "reason": "حصل خطأ غير متوقع أثناء محاولة جلب العدد"}
            log(f"✘ {spec['name']}: خطأ غير متوقع — {exc}")
            traceback.print_exc()
        results.append(entry)

    # الجرايد اللي بتتصوّر من المتصفح (mode=screenshots) زي الوفد والدستور
    # مش من مسؤولية السكربت. بنحافظ على مدخلاتها زي ما هي،
    # وإلا كل تشغيلة بتكتب index.json من الأول فبتمسحها.
    today_s = today.strftime("%Y-%m-%d")
    for _p in shots:
        results = [r for r in results if r["id"] != _p.get("id")]
        d = entry_day(_p)
        if d == today_s:
            results.append(_p)
            log(f"↺ محتفظ بمدخل «{_p.get('name')}» (صور من المتصفح، حالة: {_p.get('status')})")
        else:
            # مدخل مش بتاع النهاردة مايتنقلش كإنه عدد النهاردة — يتحوّل لـ«مش متاح»
            results.append({
                "id": _p.get("id"),
                "name": _p.get("name"),
                "status": "missing",
                "cadence": _p.get("cadence", "daily"),
                "mode": "screenshots",
                "reason": "مش متاح — آخر عدد متاح بتاريخ %s" % (d or "غير معروف"),
                "stale_from": d,
            })
            log(f"✘ مدخل «{_p.get('name')}» تاريخه {d or 'غير معروف'} مش النهاردة — اتحوّل لـ«مش متاح»")

    # بوابة أمان: ممنوع index.json يطلع وفيه مدخل بيشاور على يوم تاني
    problems = []
    for _r in results:
        if _r.get("dir") and not str(_r["dir"]).startswith("journal/%s/" % today_s):
            problems.append("«%s» مجلده %s مش بتاع النهاردة" % (_r.get("name"), _r.get("dir")))
        if _r.get("status") == "ok" and _r.get("mode") == "screenshots" and entry_day(_r) != today_s:
            problems.append("«%s» صور بتاريخ %s اتحطّت كعدد النهاردة"
                            % (_r.get("name"), entry_day(_r) or "غير معروف"))
    if problems:
        log("⛔ التشغيل اتوقف: index.json كان هيطلع بمدخلات مش بتاعة النهاردة:")
        for _x in problems:
            log("   - " + _x)
        return 1

    ok = [r for r in results if r["status"] == "ok"]
    index = {
        "generated_at": now.strftime("%Y-%m-%d %H:%M"),
        "date": today.strftime("%Y-%m-%d"),
        "date_label": f"{AR_DAYS[today.weekday()]} {today.day} {AR_MONTHS[today.month - 1]} {today.year}",
        "available": len(ok),
        "total": len(results),
        "papers": results,
    }
    (OUT / "index.json").write_text(json.dumps(index, ensure_ascii=False, indent=1),
                                    encoding="utf-8")
    marker.write_text(today.strftime("%Y-%m-%d"), encoding="utf-8")
    ran_flag.write_text(today.strftime("%Y-%m-%d"), encoding="utf-8")
    try:
        (Path(os.environ.get("RUNNER_TEMP", "/tmp")) / "journal-new-ids.json").write_text(
            json.dumps({"fill": fill_mode, "ids": new_ids}, ensure_ascii=False), encoding="utf-8")
    except Exception:
        pass
    prune(day_dir)
    log(f"خلصنا: {len(ok)} من {len(results)} جرايد متاحة")
    return 0


if __name__ == "__main__":
    sys.exit(main())


