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
  function whenOf(p){
    if(p.when) return p.when;
    if(!p.publishedAt) return "";
    var d=new Date(p.publishedAt);
    if(isNaN(d.getTime())) return "";
    try{
      return d.toLocaleString("ar-EG",{weekday:"long",day:"numeric",month:"long",year:"numeric",hour:"2-digit",minute:"2-digit"});
    }catch(e){ return d.toISOString().slice(0,16).replace("T"," "); }
  }
  function durOf(p){
    var s=Number(p.duration)||0;
    if(!s) return "";
    var m=Math.floor(s/60), r=Math.round(s%60);
    return " · ⏱ "+m+":"+(r<10?"0"+r:r);
  }
  function card(p){
    var a=el("article","prp");
    var h=el("div","prph");h.appendChild(el("div","prpa","ع"));
    var m=el("div");m.appendChild(el("b",null,NAME));
    m.appendChild(el("span","prpm2",whenOf(p)+(p.kind?" · "+p.kind:"")+durOf(p)));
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
    if((e.textContent||"").indexOf("العلاقات العامة:")>-1)return;
    var sig="1";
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
  function grab(file){
    return fetch(file+"?t="+Date.now(),{cache:"no-store"}).then(function(r){return r.json();})["catch"](function(){return null;});
  }
  function normText(t){
    return String(t||"")
      .replace(/[\u064B-\u0652\u0640]/g,"")
      .replace(/[\u0623\u0625\u0622\u0671]/g,"\u0627")
      .replace(/\u0649/g,"\u064A")
      .replace(/\u0626/g,"\u064A")
      .replace(/\u0624/g,"\u0648")
      .replace(/\u0629/g,"\u0647")
      .replace(/[^\u0600-\u06FF0-9a-zA-Z]+/g," ")
      .replace(/\s+/g," ")
      .trim();
  }
  function keyOf(p){
    var t=normText(p&&p.text);
    if(t.length>=25) return "t:"+t.slice(0,40);
    return "l:"+String((p&&p.link)||"").split("?")[0].replace(/\/$/,"").slice(0,90);
  }

  var AR_MONTHS={"\u064a\u0646\u0627\u064a\u0631":0,"\u0641\u0628\u0631\u0627\u064a\u0631":1,"\u0645\u0627\u0631\u0633":2,"\u0623\u0628\u0631\u064a\u0644":3,"\u0627\u0628\u0631\u064a\u0644":3,"\u0645\u0627\u064a\u0648":4,"\u064a\u0648\u0646\u064a\u0648":5,"\u064a\u0648\u0644\u064a\u0648":6,"\u0623\u063a\u0633\u0637\u0633":7,"\u0627\u063a\u0633\u0637\u0633":7,"\u0633\u0628\u062a\u0645\u0628\u0631":8,"\u0623\u0643\u062a\u0648\u0628\u0631":9,"\u0627\u0643\u062a\u0648\u0628\u0631":9,"\u0646\u0648\u0641\u0645\u0628\u0631":10,"\u062f\u064a\u0633\u0645\u0628\u0631":11};
  function arDigits(s){return String(s||"").replace(/[\u0660-\u0669]/g,function(c){return String(c.charCodeAt(0)-0x0660);});}
  function parseWhen(w){
    var s=arDigits(w||"");
    if(!s)return -Infinity;
    var d=/(\d{1,2})\s*([\u0600-\u06FF]+)\s*(\d{4})/.exec(s);
    if(!d)return -Infinity;
    var mon=AR_MONTHS[d[2]];
    if(mon==null)return -Infinity;
    var t=/(\d{1,2}):(\d{2})\s*(\u0635|\u0645)/.exec(s);
    var hh=0,mm=0;
    if(t){hh=(+t[1])%12;mm=+t[2];if(t[3]==="\u0645")hh+=12;}
    return new Date(+d[3],mon,+d[1],hh,mm,0).getTime();
  }
  function postDate(p){
    if(!p)return -Infinity;
    if(p.publishedAt){var t=new Date(p.publishedAt).getTime();if(!isNaN(t))return t;}
    return parseWhen(p.when);
  }
  function byDateDesc(a,b){
    var ta=postDate(a),tb=postDate(b);
    if(ta===tb)return 0;
    return tb-ta;
  }

  function merge(auto,man){
    var seen={},out={},order=[];
    var byKey={};
    (man||[]).forEach(function(p){ if(p) byKey[keyOf(p)]=p; });
    function add(p){
      if(!p||!p.text)return;
      var k=keyOf(p);
      if(seen[k])return;
      var m=byKey[k];
      if(m&&m.image)p=m;
      seen[k]=1;out[k]=p;order.push(k);
    }
    (auto||[]).slice().sort(byDateDesc).forEach(add);
    (man||[]).forEach(add);
    return order.map(function(k){return out[k];});
  }

  function load(){
    try{
      Promise.all([grab("pr-posts-auto.json"),grab("pr-posts.json")]).then(function(res){
        var list=merge(res[0]&&res[0].posts,res[1]&&res[1].posts);
        list.sort(byDateDesc);
        if(!list.length)return;
        posts=list.slice(0,3);
        var L=document.getElementById("prplist");if(L)L.removeAttribute("data-done");
        var e=document.getElementById("tk");if(e)e.removeAttribute("data-prsig");
        draw();
      });
    }catch(e){}
  }
  function boot(){draw();load();
    if(!window.__prpObs){window.__prpObs=1;
      window.addEventListener("hashchange",function(){setTimeout(draw,150);});
      setInterval(function(){draw();hideEmpty();tk();},1200);}}
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot);else boot();
})();
