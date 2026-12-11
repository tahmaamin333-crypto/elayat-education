// زر كبير في قسم التوجيه المالي والإداري داخل البوابة يفتح موقع القسم.
// ملف مستقل: مش بيلمس app.js ولا أي قسم تاني، وبيشتغل بس على مسار القسم.
(function () {
  var SITE_URL = "finance.html";
  var HASH = "#/role/finance";

  var css = ""
    + ".dept-cta{margin:14px 0 6px}"
    + ".dept-cta a{display:flex;align-items:center;gap:12px;text-decoration:none;"
    + "background:linear-gradient(150deg,#5b2a9e 0%,#3f1c72 70%);color:#fff;"
    + "border-radius:16px;padding:16px 18px;box-shadow:0 4px 14px rgba(91,42,158,.28)}"
    + ".dept-cta a:active{transform:translateY(1px)}"
    + ".dept-cta .ic{font-size:30px;line-height:1}"
    + ".dept-cta b{display:block;font-size:18px;margin-bottom:2px}"
    + ".dept-cta small{display:block;font-size:13.5px;color:#e9e1ff}"
    + ".dept-cta .arrow{margin-inline-start:auto;font-size:22px;opacity:.85}";

  function addStyle() {
    if (document.getElementById("dept-cta-css")) return;
    var s = document.createElement("style");
    s.id = "dept-cta-css";
    s.textContent = css;
    document.head.appendChild(s);
  }

  function inject() {
    if (location.hash.indexOf(HASH) !== 0) return;
    var app = document.getElementById("app");
    if (!app || app.querySelector(".dept-cta")) return;
    var wrap = app.querySelector(".wrap");
    if (!wrap) return;
    addStyle();
    var box = document.createElement("div");
    box.className = "dept-cta";
    var a = document.createElement("a");
    a.href = SITE_URL;
    a.innerHTML = '<span class="ic" aria-hidden="true">\uD83D\uDCBC</span>'
      + '<span><b>افتح موقع قسم التوجيه المالي والإداري</b>'
      + '<small>الأبواب والمستندات وخطوات الإجراء في صفحة واحدة</small></span>'
      + '<span class="arrow" aria-hidden="true">\u2039</span>';
    box.appendChild(a);
    var crumb = wrap.querySelector(".crumb");
    if (crumb && crumb.nextSibling) wrap.insertBefore(box, crumb.nextSibling);
    else wrap.insertBefore(box, wrap.firstChild);
  }

  document.addEventListener("DOMContentLoaded", inject);
  window.addEventListener("hashchange", function () { setTimeout(inject, 50); });
  var app = document.getElementById("app");
  if (app && window.MutationObserver) {
    new MutationObserver(inject).observe(app, { childList: true });
  }
  inject();
})();
