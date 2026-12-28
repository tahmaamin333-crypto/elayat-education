(function(){
  var CSS="#dpin{margin:14px 0 6px}"+
   "#dpin .dpin-h{font-size:15px;font-weight:700;color:#3f1c72;margin:0 0 8px;display:flex;align-items:center;gap:6px}"+
   "#dpin .dpin-g{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}"+
   "@media(max-width:760px){#dpin .dpin-g{grid-template-columns:1fr}}"+
   "#dpin a.tile{display:block;text-decoration:none;border-radius:16px;padding:16px 14px;border:2px solid #7c4dff;background:linear-gradient(160deg,#f6f1ff 0%,#ffffff 70%);box-shadow:0 6px 18px rgba(91,42,158,.16);position:relative;overflow:hidden}"+
   "#dpin a.tile .ic{font-size:30px;line-height:1;margin-bottom:6px}"+
   "#dpin a.tile b{display:block;font-size:17px;color:#3f1c72;margin-bottom:4px}"+
   "#dpin a.tile small{display:block;font-size:12.5px;color:#5f5b6b;line-height:1.6}"+
   "#dpin a.tile:after{content:'';position:absolute;inset:0;border-radius:16px;border:1px solid rgba(124,77,255,.25);pointer-events:none}";
  function st(){if(document.getElementById("dpincss"))return;var s=document.createElement("style");s.id="dpincss";s.textContent=CSS;document.head.appendChild(s);}
  function pin(){
    var gh=document.getElementById("ghome"); if(!gh) return;
    if(document.getElementById("dpin")) return;
    var fin=gh.querySelector('a.tile[href="#/role/finance"]');
    var lk=gh.querySelector('a.tile[href="#/links"]');
    var pr=gh.querySelector('a.tile[href="#/pr"]');
    var hr=gh.querySelector('a.tile[href="#/role/hr"]');
    if(!fin||!pr) return;
    st();
    var box=document.createElement("div"); box.id="dpin";
    var h=document.createElement("div"); h.className="dpin-h"; h.textContent="⭐ أهم الأقسام";
    var g=document.createElement("div"); g.className="dpin-g";
    if(hr){ hr.setAttribute("href","#/library"); var hb=hr.querySelector("b"), hs=hr.querySelector("small"); if(hb) hb.textContent="شؤون العاملين"; if(hs) hs.textContent="النماذج والتعاميم وطلبات العاملين"; }
    var order=[fin,hr,lk,pr].filter(Boolean);
    if(lk){ var b=lk.querySelector("b"), sm=lk.querySelector("small");
      if(b) b.textContent="الفيديوهات المتاحة للطلاب";
      if(sm) sm.textContent="فيديوهات وقنوات لكل مرحلة وصف ومادة";
    }
    order.forEach(function(a){
      var c=a.cloneNode(true);
      c.classList.add("dpin-tile");
      g.appendChild(c);
      var parent=a.parentNode; if(parent) parent.removeChild(a);
    });
    box.appendChild(h); box.appendChild(g);
    var strip=gh.querySelector(".qstrip");
    if(strip && strip.parentNode===gh) gh.insertBefore(box, strip); else gh.insertBefore(box, gh.firstChild);
  }
  function boot(){
    pin();
    if(!window.__dpinObs){
      window.__dpinObs=1;
      window.addEventListener("hashchange", function(){ setTimeout(pin,200); });
      setInterval(pin,1200);
    }
  }
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
