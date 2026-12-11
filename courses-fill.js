// باب «الدورات المتاحة»: بيعرض الدورات اللي أداة جيت هاب لقتها وفحصت لينكاتها.
// ملف مستقل: مش بيلمس app.js ولا أي باب تاني، وبيشتغل بس على مسار #/courses.
// البيانات من courses-available.json اللي tools/fill_available_courses.py بيكتبه.
(function () {
  var DATA = "courses-available.json";
  var MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو",
    "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function isCourses() {
    return (location.hash || "").indexOf("#/courses") === 0;
  }

  function day(iso) {
    if (!iso) return "";
    var d = new Date(iso);
    if (isNaN(d.getTime())) return "";
    return d.getDate() + " " + MONTHS[d.getMonth()] + " " + d.getFullYear();
  }

  function card(c) {
    var tags = [];
    if (c.giza) tags.push('<span class="tag ok">الجيزة</span>');
    if (c.free) tags.push('<span class="tag ok">مجاني</span>');
    if (c.cert) tags.push('<span class="tag ok">بشهادة</span>');
    var kind = c.kind === "pdf" ? "مستند" : "دورة";
    return '<div class="box ccard">'
      + '<div class="cchead"><b>' + esc(c.title) + '</b><span class="tag">' + esc(kind) + '</span></div>'
      + (c.provider ? '<p class="muted">🏛️ ' + esc(c.provider) + '</p>' : '')
      + (c.topic ? '<p class="muted">' + esc(c.topic) + '</p>' : '')
      + (tags.length ? '<p class="tags">' + tags.join(" ") + '</p>' : '')
      + '<p><a class="btn sm" href="' + esc(c.url) + '" target="_blank" rel="noopener">'
      + (c.kind === "pdf" ? "افتح المستند" : "افتح صفحة الدورة") + '</a></p>'
      + '<p class="muted" style="font-size:12.5px">اتفحص اللينك: ' + esc(day(c.verifiedAt)) + '</p>'
      + '</div>';
  }

  function sourcesList(data) {
    var rows = (data.sources || []).map(function (s) {
      var st = s.status === "ok"
        ? (s.published ? s.published + " دورة اتنشرت" : "فتح بس مفيش دورات مقروءة")
        : (s.status === "empty" ? "فتح بس مفيش دورات" : "مش بترد دلوقتي");
      return '<li><b>' + esc(s.name || s.id) + '</b> — ' + esc(st) + '</li>';
    });
    return '<details class="box" style="margin:14px 0"><summary><b>المصادر اللي الأداة بتفحصها</b></summary>'
      + '<ul class="muted" style="font-size:14px;line-height:1.9">' + rows.join("") + '</ul>'
      + '<p class="muted" style="font-size:13.5px">الأداة بتشتغل من جيت هاب وبتعيد الفحص في كل تشغيل، '
      + 'وأي لينك بيقف بيتشال من الباب تلقائيًا.</p></details>';
  }

  function build(data) {
    var items = data.items || [];
    var c = data.counts || {};
    var gizaItems = items.filter(function (x) { return x.giza; });
    var html = '<div class="box" id="avc">'
      + '<div class="cchead"><b>🎯 دورات متاحة دلوقتي</b>'
      + '<span class="tag ok">' + items.length + ' دورة متحققة</span></div>'
      + '<p class="muted">دورات حقيقية في مجال التربية والتعليم من مصادر خارجية. كل لينك بيتفتح وقت النشر، '
      + 'ولو الصفحة مش شغالة أو مش مطابقة للعنوان بيتشال. آخر تحديث: ' + esc(day(data.generatedAt))
      + ' · اتفحص ' + (c.candidates || items.length) + ' لينك.</p>'
      + (gizaItems.length
        ? '<p class="muted">دورات خاصة بالجيزة: <b>' + gizaItems.length + '</b>.</p>'
        : '<p class="muted">مصادر الجيزة الرسمية (مديرية التربية والتعليم، منصة المعلم، الأكاديمية المهنية للمعلمين) '
          + 'لسه مش بتنشر قائمة دورات تتقرأ آليًا. الأداة بتحاول فيها في كل تشغيل، ولو ظهرت دورة متحققة هتظهر هنا فوق.</p>')
      + '</div>'
      + '<div class="grid cgrid" id="avcg">'
      + (items.length ? items.map(card).join("")
        : '<div class="box"><b>مفيش دورات متحققة في التشغيل ده</b>'
          + '<p class="muted">الأداة بتشيل أي لينك مش شغال، فلو كل المصادر واقعة الباب بيفضل فاضي لحد التشغيل الجاي.</p></div>')
      + '</div>'
      + sourcesList(data);
    return html;
  }

  function hideEmpty() {
    var e = document.getElementById("cl");
    if (e && (e.textContent || "").indexOf("لا توجد دورات منشورة") > -1) e.style.display = "none";
  }

  function draw() {
    if (!isCourses()) return;
    var app = document.getElementById("app");
    if (!app) return;
    var grid = document.getElementById("cg");
    if (!grid) return;
    if (document.getElementById("avc")) return;

    fetch(DATA + "?v=" + Math.floor(Date.now() / 600000), { cache: "default" })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (!isCourses()) return;
        var g = document.getElementById("cg");
        if (!g || document.getElementById("avc")) return;
        var wrap = document.createElement("div");
        wrap.innerHTML = build(data || {});
        var holder = g.parentNode;
        var anchor = g.nextSibling;
        while (wrap.firstChild) holder.insertBefore(wrap.firstChild, anchor);

        // لو مفيش دورات داخلية منشورة، شيل سطر «لا توجد دورات منشورة حالياً»
        if ((data.items || []).length) {
          hideEmpty();
          var cl = document.getElementById("cl");
          if (cl && window.MutationObserver && !cl.__avcObs) {
            cl.__avcObs = new MutationObserver(hideEmpty);
            cl.__avcObs.observe(cl, { childList: true, subtree: true, characterData: true });
          }
          setTimeout(hideEmpty, 500);
          setTimeout(hideEmpty, 1500);
        }
      })
      .catch(function () { /* لو الملف مش موجود الباب بيفضل زي ما هو */ });
  }

  window.addEventListener("hashchange", function () { setTimeout(draw, 150); });
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", draw);
  } else {
    draw();
  }
  setTimeout(draw, 700);
  setTimeout(draw, 1800);
})();
