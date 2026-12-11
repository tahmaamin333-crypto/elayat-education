(function(){
  var FB_PAGE = "https://www.facebook.com/people/%D9%85%D8%B3%D8%AA%D8%B4%D8%A7%D8%B1%D9%83-%D8%A7%D9%84%D9%85%D9%88%D8%AC%D9%87-%D8%A7%D9%84%D9%85%D8%A7%D9%84%D9%8A-%D9%88%D8%A7%D9%84%D8%A7%D8%AF%D8%A7%D8%B1%D9%8A/61590376295918/";
  var FB_PLUGIN = "https://www.facebook.com/profile.php?id=61590376295918";
  var CSS = "#dffeed{margin:2px 0 12px}"+
    ".dfhead{font-weight:700;font-size:15.5px;margin:0 0 8px}"+
    ".dfframe{overflow:hidden;border-radius:12px;margin:8px 0 6px}"+
    ".dfframe iframe{display:block;border:0;width:100%;max-width:100%}"+
    ".dfsmall{font-size:13px;line-height:1.7}";

  function isFinance(){ return (location.hash || "").indexOf("#/role/finance") === 0; }

  function style(){
    if(document.getElementById("dfcss")) return;
    var s = document.createElement("style");
    s.id = "dfcss"; s.textContent = CSS;
    document.head.appendChild(s);
  }

  function paint(box){
    var w = Math.min(500, Math.max(300, Math.round(box.clientWidth) - 4));
    var h = 1100;
    box.innerHTML = '<iframe title="منشورات صفحة مستشارك الموجه المالي والاداري" src="https://www.facebook.com/plugins/page.php?href=' +
      encodeURIComponent(FB_PLUGIN) + '&tabs=timeline&width=' + w + '&height=' + h +
      '&small_header=true&adapt_container_width=true&hide_cover=true&show_facepile=false&locale=ar_AR"' +
      ' width="' + w + '" height="' + h + '" style="border:none;overflow:hidden" scrolling="no" frameborder="0"' +
      ' allowfullscreen="true" allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"></iframe>';
  }

  function syncEmpty(card){
    var feed = card.querySelector("#feed");
    if(!feed) return;
    var t = (feed.textContent || "").trim();
    var empty = t === "" || t.indexOf("لا توجد إعلانات") > -1 || t.indexOf("جاري تحميل الإعلانات") > -1;
    feed.style.display = empty ? "none" : "";
  }

  function draw(){
    if(!isFinance()) return;
    var app = document.getElementById("app"); if(!app) return;
    var card = app.querySelector(".box.ann"); if(!card) return;
    style();
    var box = document.getElementById("dffeed");
    if(!box){
      var head = null;
      var kids = card.children;
      for(var i=0;i<kids.length;i++){ if(kids[i].tagName === "B"){ head = kids[i]; break; } }
      box = document.createElement("div");
      box.id = "dffeed";
      box.innerHTML = '<div class="dfhead">\uD83D\uDCE3 آخر منشورات صفحة مستشارك الموجه المالي والاداري</div>' +
        '<div class="dfframe" id="dfframe"></div>' +
        '<p class="muted dfsmall">المنشورات بتتحدّث من صفحة القسم على فيسبوك. لو النافذة مش ظاهرة عندك، ' +
        '<a id="dflink" href="' + FB_PAGE + '" target="_blank" rel="noopener">افتح الصفحة على فيسبوك</a>.</p>';
      if(head){ head.style.display = "none"; head.parentNode.insertBefore(box, head.nextSibling); }
      else { card.insertBefore(box, card.firstChild); }
      var fr = box.querySelector("#dfframe");
      paint(fr);
      if(!window.__dfResize){
        window.__dfResize = true;
        var t2;
        window.addEventListener("resize", function(){
          clearTimeout(t2);
          t2 = setTimeout(function(){
            var f = document.getElementById("dfframe");
            if(f && !f.querySelector("iframe")) paint(f);
          }, 400);
        });
      }
    }
    syncEmpty(card);
    var feed = card.querySelector("#feed");
    if(feed && !feed.__dfObs && window.MutationObserver){
      feed.__dfObs = new MutationObserver(function(){ syncEmpty(card); });
      feed.__dfObs.observe(feed, {childList:true, subtree:true, characterData:true});
    }
  }

  function boot(){
    var app = document.getElementById("app");
    if(!app) return;
    if(!window.__dfObs2 && window.MutationObserver){
      window.__dfObs2 = new MutationObserver(function(){
        clearTimeout(window.__dfT);
        window.__dfT = setTimeout(draw, 120);
      });
      window.__dfObs2.observe(app, {childList:true, subtree:true});
    }
    draw();
  }

  window.addEventListener("hashchange", function(){ setTimeout(draw, 150); });
  if(document.readyState === "loading"){ document.addEventListener("DOMContentLoaded", boot); }
  else { boot(); }
  setTimeout(draw, 700);
  setTimeout(draw, 1800);
})();
