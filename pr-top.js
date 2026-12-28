(function(){
  var CSS = "#prtop{margin:14px 0 4px}" +
    "#prtop .pt-h{font-size:16px;font-weight:700;color:#3f1c72;margin:0 0 10px;display:flex;align-items:center;gap:6px}" +
    "#prtop .pt-list{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}" +
    "@media(max-width:760px){#prtop .pt-list{grid-template-columns:1fr}}" +
    "#prtop .pt-card{background:#fff;border:1px solid #e3d9f7;border-radius:16px;padding:14px;box-shadow:0 4px 14px rgba(91,42,158,.10);display:flex;flex-direction:column;gap:8px}" +
    "#prtop .pt-card .pt-t{font-size:14.5px;line-height:1.75;color:#2c2540;white-space:pre-wrap;max-height:7.2em;overflow:hidden}" +
    "#prtop .pt-card img{width:100%;height:auto;border-radius:12px;display:block}" +
    "#prtop .pt-card .pt-m{font-size:12px;color:#7a748c;margin-top:auto}" +
    "#prtop .pt-empty{background:#f6f1ff;border:1px dashed #c9b6ee;border-radius:14px;padding:14px;color:#5f5b6b;font-size:14px}" +
    "#prtop .pt-more{display:inline-block;margin-top:8px;font-size:13px;color:#5b2a9e;text-decoration:none}";
  function st(){ if(document.getElementById("prtopcss")) return; var s=document.createElement("style"); s.id="prtopcss"; s.textContent=CSS; document.head.appendChild(s); }
  function esc(s){ return String(s==null?"":s).replace(/[&<>"]/g, function(c){ return ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"})[c]; }); }
  function jsonp(url, tag){
    return new Promise(function(res){
      var cb = "__prtop_" + tag + "_" + Math.floor(Math.random()*1e9);
      var s = document.createElement("script");
      var done = false;
      window[cb] = function(d){ done = true; res(d); try{ delete window[cb]; }catch(e){ window[cb]=undefined; } if(s.parentNode) s.parentNode.removeChild(s); };
      s.src = url + (url.indexOf("?")>-1 ? "&" : "?") + "callback=" + cb;
      s.onerror = function(){ if(!done){ res(null); if(s.parentNode) s.parentNode.removeChild(s); } };
      document.body.appendChild(s);
      setTimeout(function(){ if(!done){ res(null); if(s.parentNode) s.parentNode.removeChild(s); } }, 9000);
    });
  }
  function card(p){
    var t = String(p.text || "").replace(/\s+/g," ").trim();
    var img = p.img ? '<img src="' + esc(p.img) + '" alt="" loading="lazy" decoding="async">' : "";
    var m = p.time ? '<div class="pt-m">' + esc(String(p.time).replace("T"," ").slice(0,16)) + '</div>' : "";
    return '<div class="pt-card">' + img + '<div class="pt-t">' + esc(t) + '</div>' + m + '</div>';
  }
  function mount(items){
    var gh = document.getElementById("ghome"); if(!gh) return;
    var old = document.getElementById("prtop"); if(old) old.parentNode.removeChild(old);
    st();
    var box = document.createElement("section"); box.id = "prtop";
    var head = '<div class="pt-h">📣 من العلاقات العامة</div>';
    var list = (items && items.length) ? items.slice(0,3) : [];
    var body = list.length
      ? '<div class="pt-list">' + list.map(card).join("") + '</div>'
      : '<div class="pt-empty">لسه مفيش بوستات من العلاقات العامة.</div>';
    box.innerHTML = head + body;
    var anchor = document.getElementById("dpin") || gh.querySelector(".qstrip");
    if(anchor && anchor.parentNode === gh) gh.insertBefore(box, anchor); else gh.insertBefore(box, gh.firstChild);
  }
  function load(){
    var S = window.SITE || {};
    var ep = S.visitorsEndpoint;
    var gh = document.getElementById("ghome");
    if(!gh) return;
    if(!ep){ mount([]); return; }
    if(document.getElementById("prtop")) return;
    jsonp(ep + "?dept=" + encodeURIComponent("العلاقات العامة"), "pr").then(function(d){
      var items = Array.isArray(d) ? d : (d && d.items) || [];
      items = items.filter(function(p){ return p && p.text && !/تجرب/.test(p.text); });
      items.sort(function(a,b){ return new Date(b.time||0) - new Date(a.time||0); });
      mount(items);
    });
  }
  function boot(){
    load();
    if(!window.__prtopObs){
      window.__prtopObs = 1;
      window.addEventListener("hashchange", function(){ setTimeout(load, 300); });
      setInterval(function(){ if(!document.getElementById("prtop")) load(); }, 2500);
    }
  }
  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
