// أسئلة اليوم في قسم شؤون العاملين: 4 أسئلة وإجاباتها من ملف «175 سؤال في الموارد البشرية».
// التبديل يومي وتلقائي بحسب تاريخ اليوم (بتوقيت القاهرة)، ومفيش سؤال بيتكرر قبل ما كل الأسئلة تلف.
(function () {
  var HASH = "#/role/hr";
  var DATA = "hr-questions.json";
  var PDF = "hr-175-questions.pdf";
  var PER = 4;

  var CSS = "#hrq{margin:14px 0 10px;border:2px solid #7c4dff;border-radius:18px;padding:14px;"
    + "background:linear-gradient(160deg,#f7f2ff 0%,#fff 65%);box-shadow:0 6px 18px rgba(91,42,158,.15)}"
    + "#hrq .hrq-h{display:flex;align-items:center;gap:8px;font-weight:700;color:#3f1c72;font-size:16px;line-height:1.5}"
    + "#hrq .hrq-date{margin-inline-start:auto;font-size:12px;background:#5b2a9e;color:#fff;border-radius:999px;padding:3px 10px;font-weight:600;white-space:nowrap}"
    + "#hrq .hrq-sub{font-size:12.5px;color:#5f5b6b;margin:6px 0 10px;line-height:1.7}"
    + "#hrq details{background:#fff;border:1px solid #e3d9ff;border-radius:12px;padding:10px 12px;margin:0 0 8px}"
    + "#hrq details summary{cursor:pointer;font-weight:700;color:#3f1c72;font-size:14.5px;line-height:1.7}"
    + "#hrq details p{margin:8px 0 0;font-size:13.5px;line-height:1.9;color:#2f2b3a}"
    + "#hrq .hrq-foot{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:10px}"
    + "#hrq a.hrq-pdf{display:inline-flex;align-items:center;gap:6px;background:#5b2a9e;color:#fff;"
    + "text-decoration:none;border-radius:12px;padding:9px 12px;font-size:13px;font-weight:600}"
    + "#hrq .hrq-note{font-size:12px;color:#6b6678;line-height:1.7;flex:1 1 180px}";

  function style() {
    if (document.getElementById("hrqcss")) return;
    var s = document.createElement("style");
    s.id = "hrqcss"; s.textContent = CSS; document.head.appendChild(s);
  }

  function today() {
    var d = new Date(), o = {};
    try {
      new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo", year: "numeric", month: "2-digit", day: "2-digit" })
        .formatToParts(d).forEach(function (p) { o[p.type] = p.value; });
    } catch (e) { o.year = d.getFullYear(); o.month = d.getMonth() + 1; o.day = d.getDate(); }
    var y = +o.year, m = +o.month, dd = +o.day;
    var label = "";
    try {
      label = new Intl.DateTimeFormat("ar-EG", { timeZone: "Africa/Cairo", weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(d);
    } catch (e) { label = dd + "/" + m + "/" + y; }
    return { n: Math.floor(Date.UTC(y, m - 1, dd) / 86400000), label: label };
  }

  function el(tag, cls, txt) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (txt != null) n.textContent = txt;
    return n;
  }

  function box() {
    var b = el("div"); b.id = "hrq";
    var h = el("div", "hrq-h");
    h.appendChild(el("span", null, "🎯 أسئلة اليوم — شؤون العاملين"));
    var dt = el("span", "hrq-date", today().label);
    h.appendChild(dt);
    b.appendChild(h);
    b.appendChild(el("div", "hrq-sub", "4 أسئلة وإجاباتها من ملف «175 سؤال في الموارد البشرية» — بتتغير كل يوم لوحدها."));
    b.appendChild(el("div", null, "")).id = "hrq-list";
    var f = el("div", "hrq-foot");
    var a = el("a", "hrq-pdf", "📄 ملف 175 سؤال في الموارد البشرية (PDF)");
    a.href = PDF; a.target = "_blank"; a.rel = "noopener";
    f.appendChild(a);
    f.appendChild(el("span", "hrq-note", "الأسئلة والأجابات منقولة من الملف نفسه. الدوران تلقائي: مفيش سؤال بيتكرر قبل ما كل الأسئلة تلف."));
    b.appendChild(f);
    return b;
  }

  function paint(b, data) {
    var list = b.querySelector("#hrq-list");
    if (!list) return;
    list.innerHTML = "";
    var N = data.length - (data.length % PER);
    if (N < PER) return;
    var per = PER;
    var cycles = N / PER;
    var start = (today().n % cycles) * PER;
    for (var i = 0; i < per; i++) {
      var item = data[(start + i) % N];
      if (!item) continue;
      var d = el("details");
      var s = el("summary", null, item.q);
      d.appendChild(s);
      d.appendChild(el("p", null, item.a));
      list.appendChild(d);
    }
  }

  function mount() {
    if ((location.hash || "").indexOf(HASH) !== 0) return;
    var app = document.getElementById("app");
    if (!app) return;
    var wrap = app.querySelector(".wrap");
    if (!wrap || document.getElementById("hrq")) return;
    style();
    var b = box();
    var muted = wrap.querySelector("p.muted"), h2 = wrap.querySelector("h2");
    var anchor = muted || h2;
    if (anchor && anchor.parentNode === wrap) wrap.insertBefore(b, anchor.nextSibling);
    else wrap.insertBefore(b, wrap.firstChild);
    fetch(DATA + "?d=" + today().n, { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) { if (d && d.length) paint(b, d); })
      .catch(function () {});
  }

  function boot() {
    mount();
    if (!window.__hrqObs) {
      window.__hrqObs = 1;
      window.addEventListener("hashchange", function () { setTimeout(mount, 250); });
      setInterval(mount, 1500);
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
