(function(){
  var PAGE="https://www.facebook.com/profile.php?id=100036605847151";
  var NAME="ادارة العلاقات العامه بادارة العياط";
  var posts=null;
  var CSS="#prposts{margin:12px 0 14px}#prposts h3{margin:0 0 4px;font-size:16.5px}"+
   ".prpm{font-size:13px;color:#6b6880;margin:0 0 10px;line-height:1.7}"+
   ".prp{border:1px solid #e4e6eb;border-radius:14px;margin:0 0 14px;background:#fff;overflow:hidden;box-shadow:0 1px 2px rgba(0,0,0,.06)}"+
   ".prph{display:flex;gap:10px;align-items:center;padding:10px 12px 6px}"+
   ".prpa{width:38px;height:38px;border-radius:50%;background:#5b2a9e;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:17px;flex:0 0 38px}"+
   ".prph b{display:block;font-size:14.5px;line-height:1.5;color:#050505}.prpm2{display:block;font-size:12px;color:#65676b}"+
   ".prpt{margin:0;padding:2px 12px 10px;font-size:14.5px;line-height:1.9;white-space:pre-line;color:#050505;word-break:break-word}"+
   ".prpt.cl{max-height:7.6em;overflow:hidden}"+
   ".prpmo{display:block;margin:0 12px 10px;font-size:13px;color:#1877f2;cursor:pointer;background:none;border:0;padding:0;font-family:inherit}"+
   ".prpmd{background:#f0f2f5;line-height:0}.prpmd img{width:100%;height:auto;display:block}.prpmd iframe{width:100%;border:0;display:block;background:#000}"+
   ".prpf{display:flex;flex-wrap:wrap;gap:8px;padding:10px 12px;border-top:1px solid #e4e6eb}"+
   ".prpf a,.prpf button{font-family:inherit;font-size:13.5px;cursor:pointer;border-radius:9px;padding:7px 14px;text-decoration:none;border:1px solid #ccd0d5;background:#f5f6f7;color:#050505}"+
   ".prpf button{background:#1877f2;border-color:#1877f2;color:#fff}";
  function onPr(){return (location.hash||"").indexOf("#/pr")===0;}
  function st(){if(document.getElementById("prpcss"))return;var s=document.createElement("style");s.id="prpcss";s.textContent=CSS;document.head.appendChild(s);}
  function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;}
  function card(p){
    var a=el("article","prp");
    var h=el("div","prph");h.appendChild(el("div","prpa","ع"));
    var m=el("div");m.appendChild(el("b",null,NAME));
    m.appendChild(el("span","prpm2",(p.when||"")+(p.kind?" · "+p.kind:"")));
    h.appendChild(m);a.appendChild(h);
    var t=el("p","prpt",p.text||"");
    var long=(p.text||"").length>260;
    if(long)t.className="prpt cl";
    a.appendChild(t);
    if(long){var mo=el("button","prpmo","شوف المنشور كامل");mo.type="button";
      mo.onclick=function(){t.className="prpt";if(mo.parentNode)mo.parentNode.removeChild(mo);};
      a.appendChild(mo);}
    var md=el("div","prpmd");
    if(p.image){var im=document.createElement("img");im.src=p.image;im.alt="";im.loading="lazy";
      im.onerror=function(){if(im.parentNode)im.parentNode.removeChild(im);};
      md.appendChild(im);}
    a.appendChild(md);
    var f=el("div","prpf");
    if(p.video){var b=el("button",null,"شغل الفيديو");b.type="button";
      b.onclick=function(){var w=Math.max(280,Math.min(500,Math.round(md.clientWidth||340)));
        var fr=document.createElement("iframe");
        fr.src="https://www.facebook.com/plugins/video.php?href="+encodeURIComponent(p.video)+"&show_text=false&width="+w+"&locale=ar_AR";
        fr.height=String(Math.round(w*1.4));fr.setAttribute("scrolling","no");fr.setAttribute("frameborder","0");
        fr.setAttribute("allowfullscreen","true");fr.setAttribute("allow","autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share");
        md.innerHTML="";md.appendChild(fr);if(b.parentNode)b.parentNode.removeChild(b);};
      f.appendChild(b);}
    var l=el("a",null,"افتح البوست على فيسبوك");l.href=p.link||PAGE;l.target="_blank";l.rel="noopener";
    f.appendChild(l);a.appendChild(f);
    return a;
  }
  function hideEmpty(){
    if(!onPr())return;var app=document.getElementById("app");if(!app)return;
    var w=app.querySelector(".wrap");if(!w)return;
    Array.prototype.slice.call(w.querySelectorAll(".box")).forEach(function(x){
      if(x.id==="prposts")return;var t=x.textContent||"";
      if(t.indexOf("إعلانات وتعليمات القسم")>-1&&t.indexOf("لا توجد إعلانات")>-1)x.style.display="none";
    });
  }
  function tk(){
    var e=document.getElementById("tk");if(!e||!posts||!posts.length)return;
    var sig=posts.map(function(p){return (p.when||"")+(p.text||"").slice(0,24);}).join("|");
    if(e.getAttribute("data-prsig")===sig)return;
    var it=posts.map(function(p){var f=(p.text||"").split("\n")[0].replace(/\s+/g," ").slice(0,120).replace(/[<>&"]/g," ");
      return "<span><b>العلاقات العامة:</b> "+f+"</span>";}).join("");
    e.innerHTML=it+e.innerHTML;e.setAttribute("data-prsig",sig);
  }
  function draw(){
    if(!onPr())return;var app=document.getElementById("app");if(!app)return;
    var w=app.querySelector(".wrap");if(!w)return;
    var h2=w.querySelector("h2");var ht=h2?(h2.textContent||""):"";
    if(ht.indexOf("العلاقات العامة")<0||ht.indexOf("تسجيل الدخول")>-1)return;
    st();
    var box=document.getElementById("prposts");
    if(!box){
      var ann=Array.prototype.slice.call(w.querySelectorAll(".box")).filter(function(x){
        return (x.textContent||"").indexOf("إعلانات وتعليمات القسم")>-1;})[0];
      box=el("div","box");box.id="prposts";
      box.appendChild(el("h3",null,"📣 آخر منشورات صفحة العلاقات العامة"));
      box.appendChild(el("p","prpm","منقولة من صفحة «"+NAME+"» على فيسبوك، وبتتحدث تلقائياً كل يوم."));
      var list=el("div");list.id="prplist";box.appendChild(list);
      if(ann)w.insertBefore(box,ann);
      else{var mu=w.querySelector("p.muted");if(mu&&mu.nextSibling)w.insertBefore(box,mu.nextSibling);else w.appendChild(box);}
    }
    var L=document.getElementById("prplist");
    if(L&&posts&&!L.getAttribute("data-done")){
      L.innerHTML="";posts.forEach(function(p){L.appendChild(card(p));});L.setAttribute("data-done","1");
    }
    hideEmpty();tk();
  }
  function load(){
    try{fetch("pr-posts.json?t="+Date.now(),{cache:"no-store"}).then(function(r){return r.json();})
      .then(function(d){if(d&&d.posts&&d.posts.length){posts=d.posts.slice(0,3);var L=document.getElementById("prplist");
        if(L)L.removeAttribute("data-done");var e=document.getElementById("tk");if(e)e.removeAttribute("data-prsig");draw();}})
      ["catch"](function(){});}catch(e){}
  }
  function boot(){draw();load();
    if(!window.__prpObs){window.__prpObs=1;
      window.addEventListener("hashchange",function(){setTimeout(draw,150);});
      setInterval(function(){draw();hideEmpty();tk();},1200);}}
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot);else boot();
})();
