#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
بيبعت أعداد الجرايد اللي نزلت النهاردة على تليجرام:
رسالة واحدة فيها سطر لكل جريدة، وبعدها ملف الـ PDF بتاع كل جريدة.

محتاج سيكرتين في الريبو: TELEGRAM_BOT_TOKEN و TELEGRAM_CHAT_ID.
لو مش موجودين السكربت بيخرج من غير مشاكل.
"""

from __future__ import annotations

import json
import os
import sys
import time
import urllib.request
import uuid
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
INDEX = ROOT / "journal" / "index.json"
API = "https://api.telegram.org/bot{token}/{method}"


def _post(url: str, data: bytes, headers: dict) -> tuple[int, str]:
    req = urllib.request.Request(url, data=data, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            return r.status, r.read().decode("utf-8", "replace")[:400]
    except Exception as exc:  # نطبع الخطأ ونكمّل
        body = ""
        try:
            body = exc.read().decode("utf-8", "replace")[:400]  # type: ignore[attr-defined]
        except Exception:
            body = str(exc)[:200]
        return 0, body


def send_message(token: str, chat: str, text: str) -> tuple[int, str]:
    import urllib.parse
    data = urllib.parse.urlencode({
        "chat_id": chat, "text": text, "disable_web_page_preview": "true",
    }).encode()
    return _post(API.format(token=token, method="sendMessage"), data,
                 {"Content-Type": "application/x-www-form-urlencoded"})


def send_document(token: str, chat: str, path: Path, caption: str,
                  filename: str | None = None) -> tuple[int, str]:
    boundary = "----journal" + uuid.uuid4().hex
    parts: list[bytes] = []

    def field(name: str, value: str) -> None:
        parts.append(
            (f"--{boundary}\r\nContent-Disposition: form-data; name=\"{name}\"\r\n\r\n"
             f"{value}\r\n").encode("utf-8"))

    field("chat_id", chat)
    if caption:
        field("caption", caption[:1000])
    fname = filename or path.name
    parts.append(
        (f"--{boundary}\r\nContent-Disposition: form-data; name=\"document\"; "
         f"filename=\"{fname}\"\r\nContent-Type: application/pdf\r\n\r\n").encode("utf-8"))
    parts.append(path.read_bytes())
    parts.append(f"\r\n--{boundary}--\r\n".encode("utf-8"))

    return _post(API.format(token=token, method="sendDocument"), b"".join(parts),
                 {"Content-Type": f"multipart/form-data; boundary={boundary}"})


def issue_line(p: dict, day_label: str) -> str:
    if p.get("cadence") == "weekly":
        return f"{p['name']} — عدد {p.get('issue_label') or p.get('issue_date')} (أسبوعية)"
    return f"{p['name']} — {day_label}"


def main() -> int:
    token = os.environ.get("TELEGRAM_BOT_TOKEN", "").strip()
    chat = os.environ.get("TELEGRAM_CHAT_ID", "").strip()
    if not token or not chat:
        print("مفيش توكن أو شات آيدي — تخطي الإرسال")
        return 0

    try:
        idx = json.loads(INDEX.read_text(encoding="utf-8"))
    except Exception:
        print("مفيش index.json — تخطي")
        return 0

    day_label = idx.get("date_label") or idx.get("date") or ""

    # في التشغيلة التكميلية بنبعت الجديد بس
    only_ids = None
    try:
        info = json.loads((Path(os.environ.get("RUNNER_TEMP", "/tmp")) / "journal-new-ids.json")
                          .read_text(encoding="utf-8"))
        if info.get("fill"):
            only_ids = set(info.get("ids") or [])
            if not only_ids:
                print("تشغيلة تكميلية من غير جديد — مفيش إرسال")
                return 0
    except Exception:
        pass
    ok = [p for p in idx.get("papers", [])
          if p.get("status") == "ok" and (ROOT / (p.get("pdf") or "")).is_file()
          and (only_ids is None or p.get("id") in only_ids)]

    if not ok:
        code, body = send_message(token, chat, "مفيش جرايد النهاردة")
        print("تليجرام (مفيش جرايد):", code, body)
        return 0

    lines = [f"جورنال اليوم — {day_label}", ""]
    for p in ok:
        lines.append(f"• {issue_line(p, day_label)} — {p['pages']} صفحة")
    code, body = send_message(token, chat, "\n".join(lines))
    print("تليجرام (الرسالة):", code, body)
    time.sleep(1)

    for p in ok:
        path = ROOT / p["pdf"]
        fname = f"{p['id']}-{p.get('issue_date') or idx.get('date')}.pdf"
        code, body = send_document(token, chat, path, issue_line(p, day_label), fname)
        print(f"تليجرام (ملف {p['name']}):", code, body)
        time.sleep(1)
    return 0


if __name__ == "__main__":
    sys.exit(main())
