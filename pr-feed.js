(function(){
  var FB_PAGE = "https://www.facebook.com/profile.php?id=100036605847151";
  var CSS = "#prfeed{margin:12px 0 14px}"+
    ".prfrow{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between}"+
    ".prfrow .prft{font-weight:700;font-size:15.5px}"+
    ".prfbtns{display:flex;gap:8px;flex-wrap:wrap}"+
    ".prfbtns a,.prfbtns button{font:inherit;cursor:pointer;border-radius:10px;padding:7px 14px;text-decoration:none;border:1px solid #d9cdf0}"+
    ".prfbtns a{background:#fff;color:#3f1c72}"+
    ".prfbtns button{background:#5b2a9e;color:#fff;border-color:#5b2a9e}"+
    "#prfframe{display:none;margin-top:10px}"+
    "#prfframe.on{display:block}"+
    "#prfframe iframe{display:block;border:0;width:100%;border-radius:12px}"+
    ".prfsmall{font-size:13px;line-height:1.7;margin:8px 0 0;color:#6b6880}";

  function onPr(){ return (location.hash || "").indexOf("#/pr") === 0; }
  function style(){
    if(document.getElementById("prfcss")) return;
    var s = document.createElement("style"); s.id="prfcss"; s.textContent = CSS; document.head.appendChild(s);
  }
  function expand(){
    var box = document.getElementById("prfframe");
    if(!box || box.className.indexOf("on") > -1) return;
    var w = Math.min(500, Math.max(280, Math.round(box.clientWidth || 340)));
    box.innerHTML = '<iframe title="منشورات صفحة ادارة العلاقات العامه بادارة العياط" src="https://www.facebook.com/plugins/page.php?href=' +
      encodeURIComponent(FB_PAGE) + '&tabs=timeline&width=' + w + '&height=460' +
      '&small_header=true&adapt_container_width=true&hide_cover=true&show_facepile=false&locale=ar_AR"' +
      ' width="' + w + '" height="460" style="border:none;overflow:hidden" scrolling="no" frameborder="0"' +
      ' allowfullscreen="true" allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"></iframe>';
    box.className = "on";
    var b = document.getElementById("prfbtn"); if(b) b.style.display = "none";
  }
  function draw(){
    if(!onPr()) return;
    var app = document.getElementById("app"); if(!app) return;
    var wrap = app.querySelector(".wrap"); if(!wrap) return;
    if(document.getElementById("prfeed")) return;
    var hh = wrap.querySelector("h2"); var ht = hh ? (hh.textContent||"") : "";
    if(ht.indexOf("\u0627\u0644\u0639\u0644\u0627\u0642\u0627\u062a \u0627\u0644\u0639\u0627\u0645\u0629") < 0) return;
    if(ht.indexOf("\u062a\u0633\u062c\u064a\u0644 \u0627\u0644\u062f\u062e\u0648\u0644") > -1) return;
    style();
    var card = document.createElement("div");
    card.id = "prfeed"; card.className = "box";
    card.innerHTML = '<div class="prfrow"><span class="prft">\uD83D\uDCE3 منشورات صفحة العلاقات العامة على فيسبوك</span>'+
      '<span class="prfbtns"><a href="' + FB_PAGE + '" target="_blank" rel="noopener">افتح الصفحة على فيسبوك</a>'+
      '<button type="button" id="prfbtn">شوف آخر المنشورات</button></span></div>'+
      '<div id="prfframe"></div>'+
      '<p class="prfsmall">المنشورات جاية من صفحة «ادارة العلاقات العامه بادارة العياط». لو المنشورات مش ظاهرة، سجّل دخول فيسبوك أو افتح الصفحة من الزرار.</p>';
    var muted = wrap.querySelector("p.muted");
    if(muted && muted.nextSibling) wrap.insertBefore(card, muted.nextSibling); else wrap.appendChild(card);
    var btn = card.querySelector("#prfbtn");
    if(btn) btn.addEventListener("click", expand);
  }
  function boot(){
    draw();
    if(!window.__prfObs){
      window.__prfObs = true;
      window.addEventListener("hashchange", function(){ setTimeout(draw, 150); });
      setInterval(draw, 900);
    }
  }
  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
    var hh = wrap.querySelector("h2"); var ht = hh ? (hh.textContent||"") : "";
    if(ht.indexOf("\u0627\u0644\u0639\u0644\u0627\u0642\u0627\u062a \u0627\u0644\u0639\u0627\u0645\u0629") < 0) return;
    if(ht.indexOf("\u062a\u0633\u062c\u064a\u0644 \u0627\u0644\u062f\u062e\u0648\u0644") > -1) return;
    style();
    var card = document.createElement("div");
    card.id = "prfeed"; card.className = "box";
    card.innerHTML = '<div class="prfrow"><span class="prft">\uD83D\uDCE3 منشورات صفحة العلاقات العامة على فيسبوك</span>'+
      '<span class="prfbtns"><a href="' + FB_PAGE + '" target="_blank" rel="noopener">افتح الصفحة على فيسبوك</a>'+
      '<button type="button" id="prfbtn">شوف آخر المنشورات</button></span></div>'+
      '<div id="prfframe"></div>'+
      '<p class="prfsmall">المنشورات جاية من صفحة «ادارة العلاقات العامه بادارة العياط». لو النافذة مش ظاهرة، افتح الصفحة من الزرار.</p>';
    var muted = wrap.querySelector("p.muted");
    if(muted && muted.nextSibling) wrap.insertBefore(card, muted.nextSibling); else wrap.appendChild(card);
    var btn = card.querySelector("#prfbtn");
    if(btn) btn.addEventListener("click", expand);
  }
  function boot(){
    draw();
    if(!window.__prfObs){
      window.__prfObs = true;
      window.addEventListener("hashchange", function(){ setTimeout(draw, 150); });
      setInterval(draw, 900);
    }
  }
  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
