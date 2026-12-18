(function(){
  var MAP = {"#/pay":"pay","#/role/hr":"hr"};
  var data = null;
  var CSS = "#dposts{margin:12px 0 14px}"+
    "#dposts h3{margin:0 0 4px;font-size:16.5px}"+
    ".dpm{font-size:13px;color:#6b6880;margin:0 0 10px;line-height:1.7}"+
    ".dp{border:1px solid #e4e6eb;border-radius:14px;margin:0 0 14px;background:#fff;overflow:hidden;box-shadow:0 1px 2px rgba(0,0,0,.06)}"+
    ".dph{display:flex;gap:10px;align-items:center;padding:10px 12px 6px}"+
    ".dpa{width:38px;height:38px;border-radius:50%;background:#0d5c4a;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:17px;flex:0 0 38px}"+
    ".dph b{display:block;font-size:14.5px;line-height:1.5;color:#050505}.dpm2{display:block;font-size:12px;color:#65676b}"+
    ".dpt{margin:0;padding:2px 12px 10px;font-size:14.5px;line-height:1.9;white-space:pre-line;color:#050505;word-break:break-word}"+
    ".dpt.cl{max-height:7.6em;overflow:hidden}"+
    ".dpmo{display:block;margin:0 12px 10px;font-size:13px;color:#1877f2;cursor:pointer;background:none;border:0;padding:0;font-family:inherit}"+
    ".dpmd{background:#f0f2f5;line-height:0}.dpmd img{width:100%;height:auto;display:block}"+
    ".dpf{display:flex;flex-wrap:wrap;gap:8px;padding:10px 12px;border-top:1px solid #e4e6eb}"+
    ".dpf a{font-family:inherit;font-size:13.5px;cursor:pointer;border-radius:9px;padding:7px 14px;text-decoration:none;border:1px solid #ccd0d5;background:#f5f6f7;color:#050505}";
  function st(){ if(document.getElementById("dpcss")) return; var s=document.createElement("style"); s.id="dpcss"; s.textContent=CSS; document.head.appendChild(s); }
  function el(t,c,x){ var e=document.createElement(t); if(c) e.className=c; if(x!=null) e.textContent=x; return e; }
  function route(){ return (location.hash||"").split("?")[0]; }
  function key(){ var h=route(); for(var k in MAP){ if(h.indexOf(k)===0) return MAP[k]; } return null; }
  function cfg(k){ return data && data.depts && data.depts[k] ? data.depts[k] : null; }
  function rep(txt){ return (txt||"").replace(/\s+/g," ").trim(); }
  function rename(){
    var c = cfg("pay"); if(!c) return;
    var name = c.name;
    var as = document.querySelectorAll('a[href="#/pay"]');
    for(var i=0;i<as.length;i++){
      var a=as[i];
      var walk=document.createTreeWalker(a, NodeFilter.SHOW_TEXT, null);
      var n, hit=false;
      while((n=walk.nextNode())){
        if(rep(n.nodeValue)==="الصرف والحوافز"){ n.nodeValue=name; hit=true; }
        else if(rep(n.nodeValue)==="مواعيد الصرف وأسئلة العاملين"){ n.nodeValue="منشورات الصفحة ومواعيد الدفع"; }
      }
      if(!hit && a.getAttribute("data-renamed")!=="1" && rep(a.textContent).indexOf("الصرف والحوافز")>-1){
        a.innerHTML=a.innerHTML.replace(/الصرف والحوافز/g,name);
        a.setAttribute("data-renamed","1");
      }
    }
    var crumb=document.querySelector(".crumb");
    if(crumb && rep(crumb.textContent).indexOf("الصرف والحوافز")>-1){
      crumb.innerHTML=crumb.innerHTML.replace(/الصرف والحوافز/g,name);
    }
    var h2=document.querySelector("#app h2");
    if(h2 && rep(h2.textContent).indexOf("قسم الصرف الإلكتروني للعاملين")>-1){ h2.textContent="💳 "+name; }
  }
  function card(k,p){
    var c=cfg(k);
    var a=el("article","dp");
    var h=el("div","dph"); h.appendChild(el("div","dpa","ع"));
    var m=el("div"); m.appendChild(el("b",null,c.name));
    m.appendChild(el("span","dpm2",(p.when||"")+(p.kind?" · "+p.kind:"")));
    h.appendChild(m); a.appendChild(h);
    var t=el("p","dpt",p.text||""); var lng=(p.text||"").length>260;
    if(lng) t.className="dpt cl";
    a.appendChild(t);
    if(lng){ var mo=el("button","dpmo","شوف المنشور كامل"); mo.type="button";
      mo.onclick=function(){ t.className="dpt"; if(mo.parentNode) mo.parentNode.removeChild(mo); };
      a.appendChild(mo); }
    var md=el("div","dpmd");
    if(p.image){ var im=document.createElement("img"); im.src=p.image; im.alt=""; im.loading="lazy";
      im.onerror=function(){ if(im.parentNode) im.parentNode.removeChild(im); };
      md.appendChild(im); }
    a.appendChild(md);
    var f=el("div","dpf");
    var l=el("a",null,"افتح البوست على فيسبوك"); l.href=p.link||c.page; l.target="_blank"; l.rel="noopener";
    f.appendChild(l); a.appendChild(f);
    return a;
  }
  function draw(){
    st(); rename();
    var k=key(); if(!k) return;
    var c=cfg(k); if(!c||!c.posts||!c.posts.length) return;
    var app=document.getElementById("app"); if(!app) return;
    var w=app.querySelector(".wrap"); if(!w) return;
    var box=document.getElementById("dposts");
    if(!box){
      box=el("div","box"); box.id="dposts";
      box.appendChild(el("h3",null,"📣 آخر منشورات "+c.name));
      box.appendChild(el("p","dpm","منقولة من "+c.srcLabel+". كل بوست بيفتح على فيسبوك."));
      var list=el("div"); list.id="dplist"; box.appendChild(list);
      var ann=null, bs=w.querySelectorAll(".box");
      for(var i=0;i<bs.length;i++){ if((bs[i].textContent||"").indexOf("إعلانات وتعليمات القسم")>-1){ ann=bs[i]; break; } }
      if(ann) w.insertBefore(box,ann); else { var mu=w.querySelector("p.muted"); if(mu&&mu.nextSibling) w.insertBefore(box,mu.nextSibling); else w.appendChild(box); }
    }
    var L=document.getElementById("dplist");
    var sig=JSON.stringify(c.posts.map(function(p){return p.link||(p.text||"").slice(0,40);}));
    if(L && L.getAttribute("data-sig")!==sig){
      L.innerHTML=""; c.posts.slice(0,3).forEach(function(p){ L.appendChild(card(k,p)); });
      L.setAttribute("data-sig",sig);
    }
  }
  function load(){
    try{
      fetch("dept-posts.json?t="+Date.now(),{cache:"no-store"}).then(function(r){return r.json();})
        .then(function(d){ if(d&&d.depts){ data=d; draw(); } })["catch"](function(){});
    }catch(e){}
  }
  function boot(){ load(); draw(); setInterval(function(){ draw(); }, 1200); window.addEventListener("hashchange",function(){ setTimeout(draw,150); }); }
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",boot); else boot();
})();
