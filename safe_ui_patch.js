(function(){
  'use strict';

  function onReady(fn){
    if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', fn, {once:true});
    else fn();
  }

  function hideById(id){
    const el=document.getElementById(id);
    if(el) el.style.display='none';
  }

  function hideForbiddenAreas(){
    [
      'btn-equity','btn-lesson-log','btn-hypothesis','btn-biography','btn-parent-report',
      'tab-equity','tab-lesson-log','tab-hypothesis','tab-biography','tab-parent-report'
    ].forEach(hideById);

    const labels=['مؤشر العدالة','سجل الحصص','مختبر الفرضيات','سيرة المتعلم','تقرير ولي الأمر'];
    document.querySelectorAll('button,.nav-item,.tab-btn,[role="tab"]').forEach(el=>{
      const t=(el.textContent||'').replace(/\s+/g,' ').trim();
      if(labels.some(x=>t.includes(x))) el.style.display='none';
    });
  }

  function improvePrintButtons(){
    document.querySelectorAll('button,.btn').forEach(btn=>{
      const t=(btn.textContent||'').trim();
      if(/طبع|طباعة|print/i.test(t)) btn.classList.add('print-allow');
    });
  }

  function addWheelFullscreen(){
    const canvas=document.getElementById('wheelCanvas');
    if(!canvas || document.getElementById('safeWheelFsBtn')) return;

    const card=canvas.closest('.card,.panel,section,div');
    if(!card) return;

    const controls=[...card.querySelectorAll('button,.btn')];
    const pick=controls.find(b=>/(اختر|🎲|wheel|spin)/i.test((b.textContent||'')));
    const targetParent=(pick&&pick.parentElement) || canvas.parentElement || card;

    const fsBtn=document.createElement('button');
    fsBtn.id='safeWheelFsBtn';
    fsBtn.className='btn btn-info btn-sm safe-wheel-fs-btn';
    fsBtn.type='button';
    fsBtn.textContent='⛶ ملء الشاشة';

    const exitBtn=document.createElement('button');
    exitBtn.id='safeWheelExitBtn';
    exitBtn.className='btn btn-danger btn-sm safe-wheel-exit';
    exitBtn.type='button';
    exitBtn.textContent='✕ خروج';

    function enterFs(){
      card.classList.add('safe-wheel-fullscreen');
      document.body.classList.add('safe-wheel-fs-open');
      redrawWheelLater();
      if(card.requestFullscreen){ card.requestFullscreen().catch(()=>{}); }
    }

    function leaveFs(){
      card.classList.remove('safe-wheel-fullscreen');
      document.body.classList.remove('safe-wheel-fs-open');
      if(document.fullscreenElement && document.exitFullscreen){ document.exitFullscreen().catch(()=>{}); }
      redrawWheelLater();
    }

    fsBtn.addEventListener('click', enterFs);
    exitBtn.addEventListener('click', leaveFs);
    document.addEventListener('keydown', e=>{ if(e.key==='Escape') leaveFs(); });
    document.addEventListener('fullscreenchange', ()=>{
      if(!document.fullscreenElement) card.classList.remove('safe-wheel-fullscreen');
      redrawWheelLater();
    });

    targetParent.appendChild(fsBtn);
    card.appendChild(exitBtn);
  }

  function redrawWheelLater(){
    setTimeout(()=>{
      try{
        if(window.UI && typeof window.UI.drawWheel==='function') window.UI.drawWheel();
      }catch(e){}
    },80);
    setTimeout(()=>{
      try{
        if(window.UI && typeof window.UI.drawWheel==='function') window.UI.drawWheel();
      }catch(e){}
    },260);
  }

  function addClassAnalysisSummary(){
    const tab=document.getElementById('tab-class-analysis');
    if(!tab || document.getElementById('safeAnalysisSummary')) return;
    const host=tab.querySelector('.card,.panel,.tab-body,.card-body') || tab.firstElementChild || tab;
    if(!host) return;
    const wrap=document.createElement('div');
    wrap.id='safeAnalysisSummary';
    wrap.className='safe-analysis-summary';
    wrap.innerHTML=''
      +'<div class="safe-summary-card"><div class="k">عدد المتعلمين</div><div class="v" id="safeCountStudents">—</div></div>'
      +'<div class="safe-summary-card"><div class="k">المعدل العام</div><div class="v" id="safeAvgClass">—</div></div>'
      +'<div class="safe-summary-card"><div class="k">أعلى نقطة</div><div class="v" id="safeTopScore">—</div></div>'
      +'<div class="safe-summary-card"><div class="k">متعثرون</div><div class="v" id="safeStruggling">—</div></div>';
    host.prepend(wrap);
    refreshClassAnalysisSummary();
  }

  function collectStudents(){
    const candidates=[window.students, window.learners, window.appData?.students, window.DATA?.students];
    for(const c of candidates){
      if(Array.isArray(c) && c.length) return c;
    }
    return [];
  }

  function extractNumericValues(obj, acc){
    if(!obj) return;
    if(Array.isArray(obj)){ obj.forEach(v=>extractNumericValues(v, acc)); return; }
    if(typeof obj==='object'){
      Object.keys(obj).forEach(k=>{
        if(/name|nom|fullname|notes?|comment|observation|id|code|gender|sex/i.test(k)) return;
        extractNumericValues(obj[k], acc);
      });
      return;
    }
    const n=Number(obj);
    if(Number.isFinite(n) && n>=0 && n<=10) acc.push(n);
  }

  function studentAverage(student){
    const arr=[];
    extractNumericValues(student, arr);
    if(!arr.length) return null;
    return arr.reduce((a,b)=>a+b,0)/arr.length;
  }

  function refreshClassAnalysisSummary(){
    const students=collectStudents();
    const avgs=students.map(studentAverage).filter(v=>typeof v==='number' && !Number.isNaN(v));
    const count=students.length;
    const avg=avgs.length ? (avgs.reduce((a,b)=>a+b,0)/avgs.length) : null;
    const top=avgs.length ? Math.max(...avgs) : null;
    const struggling=avgs.filter(v=>v<5).length;

    const set=(id,val)=>{ const el=document.getElementById(id); if(el) el.textContent=val; };
    set('safeCountStudents', String(count));
    set('safeAvgClass', avg==null ? '—' : avg.toFixed(2));
    set('safeTopScore', top==null ? '—' : top.toFixed(2));
    set('safeStruggling', String(struggling));
  }

  function patchSwitchTab(){
    if(typeof window.switchTab!=='function' || window.__safePatchSwitchTab) return;
    const orig=window.switchTab;
    window.switchTab=function(){
      const r=orig.apply(this, arguments);
      setTimeout(()=>{
        hideForbiddenAreas();
        improvePrintButtons();
        addWheelFullscreen();
        addClassAnalysisSummary();
        refreshClassAnalysisSummary();
      },50);
      return r;
    };
    window.__safePatchSwitchTab=true;
  }

  function patchInitApp(){
    if(typeof window.initApp!=='function' || window.__safePatchInitApp) return;
    const orig=window.initApp;
    window.initApp=function(){
      const r=orig.apply(this, arguments);
      setTimeout(()=>{
        hideForbiddenAreas();
        improvePrintButtons();
        addWheelFullscreen();
        addClassAnalysisSummary();
        refreshClassAnalysisSummary();
      },200);
      return r;
    };
    window.__safePatchInitApp=true;
  }

  onReady(function(){
    hideForbiddenAreas();
    improvePrintButtons();
    addWheelFullscreen();
    addClassAnalysisSummary();
    refreshClassAnalysisSummary();
    patchSwitchTab();
    patchInitApp();

    const mo=new MutationObserver(()=>{
      hideForbiddenAreas();
      improvePrintButtons();
      addWheelFullscreen();
      addClassAnalysisSummary();
    });
    mo.observe(document.documentElement,{childList:true,subtree:true});

    window.addEventListener('load',()=>{
      setTimeout(()=>{
        hideForbiddenAreas();
        improvePrintButtons();
        addWheelFullscreen();
        addClassAnalysisSummary();
        refreshClassAnalysisSummary();
      },300);
    });
  });
})();
