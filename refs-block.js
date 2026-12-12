/* بلوك «ملفات وإجراءات» في صفحات المدارس - بوابة إدارة العياط التعليمية */
(function(){
  var FILES=[
    {t:"175 سؤال في الموارد البشرية",f:"refs/7-175-questions-hr.pdf"},
    {t:"إجراءات التكهين",f:"refs/takheen-procedures.pdf"}
  ];
  function make(){
    var d=document.createElement("div");
    d.className="box refs-school";
    var html="<b>📎 ملفات وإجراءات</b><p>مراجع ونماذج جاهزة للتحميل مباشرة، من غير تسجيل ولا خطوات.</p><div class=\"links\">";
    for(var i=0;i<FILES.length;i++){ html+="<a class=\"btn\" href=\""+FILES[i].f+"\" download>⬇️ "+FILES[i].t+"</a> "; }
    html+="</div><p class=\"muted\"><small>كل الملفات في <a href=\"references.html\">قسم المراجع</a>.</small></p>";
    d.innerHTML=html;
    return d;
  }
  function inject(){
    if(location.hash.indexOf("#/school/")!==0) return;
    var app=document.getElementById("app"); if(!app) return;
    if(app.querySelector(".refs-school")) return;
    var wrap=app.querySelector(".wrap"); if(!wrap) return;
    var host=wrap.querySelector(".grid"); var n=make();
    if(host) host.appendChild(n); else wrap.appendChild(n);
  }
  var tries=0;
  function loop(){ inject(); if(++tries<25) setTimeout(loop,400); }
  window.addEventListener("hashchange",function(){ tries=0; setTimeout(loop,120); });
  if(document.readyState!=="loading") loop(); else document.addEventListener("DOMContentLoaded",loop);
})();
