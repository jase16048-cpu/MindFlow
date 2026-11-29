/* shell — sidebar / topbar visibility state */
 function applySideCompact(){
   $("#app").classList.toggle("side-compact",!!sideCompact);
   localStorage.setItem(SIDE_COMPACT_STORAGE,sideCompact?"1":"0");
   if(appMode==="profile")renderProfileView();
 }
 function syncSideActiveState(){
   $("#profileTabBtn").classList.toggle("active",appMode==="profile");
   $$(".side-type-btn[data-view]").forEach(b=>{
     const isAct=appMode==="canvas"&&filter===b.dataset.view;
     b.classList.toggle("active",isAct);
   });
 }

 function updateActiveProjectPill(){
   const pill=$("#activeProjectPill");
   const nameEl=$("#activeProjectPillName");
   if(!pill||!nameEl)return;
   const currentOpen=activeTab()?.state||projects.find(p=>p.id===activeProjectId)||state;
   const hasOpen=!!currentOpen&&projects.some(p=>p.id===currentOpen.id);
   nameEl.textContent=(currentOpen?.name||"").trim()||t("untitled");
   pill.classList.toggle("hidden",appMode!=="profile"||!hasOpen);
 }

 function syncCanvasControlsVisibility(){
   const isCanvas=appMode==="canvas";
   const hasOpenProject=projects.some(p=>p.id===(activeTabId||activeProjectId));
   $$(".canvas-only-ctrl").forEach(el=>el.classList.toggle("app-view-hidden",!isCanvas));
   $("#backProjectsBtn").classList.toggle("hidden",!isCanvas);
   $("#returnCanvasBtn").classList.toggle("hidden",isCanvas||!hasOpenProject);
   $("#signOutBtn").classList.toggle("hidden",isCanvas);
   updateActiveProjectPill();
   if(!isCanvas){
     closeInspector();
   }
   syncSideActiveState();
 }
