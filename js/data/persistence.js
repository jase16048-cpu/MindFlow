/* persistence — autosave, dirty tracking, commit */
 const autosaveTimers=new Map();
 const autosavePending=new Map();
 function persistProjectData(project){
   const copy=cloneProject(project);
   const idx=projects.findIndex(p=>p.id===project.id);
   if(idx>=0)projects[idx]=copy;
   else projects.unshift(copy);
   return idbPutProject(copy);
 }
 function activeTab(){return tabs.find(t=>t.id===activeTabId)||null}
 function scheduleAutosave(tab){
   if(!tab)return;
   const oldTimer=autosaveTimers.get(tab.id);
   if(oldTimer)clearTimeout(oldTimer);
   if(autosavePending.has(tab.id))return;
   const timer=setTimeout(async()=>{
     autosaveTimers.delete(tab.id);
     if(!tab.dirty)return;
     autosavePending.set(tab.id,true);
     if(tab.id===activeTabId)$("#saveStatus").textContent=t("status_saving");
     try{
       await persistProjectData(tab.state);
       tab.dirty=false;
       if(tab.id===activeTabId)$("#saveStatus").textContent=t("status_saved");
       renderWorkspaceTabs();
     }catch(err){
       console.error(err);
       if(tab.id===activeTabId)$("#saveStatus").textContent=t("status_failed");
       toast(t("err_autosave")+(err?.message||t("err_unknown")),"error");
     }finally{
       autosavePending.delete(tab.id);
       if(tab.dirty)scheduleAutosave(tab);
     }
   },180);
   autosaveTimers.set(tab.id,timer);
 }

 function markDirty(){
   const tab=activeTab();
   if(!tab)return;
   tab.dirty=true;
   tab.state.updatedAt=Date.now();
   state=tab.state;
   renderWorkspaceTabs();
   $("#saveStatus").textContent=t("status_saving");
   scheduleAutosave(tab);
 }
 function save(){beginUndo();markDirty()}
 async function commitTab(tab,notify=true){
   if(!tab)return;
   const timer=autosaveTimers.get(tab.id);
   if(timer){clearTimeout(timer);autosaveTimers.delete(tab.id)}
   tab.state.updatedAt=Date.now();
   try{
     await persistProjectData(tab.state);
     tab.dirty=false;
     if(tab.id===activeTabId)$("#saveStatus").textContent=t("status_saved");
     renderWorkspaceTabs();
     if(notify)toast(t("status_saved"));
   }catch(err){
     console.error(err);
     if(tab.id===activeTabId)$("#saveStatus").textContent=t("status_failed");
     toast(t("err_save_project")+(err?.message||t("err_unknown")),"error");
   }
 }
 async function commitAllTabs(){await Promise.all(tabs.map(t=>commitTab(t,false)));localStorage.setItem("mindflow-active-project",activeProjectId)}
