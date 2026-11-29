/* projects — project + tab lifecycle, create/delete/close dialogs */
 function makeProject(name="My thinking",folderId=null){
   return {id:uid(),folderId:folderId||(folders?.[0]?.id||"f-default"),name,nodes:[],edges:[],camera:{x:0,y:0,scale:1},createdAt:Date.now(),updatedAt:Date.now()}
 }
 function renderWorkspaceTabs(){
   const box=$("#workspaceTabs");if(!box)return;
   if(!tabs.length){box.innerHTML=`<div class="workspace-tabs-empty">${t("tabs_empty")}</div>`;return}
   box.innerHTML=tabs.map(tb=>`<button type="button" class="workspace-tab ${tb.id===activeTabId?"active":""}" data-tab-id="${tb.id}"><span class="workspace-tab-name">${esc((tb.state.name||"").trim()||t("untitled"))}</span>${tb.dirty?`<span class="workspace-tab-dot" title="${esc(t("status_unsaved"))}"></span>`:''}<span class="workspace-tab-close" data-close-tab="${tb.id}" aria-label="Close project">×</span></button>`).join("");
   box.querySelectorAll("[data-tab-id]").forEach(b=>b.onclick=e=>{if(e.target.closest("[data-close-tab]"))return;activateTab(b.dataset.tabId)});
   box.querySelectorAll("[data-close-tab]").forEach(b=>b.onclick=e=>{e.stopPropagation();requestCloseTab(b.dataset.closeTab)});
 }
 function openProjectTab(id){
   let tab=tabs.find(t=>t.id===id);
   if(!tab){
     const source=projects.find(p=>p.id===id);
     if(!source)return null;
     tab={id:source.id,state:cloneProject(source),dirty:false};
     tabs.push(tab);
   }
   return tab;
 }
 function activateTab(id){
   const tab=openProjectTab(id);if(!tab)return;
   activeTabId=tab.id;activeProjectId=tab.id;state=tab.state;
   if(state.folderId&&folders.some(f=>f.id===state.folderId)){
     activeFolderId=state.folderId;
     localStorage.setItem("spindle-active-folder",activeFolderId);
   }
   undoStack=[];redoStack=[];
   localStorage.setItem("mindflow-active-project",id);
   saveRoute("canvas");
   selected=null;selectedEdge=null;searchTerm="";filter="map";appMode="canvas";
   $("#app").classList.remove("catalog-mode");
   $("#profileView").classList.add("app-view-hidden");
   $("#projectNameInput").value=state.name;
   $("#saveStatus").textContent=tab.dirty?t("status_unsaved"):t("status_saved");
   syncCanvasControlsVisibility();
   renderWorkspaceTabs();render();setTimeout(centerIfEmpty,20);
 }
 function openCreateProjectModal(){
   const countInFolder=folderProjectCount(activeFolderId);
   if(countInFolder>=MAX_PROJECTS_PER_FOLDER){
     toast(t("folder_limit_reached"),"error");
     return;
   }
   const overlay=$("#createProjectOverlay"),input=$("#createProjectInput");
   if(!overlay||!input)return;
   input.value=t("default_project");overlay.classList.remove("hidden");
   requestAnimationFrame(()=>{input.focus();input.select()});
 }
 function closeCreateProjectModal(){
   const overlay=$("#createProjectOverlay");if(overlay)overlay.classList.add("hidden");
 }
 async function createProjectFromModal(){
   if(folderProjectCount(activeFolderId)>=MAX_PROJECTS_PER_FOLDER){
     closeCreateProjectModal();
     toast(t("folder_limit_reached"),"error");
     return;
   }
   const input=$("#createProjectInput");
   const name=(input?.value||"").trim()||t("default_project");
   const p=makeProject(name,activeFolderId);projects.unshift(p);
   try{await idbPutProject(p)}catch(err){console.error(err);toast(t("err_create")+(err?.message||t("err_unknown")),"error");return}
   closeCreateProjectModal();activateTab(p.id);toast(t("toast_created"),"success");
 }
 function newProject(){openCreateProjectModal()}
 function renameProject(value){
   beginUndo();
   state.name=String(value??"");
   save();
   renderWorkspaceTabs();
   updateActiveProjectPill();
 }
 function commitProjectNameInput(value){
   const finalName=String(value??"").trim()||t("untitled");
   if(state.name!==finalName){
     beginUndo(true);
     state.name=finalName;
     save();
   }
   const inp=$("#projectNameInput");
   if(inp&&inp.value!==finalName)inp.value=finalName;
   renderWorkspaceTabs();
   updateActiveProjectPill();
   if(appMode==="profile")renderProfileView();
 }
 function openDeleteProjectModal(id){
   const p=projects.find(x=>x.id===id),overlay=$("#deleteProjectOverlay"),text=$("#deleteProjectText");
   if(!p||!overlay||!text)return;
   pendingDeleteProjectId=id;
   text.textContent=t("dp_text").replace("{name}",p.name);
   overlay.classList.remove("hidden");
 }
 function closeDeleteProjectModal(){
   pendingDeleteProjectId=null;
   const overlay=$("#deleteProjectOverlay");if(overlay)overlay.classList.add("hidden");
 }
 async function confirmDeleteProject(){
   const id=pendingDeleteProjectId;
   if(!id){closeDeleteProjectModal();return}
   if(projects.length<=1){closeDeleteProjectModal();toast(t("toast_last_project"));return}
   const p=projects.find(x=>x.id===id);
   if(!p){closeDeleteProjectModal();return}
   if(tabs.some(t=>t.id===id&&t.dirty)){closeDeleteProjectModal();toast(t("toast_delete_dirty"));return}
   closeDeleteProjectModal();
   tabs=tabs.filter(t=>t.id!==id);projects=projects.filter(x=>x.id!==id);
   try{await idbDeleteProject(id)}catch(err){console.error(err);toast(t("toast_del_storage_fail"),"error")}
   if(activeTabId===id){activeTabId=null;state=projects[0];activeProjectId=state.id;showProfileView()}
   await garbageCollectAttachments();
   renderWorkspaceTabs();updateActiveProjectPill();
   if(appMode==="profile")renderProfileView();
   toast(t("toast_project_deleted"))
 }
 function deleteProject(id){
   if(projects.length<=1){toast(t("toast_last_project"));return}
   const p=projects.find(x=>x.id===id);if(!p)return;
   if(tabs.some(t=>t.id===id&&t.dirty)){toast(t("toast_delete_dirty"));return}
   openDeleteProjectModal(id);
 }
 function requestCloseTab(id){
   const tab=tabs.find(t=>t.id===id);if(!tab)return;
   if(!tab.dirty){finishCloseTab(id,false);return}
   pendingCloseTabId=id;$("#closeProjectTitle").textContent=t("close_tab_title").replace("{name}",(tab.state.name||"").trim()||t("untitled"));$("#closeProjectText").textContent=t("cl_text");$("#closeProjectOverlay").classList.remove("hidden");
 }
 async function discardTabAttachments(tab){
   const persisted=projects.find(p=>p.id===tab.id);const keep=new Set();
   (persisted?.nodes||[]).forEach(n=>(n.attachments||[]).forEach(a=>keep.add(a.id)));
   (tab.state.nodes||[]).forEach(n=>(n.attachments||[]).forEach(a=>{if(!keep.has(a.id))removeAttachmentBlob(a.id)}));
 }
 async function finishCloseTab(id,discard){
   const idx=tabs.findIndex(t=>t.id===id);if(idx<0)return;
   const tab=tabs[idx];if(discard)await discardTabAttachments(tab);else await commitTab(tab,false);
   tabs.splice(idx,1);
   if(activeTabId===id){
     const next=tabs[idx]||tabs[idx-1];
     if(next)activateTab(next.id);
     else{activeTabId=null;showProfileView()}
   }else renderWorkspaceTabs();
   pendingCloseTabId=null;
 }
 function closeProjectModal(){pendingCloseTabId=null;$("#closeProjectOverlay").classList.add("hidden")}
