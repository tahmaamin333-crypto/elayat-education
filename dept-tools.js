/* أدوات الأقسام: نموذج داخل صفحة القسم يبعت البيانات على سجل القسم الخاص.
   كل قسم له ورقة خاصة بيه. الزائر مش بيشوف الورقة ولا بيانات حد تاني. */
(function () {
  var EXEC = "https://script.google.com/macros/s/AKfycbyTr7VBNpeORUXmRWFIkvqBs6ue4Rw8gzmD2cqG9i84OK5w5TLnp6tiZxdyHIAfkXk/exec";

  var DEPTS = {
    "follow": { sheet: "1v-6m1ynnaJB42HBROo4B-g-uAVebXUWrCFKmnKiSCiM", name: "المتابعة" },
    "plan":   { sheet: "1XTXa6DL_e_Vgi3XQYQ1h0JhtPOhszHEEVOJaPzcuh3I", name: "التخطيط" },
    "hr":     { sheet: "1LJ_z0eQx8oDXd-ToKCNwy4JYyM7dseaPsyzI8FG0GfQ", name: "شؤون العاملين" },
    "pr":     { sheet: "1nPpu4srg4kUaOe5kMQDOEjziEooGPf-uspWvRUtTuHs", name: "العلاقات العامة" },
    "pay":    { sheet: "1UKG6x34pfW0BiDiMX_YawDK9ootCZsfdWeyCQ5r_LMA", name: "الحسابات والصرف" }
  };

  var ROUTES = { "follow": "#/role/follow", "plan": "#/role/plan", "hr": "#/role/hr", "pr": "#/pr", "pay": "#/pay" };

  var CSS = ""
    + "#depttool{margin:14px 0;border-radius:16px;padding:16px 15px;background:#fff;"
    + "border:1px solid #d9e2ec;box-shadow:0 4px 14px rgba(16,42,67,.08)}"
    + "#depttool h3{margin:0 0 4px;font-size:17px;color:#0d3b66}"
    + "#depttool .dt-sub{font-size:13px;color:#55677a;margin:0 0 12px;line-height:1.7}"
    + "#depttool label{display:block;font-size:13.5px;font-weight:700;color:#22384d;margin:10px 0 4px}"
    + "#depttool input,#depttool select,#depttool textarea{width:100%;box-sizing:border-box;"
    + "padding:11px 12px;border:1px solid #c7d3e0;border-radius:10px;font-size:15px;"
    + "font-family:inherit;background:#fbfdff;color:#12263a}"
    + "#depttool textarea{min-height:80px;resize:vertical}"
    + "#depttool .dt-row{display:flex;gap:10px}"
    + "#depttool .dt-row>div{flex:1}"
    + "#depttool button{display:block;width:100%;margin-top:14px;padding:14px;border:0;border-radius:12px;"
    + "background:linear-gradient(150deg,#0d5c4a,#0a4638);color:#fff;font-size:16px;font-weight:700;"
    + "font-family:inherit;cursor:pointer}"
    + "#depttool button:active{transform:translateY(1px)}"
    + "#depttool button[disabled]{opacity:.6}"
    + "#depttool .dt-note{font-size:12.5px;color:#66788a;margin-top:10px;line-height:1.7}"
    + "#depttool .dt-ok{margin-top:12px;padding:12px;border-radius:10px;background:#e7f7ee;"
    + "color:#0a5c37;font-size:14px;font-weight:700;display:none}"
    + "#depttool .dt-err{margin-top:12px;padding:12px;border-radius:10px;background:#fdeceb;"
    + "color:#a02419;font-size:14px;font-weight:700;display:none}"
    + "#depttool .dt-frame{position:absolute;width:0;height:0;border:0;visibility:hidden}";

  function routeKey() {
    var h = location.hash || "";
    for (var k in ROUTES) { if (h.indexOf(ROUTES[k]) === 0) return k; }
    return null;
  }

  function addStyle() {
    if (document.getElementById("depttool-css")) return;
    var s = document.createElement("style");
    s.id = "depttool-css";
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  function esc(v) { return String(v == null ? "" : v).replace(/[&<>"]/g, function (c) { return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]; }); }

  function build(key) {
    var d = DEPTS[key];
    var wrap = document.createElement("div");
    wrap.id = "depttool";
    wrap.innerHTML = ""
      + '<h3>\uD83D\uDCDD \u0623\u062F\u0627\u0629 \u0627\u0644\u0639\u0645\u0644 \u2014 \u0642\u0633\u0645 ' + esc(d.name) + "</h3>"
      + '<p class="dt-sub">\u0627\u0645\u0644\u0623 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0648\u0627\u0628\u0639\u062A\u0647\u0627\u060C \u0648\u062A\u062F\u062E\u0644 \u0645\u0628\u0627\u0634\u0631\u0629 \u0641\u064A \u0633\u062C\u0644 \u0627\u0644\u0642\u0633\u0645 \u0627\u0644\u062E\u0627\u0635. \u0627\u0644\u0633\u062C\u0644 \u0645\u0634 \u0645\u062A\u0627\u062D \u0644\u0644\u0632\u0648\u0627\u0631 \u0648\u0644\u0627 \u0644\u0623\u064A \u062D\u062F \u062A\u0627\u0646\u064A.</p>'
      + '<form id="dtform" novalidate>'
      + '<label for="dt-school">\u0627\u0633\u0645 \u0627\u0644\u0645\u062F\u0631\u0633\u0629 / \u0627\u0644\u062C\u0647\u0629</label>'
      + '<input id="dt-school" name="school" required placeholder="\u0627\u0643\u062A\u0628 \u0627\u0633\u0645 \u0627\u0644\u0645\u062F\u0631\u0633\u0629">'
      + '<div class="dt-row">'
      + '<div><label for="dt-period">\u0627\u0644\u0641\u062A\u0631\u0629</label><input id="dt-period" name="period" placeholder="\u0645\u062B\u0644\u0627: \u062F\u064A\u0633\u0645\u0628\u0631"></div>'
      + '<div><label for="dt-opened">\u062A\u0627\u0631\u064A\u062E \u0627\u0644\u0641\u062A\u062D</label><input id="dt-opened" name="opened" type="date"></div>'
      + "</div>"
      + '<label for="dt-owner">\u0627\u0644\u0645\u0633\u0624\u0648\u0644 \u0639\u0646 \u0627\u0644\u0645\u062A\u0627\u0628\u0639\u0629</label>'
      + '<input id="dt-owner" name="owner" placeholder="\u0627\u0633\u0645 \u0627\u0644\u0645\u0633\u0624\u0648\u0644">'
      + '<label for="dt-status">\u062D\u0627\u0644\u0629 \u0627\u0644\u0628\u0646\u0648\u062F</label>'
      + '<select id="dt-status" name="status">'
      + '<option value="">\u0627\u062E\u062A\u0631 \u0627\u0644\u062D\u0627\u0644\u0629</option>'
      + '<option value="\u062A\u0645">\u062A\u0645</option>'
      + '<option value="\u062C\u0627\u0631\u064A">\u062C\u0627\u0631\u064A</option>'
      + '<option value="\u0645\u062A\u0623\u062E\u0631">\u0645\u062A\u0623\u062E\u0631</option>'
      + '<option value="\u0644\u0645 \u064A\u0628\u062F\u0623">\u0644\u0645 \u064A\u0628\u062F\u0623</option>'
      + "</select>"
      + '<label for="dt-notes">\u0645\u0644\u0627\u062D\u0638\u0627\u062A</label>'
      + '<textarea id="dt-notes" name="notes" placeholder="\u0645\u0644\u0627\u062D\u0638\u0627\u062A \u0648\u062A\u0648\u0635\u064A\u0627\u062A \u0627\u0644\u0625\u062C\u0631\u0627\u0621"></textarea>'
      + '<button type="submit">\u0625\u0631\u0633\u0627\u0644 \u0625\u0644\u0649 \u0633\u062C\u0644 \u0627\u0644\u0642\u0633\u0645</button>'
      + '<p class="dt-note">\u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0628\u062A\u062A\u062D\u0641\u0638 \u0641\u064A \u0645\u0644\u0641\u0627\u062A \u0627\u0644\u0642\u0633\u0645 \u0627\u0644\u062E\u0627\u0635\u0629 \u0648\u0645\u0634 \u0628\u062A\u0646\u0634\u0631 \u0639\u0644\u0649 \u0627\u0644\u0645\u0648\u0642\u0639. \u0645\u062A\u0631\u0641\u0639\u0634 \u0635\u0648\u0631 \u0645\u0633\u062A\u0646\u062F\u0627\u062A \u0623\u0648 \u0628\u064A\u0627\u0646\u0627\u062A \u0634\u062E\u0635\u064A\u0629.</p>'
      + '<div class="dt-ok" id="dtok">\u2705 \u062A\u0645 \u0625\u0631\u0633\u0627\u0644 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0644\u0633\u062C\u0644 \u0627\u0644\u0642\u0633\u0645.</div>'
      + '<div class="dt-err" id="dterr">\u26A0\uFE0F \u0645\u0627\u062A\u0645\u0651 \u0627\u0644\u0625\u0631\u0633\u0627\u0644. \u062C\u0631\u0651\u0628 \u062A\u0627\u0646\u064A \u0628\u0639\u062F \u0634\u0648\u064A\u0629.</div>'
      + "</form>";
    return wrap;
  }

  function wire(key, wrap) {
    var form = wrap.querySelector("#dtform");
    var ok = wrap.querySelector("#dtok");
    var err = wrap.querySelector("#dterr");
    var btn = form.querySelector("button");

    // إطار مخفي: الإرسال بيتم من غير ما الزائر يشوف الورقة أو يخرج من الصفحة
    var frameName = "dtframe_" + key;
    var frame = document.createElement("iframe");
    frame.name = frameName;
    frame.className = "dt-frame";
    frame.setAttribute("aria-hidden", "true");
    frame.tabIndex = -1;
    document.body.appendChild(frame);

    var sent = false;
    frame.addEventListener("load", function () {
      if (!sent) return;
      sent = false;
      ok.style.display = "block";
      err.style.display = "none";
      btn.disabled = false;
      btn.textContent = "\u0625\u0631\u0633\u0627\u0644 \u0625\u0644\u0649 \u0633\u062C\u0644 \u0627\u0644\u0642\u0633\u0645";
      form.reset();
    });

    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      ok.style.display = "none";
      err.style.display = "none";
      var school = form.querySelector("#dt-school").value.trim();
      if (!school) {
        err.textContent = "\u0627\u0643\u062A\u0628 \u0627\u0633\u0645 \u0627\u0644\u0645\u062F\u0631\u0633\u0629 \u0627\u0644\u0623\u0648\u0644.";
        err.style.display = "block";
        return;
      }
      var f = document.createElement("form");
      f.method = "POST";
      f.action = EXEC;
      f.target = frameName;
      f.style.display = "none";
      var add = function (n, v) {
        var i = document.createElement("input");
        i.type = "hidden"; i.name = n; i.value = v || "";
        f.appendChild(i);
      };
      add("sheet", DEPTS[key].sheet);
      add("school", school);
      add("period", form.querySelector("#dt-period").value.trim());
      add("owner", form.querySelector("#dt-owner").value.trim());
      add("opened", form.querySelector("#dt-opened").value);
      add("status", form.querySelector("#dt-status").value);
      add("notes", form.querySelector("#dt-notes").value.trim());
      document.body.appendChild(f);
      btn.disabled = true;
      btn.textContent = "\u062C\u0627\u0631\u064A \u0627\u0644\u0625\u0631\u0633\u0627\u0644...";
      sent = true;
      f.submit();
      setTimeout(function () { f.parentNode && f.parentNode.removeChild(f); }, 2000);
      // لو الإطار ماردّش (شبكة بطيئة) نرجّع الزرار بعد شوية
      setTimeout(function () {
        if (!btn.disabled) return;
        btn.disabled = false;
        btn.textContent = "\u0625\u0631\u0633\u0627\u0644 \u0625\u0644\u0649 \u0633\u062C\u0644 \u0627\u0644\u0642\u0633\u0645";
      }, 12000);
    });
  }

  function inject() {
    var key = routeKey();
    if (!key) return;
    var app = document.getElementById("app");
    if (!app || app.querySelector("#depttool")) return;
    var wrap = app.querySelector(".wrap") || app;
    addStyle();
    var box = build(key);
    var anchor = wrap.querySelector(".box.ann") || wrap.querySelector(".crumb");
    if (anchor && anchor.parentNode === wrap && anchor.nextSibling) {
      wrap.insertBefore(box, anchor.nextSibling);
    } else if (anchor && anchor.parentNode === wrap) {
      wrap.appendChild(box);
    } else {
      wrap.insertBefore(box, wrap.firstChild);
    }
    wire(key, box);
  }

  document.addEventListener("DOMContentLoaded", inject);
  window.addEventListener("hashchange", function () { setTimeout(inject, 60); });
  var app0 = document.getElementById("app");
  if (app0 && window.MutationObserver) {
    new MutationObserver(function () { inject(); }).observe(app0, { childList: true });
  }
  setTimeout(inject, 400);
  setTimeout(inject, 1500);
})();
