(function(){
  var CSS = "#awarebox{margin:0 0 14px}"+
    "#awarebox .awbtns{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}"+
    "#awarebox .awbtn{display:inline-flex;align-items:center;gap:7px;background:#5b2a9e;color:#fff;text-decoration:none;border-radius:11px;padding:10px 15px;font-size:15px;font-weight:600;box-shadow:0 2px 6px rgba(91,42,158,.22)}"+
    "#awarebox .awbtn.ghost{background:#fff;color:#3f1c72;border:1px solid #e5e2ef;box-shadow:none;font-weight:500;font-size:14px}"+
    "#awarebox .awttl{display:block;font-size:16.5px;color:#3f1c72}"+
    "#awarebox p{margin:5px 0 0;font-size:14px}";

  function style(){
    if(document.getElementById("awcss")) return;
    var s=document.createElement("style"); s.id="awcss"; s.textContent=CSS;
    document.head.appendChild(s);
  }

  function block(){
    var d=document.createElement("div");
    d.className="box"; d.id="awarebox";
    d.innerHTML='<b class="awttl">\uD83C\uDF93 توعية لمديري المدارس — التوجيه المالي والإداري</b>'+
      '<p class="muted">العشرين تعليمات المالية والإدارية الأساسية للمدرسة بنصها ومراجع موادها القانونية، ومعها نموذج تقرير زيارة فارغ ينزّلوه.</p>'+
      '<div class="awbtns">'+
      '<a class="awbtn" href="awareness.html">افتح صفحة التوعية</a>'+
      '<a class="awbtn ghost" href="visit-report-form.docx" download>حمّل نموذج الزيارة (Word)</a>'+
      '</div>';
    return d;
  }

  function draw(){
    var app=document.getElementById("app"); if(!app) return;
    var h2=null, hs=app.querySelectorAll("h2");
    for(var i=0;i<hs.length;i++){ if((hs[i].textContent||"").indexOf("اختر مدرستك")>-1){ h2=hs[i]; break; } }
    if(!h2) return;
    if(document.getElementById("awarebox")) return;
    style();
    var wrap=h2.parentNode;
    var after=h2.nextSibling;
    if(after){ wrap.insertBefore(block(), after); }
    else { wrap.appendChild(block()); }
  }

  function boot(){
    var app=document.getElementById("app"); if(!app) return;
    if(!window.__awObs && window.MutationObserver){
      window.__awObs=new MutationObserver(function(){
        clearTimeout(window.__awT);
        window.__awT=setTimeout(draw,120);
      });
      window.__awObs.observe(app,{childList:true,subtree:true});
    }
    draw();
  }

  window.addEventListener("hashchange",function(){ setTimeout(draw,150); });
  if(document.readyState==="loading"){ document.addEventListener("DOMContentLoaded",boot); } else { boot(); }
  setTimeout(draw,700);
  setTimeout(draw,1800);
})();
