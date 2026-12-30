/* زرار «اقرأ جورنال اليوم» على الصفحة الرئيسية + اختصار في قائمة الأقسام */
(function () {
  var BLOCK = 'journal-home-block';
  var CSS = 'background:linear-gradient(135deg,#5b2a9e,#3d1a6f);color:#fff;border-radius:16px;' +
    'padding:20px 16px;margin:14px 0 18px;box-shadow:0 8px 22px rgba(91,42,158,.22);text-align:center';
  var BTN = 'display:block;box-sizing:border-box;width:100%;max-width:420px;margin:14px auto 4px;background:#f08a24;color:#2a1500;' +
    'text-decoration:none;font-weight:700;padding:16px;border-radius:14px;font-size:1.25rem;' +
    'box-shadow:0 6px 18px rgba(240,138,36,.35)';

  function inject() {
    var app = document.getElementById('app');
    if (!app) return;
    if (app.querySelector('#' + BLOCK)) return;
    var wrap = app.querySelector('.wrap') || app;
    var d = document.createElement('div');
    d.id = BLOCK;
    d.setAttribute('style', CSS);
    d.innerHTML =
      '<div style="font-size:1.2rem;font-weight:700">جورنال اليوم</div>' +
      '<div id="jrn-st" style="font-size:.92rem;opacity:.9;line-height:1.7;margin-top:4px">' +
        'أعداد الجرايد المصرية الصادرة النهاردة — صور الصفحات وتحميل PDF' +
      '</div>' +
      '<a href="journal.html" style="' + BTN + '">اقرأ جورنال اليوم</a>';
    wrap.insertBefore(d, wrap.firstChild);

    fetch('journal/index.json?t=' + Date.now())
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        var el = document.getElementById('jrn-st');
        if (!j || !el) return;
        var ok = (j.papers || []).filter(function (p) { return p.status === 'ok'; });
        el.textContent = ok.length
          ? (j.date_label || '') + ' — ' + ok.length + ' جرايد متاحة للقراءة والتحميل'
          : (j.date_label || '') + ' — الأعداد لسه مش متاحة النهاردة';
      })
      .catch(function () {});
  }

  function nav() {
    var box = document.querySelector('.fp-l .fb.r');
    if (!box || box.querySelector('a[href="journal.html"]')) return;
    var a = document.createElement('a');
    a.href = 'journal.html';
    a.textContent = 'جورنال اليوم';
    box.insertBefore(a, box.firstChild);
  }

  window.addEventListener('hashchange', function () { setTimeout(inject, 150); });
  var app = document.getElementById('app');
  if (app) { new MutationObserver(function () { inject(); }).observe(app, { childList: true }); }
  setTimeout(function () { inject(); nav(); }, 500);
  setTimeout(function () { inject(); nav(); }, 1600);
  setTimeout(nav, 3000);
})();
