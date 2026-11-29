/* folders — folder model + CRUD (needs to load before state.js) */
 function makeFolder(name="Новая папка"){return {id:folderUid(),name:String(name||"").trim()||t("folder_default"),createdAt:Date.now()}}
 function initFolders(){
   let list=null;
   try{list=JSON.parse(localStorage.getItem(FOLDERS_STORAGE)||"null")}catch{}
   if(!Array.isArray(list)||!list.length){
     list=[{id:"f-default",name:t("folder_main"),createdAt:Date.now()}];
     localStorage.setItem(FOLDERS_STORAGE,JSON.stringify(list));
   }
   return list;
 }
 function saveFolders(){localStorage.setItem(FOLDERS_STORAGE,JSON.stringify(folders))}
 function folderProjectCount(folderId){
   return projects.filter(p=>(p.folderId||folders[0].id)===folderId).length;
 }

 function createFolder(){
   const f=makeFolder(t("folder_default"));
   folders.push(f);
   activeFolderId=f.id;
   editingFolderId=f.id;
   if(sideCompact){
     sideCompact=false;
     applySideCompact();
   }
   saveFolders();
   localStorage.setItem("spindle-active-folder",activeFolderId);
   renderProfileView();
   toast(t("folder_created"),"success");
   requestAnimationFrame(()=>{
     const inp=document.querySelector(`[data-folder-rename-input="${f.id}"]`);
     if(inp){inp.focus();inp.select()}
   });
 }

 function commitFolderRename(folderId,val){
   const f=folders.find(x=>x.id===folderId);
   if(!f)return;
   f.name=(val||"").trim()||t("folder_default");
   editingFolderId=null;
   saveFolders();
   renderProfileView();
   toast(t("folder_renamed"));
 }

 function openDeleteFolderModal(folderId){
   const f=folders.find(x=>x.id===folderId);
   const overlay=$("#deleteFolderOverlay");
   const text=$("#deleteFolderText");
   if(!f||!overlay||!text)return;
   pendingDeleteFolderId=folderId;
   const cnt=folderProjectCount(folderId);
   if(cnt>0){
     text.textContent=t("df_text_with_projects")
       .replace("{name}",f.name)
       .replace("{n}",cnt)
       .replace("{p}",plural(cnt,t("pl_projects")));
   }else{
     text.textContent=t("df_text_empty").replace("{name}",f.name);
   }
   overlay.classList.remove("hidden");
 }

 function closeDeleteFolderModal(){
   pendingDeleteFolderId=null;
   const overlay=$("#deleteFolderOverlay");
   if(overlay)overlay.classList.add("hidden");
 }

 async function confirmDeleteFolder(){
   const folderId=pendingDeleteFolderId;
   closeDeleteFolderModal();
   if(!folderId)return;
   const idx=folders.findIndex(f=>f.id===folderId);
   if(idx<0)return;

   const projectsInFolder=projects.filter(p=>(p.folderId||folders[0].id)===folderId);
   const removedIds=new Set(projectsInFolder.map(p=>p.id));

   for(const p of projectsInFolder){
     const timer=autosaveTimers.get(p.id);
     if(timer){clearTimeout(timer);autosaveTimers.delete(p.id)}
     try{await idbDeleteProject(p.id)}catch(err){console.error(err)}
   }

   projects=projects.filter(p=>!removedIds.has(p.id));
   tabs=tabs.filter(tb=>!removedIds.has(tb.id));
   if(activeTabId&&removedIds.has(activeTabId))activeTabId=null;

   folders.splice(idx,1);
   if(editingFolderId===folderId)editingFolderId=null;

   if(!folders.length){
     const fallbackFolder={id:"f-default",name:t("folder_main"),createdAt:Date.now()};
     folders.push(fallbackFolder);
   }

   if(activeFolderId===folderId||!folders.some(f=>f.id===activeFolderId)){
     activeFolderId=folders[0].id;
     localStorage.setItem("spindle-active-folder",activeFolderId);
   }

   if(!projects.length){
     const fresh=makeProject("My thinking",folders[0].id);
     projects.push(fresh);
     try{await idbPutProject(fresh)}catch(err){console.error(err)}
   }

   if(!projects.some(p=>p.id===activeProjectId)){
     state=projects[0];
     activeProjectId=state.id;
     localStorage.setItem("mindflow-active-project",activeProjectId);
   }

   saveFolders();
   await garbageCollectAttachments();
   syncCanvasControlsVisibility();
   renderWorkspaceTabs();
   renderProfileView();
   toast(t("folder_deleted"));
 }
