(function(){
  var FB_PAGE = "https://www.facebook.com/profile.php?id=100036605847151";
  var FB_PLUGIN = "https://www.facebook.com/profile.php?id=100036605847151";
  var CSS = "#prfeed{margin:12px 0 14px}"+
    ".prfhead{font-weight:700;font-size:15.5px;margin:0 0 8px}"+
    ".prfframe{overflow:hidden;border-radius:12px;margin:8px 0 6px}"+
    ".prfframe iframe{display:block;border:0;width:100%;max-width:100%}"+
    ".prfsmall{font-size:13px;line-height:1.7}";

  function onPr(){ return (location.hash || "").indexOf("#/pr") === 0; }

  function style(){
    if(document.getElementById("prfcss")) return;
    var s = document.createElement("style");
    s.id = "prfcss"; s.textContent = CSS;
    document.head.appendChild(s);
  }

  function paint(box){
    var w = Math.min(500, Math.max(300, Math.round(box.clientWidth) - 4));
    var h = 1100;
    box.innerHTML = '<iframe title="منشورات صفحة ادارة العلاقات العامه بادارة العياط" src="https://www.facebook.com/plugins/page.php?href=' +
      encodeURIComponent(FB_PLUGIN) + '&tabs=timeline&width=' + w + '&height=' + h +
      '&small_header=true&adapt_container_width=true&hide_cover=true&show_facepile=false&locale=ar_AR"' +
      ' width="' + w + '" height="' + h + '" style="border:none;overflow:hidden" scrolling="no" frameborder="0"' +
      ' allowfullscreen="true" allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"></iframe>';
  }

  function draw(){
    if(!onPr()) return;
    var app = document.getElementById("app"); if(!app) return;
    var wrap = app.querySelector(".wrap"); if(!wrap) return;
    if(document.getElementById("prfeed")) return;
    var hh = wrap.querySelector("h2");
    var ht = hh ? (hh.textContent || "") : "";
    if(ht.indexOf("\u0627\u0644\u0639\u0644\u0627\u0642\u0627\u062a \u0627\u0644\u0639\u0627\u0645\u0629") < 0) return;  // قسم العلاقات العامة بس
    if(ht.indexOf("\u062a\u0633\u062c\u064a\u0644 \u0627\u0644\u062f\u062e\u0648\u0644") > -1) return;
    style();
    var card = document.createElement("div");
    card.id = "prfeed";
    card.className = "box";
    card.innerHTML = '<div class="prfhead">\uD83D\uDCE3 آخر منشورات صفحة العلاقات العامة على فيسبوك</div>' +
      '<div class="prfframe" id="prfframe"></div>' +
      '<p class="muted prfsmall">المنشورات بتتحدّث من صفحة «ادارة العلاقات العامه بادارة العياط» على فيسبوك. لو النافذة مش ظاهرة عندك، ' +
      '<a href="' + FB_PAGE + '" target="_blank" rel="noopener">افتح الصفحة على فيسبوك</a>.</p>';
    var muted = wrap.querySelector("p.muted");
    if(muted && muted.nextSibling){ wrap.insertBefore(card, muted.nextSibling); }
    else { wrap.appendChild(card); }
    paint(card.querySelector("#prfframe"));
  }

  function boot(){
    draw();
    if(!window.__prfObs){
      window.__prfObs = true;
      window.addEventListener("hashchange", function(){ setTimeout(draw, 120); });
      setInterval(draw, 800);
      window.addEventListener("resize", function(){
        var f = document.getElementById("prfframe");
        if(f && f.parentNode) paint(f);
      });
    }
  }
  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
