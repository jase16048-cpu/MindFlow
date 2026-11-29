/* profile — profile view and project catalog */
 function showProfileView(){
   appMode="profile";
   saveRoute("profile");
   $("#app").classList.remove("inspector-collapsed");
   $("#app").classList.add("catalog-mode");
   $("#profileView").classList.remove("app-view-hidden");
   $("#inspector").classList.remove("open");
   $("#backdrop").classList.remove("open");
   syncCanvasControlsVisibility();
   renderProfileView();
   renderWorkspaceTabs();
 }
 function renderProfileResults(activeFolder){
   const resultsEl=$("#profileResults");
   if(!resultsEl)return;
   const folderProjects=projects.filter(p=>(p.folderId||folders[0].id)===activeFolder.id);
   const q=projectSearch.trim().toLowerCase();
   const list=folderProjects.filter(p=>!q||p.name.toLowerCase().includes(q));
   const displayProject=p=>{const tab=tabs.find(tb=>tb.id===p.id);return tab?tab.state:p};

   resultsEl.innerHTML=list.length
     ?`<div class="project-grid">${list.map(p=>{
       const d=displayProject(p);
       const isOpen=tabs.some(tb=>tb.id===p.id);
       const isDirty=tabs.some(tb=>tb.id===p.id&&tb.dirty);
       return `<article class="project-card">
         <div>
           <input class="project-card-name" data-project-name="${p.id}" value="${esc(d.name)}" placeholder="${esc(t("untitled"))}" aria-label="${esc(t("aria_project_name"))}">
           <p>${d.nodes.length} ${t("lbl_nodes")} · ${d.edges.length} ${t("lbl_edges")}${isDirty?` · ${t("lbl_unsaved")}`:""}</p>
           <div class="project-meta">${t("lbl_updated")} ${new Date(d.updatedAt||Date.now()).toLocaleDateString()}</div>
         </div>
         <div>
           <button type="button" class="project-open" data-open-project="${p.id}">${isOpen?t("btn_switch"):t("btn_open")}</button>
           <button type="button" data-delete-project="${p.id}" style="margin-top:7px;width:100%;border:0;background:transparent;color:#6f6978;font-size:10px">${t("btn_delete")}</button>
         </div>
       </article>`;
     }).join("")}</div>`
     :`<div class="catalog-empty">${t("catalog_empty")}</div>`;

   resultsEl.querySelectorAll("[data-project-name]").forEach(input=>{
     input.oninput=e=>{
       const p=projects.find(x=>x.id===e.target.dataset.projectName);if(!p)return;
       const tab=tabs.find(t=>t.id===p.id);
       if(tab){
         tab.state.name=e.target.value;tab.state.updatedAt=Date.now();tab.dirty=true;
         if(activeTabId===tab.id)$("#projectNameInput").value=tab.state.name;
         updateActiveProjectPill();renderWorkspaceTabs();$("#saveStatus").textContent=t("status_unsaved");
       }else{p.name=e.target.value;p.updatedAt=Date.now();updateActiveProjectPill();saveProjects()}
     };
     input.onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();e.target.blur()}};
     input.onblur=e=>{
       const p=projects.find(x=>x.id===e.target.dataset.projectName);if(!p)return;
       const tab=tabs.find(t=>t.id===p.id);
       const name=e.target.value.trim()||t("untitled");
       e.target.value=name;
       if(tab){
         tab.state.name=name;tab.state.updatedAt=Date.now();tab.dirty=true;
         if(activeTabId===tab.id)$("#projectNameInput").value=name;
         updateActiveProjectPill();$("#saveStatus").textContent=t("status_unsaved");renderWorkspaceTabs();
       }else{p.name=name;p.updatedAt=Date.now();updateActiveProjectPill();saveProjects()}
     };
   });

   resultsEl.querySelectorAll("[data-open-project]").forEach(b=>b.onclick=()=>activateTab(b.dataset.openProject));
   resultsEl.querySelectorAll("[data-delete-project]").forEach(b=>b.onclick=()=>deleteProject(b.dataset.deleteProject));
 }

 function renderProfileView(){
   const folderListEl=$("#folderList");
   const mainEl=$("#profileMain");
   if(!folderListEl||!mainEl)return;

   if(!folders.some(f=>f.id===activeFolderId)){
     activeFolderId=folders[0].id;
   }
   const activeFolder=folders.find(f=>f.id===activeFolderId)||folders[0];
   const addBtn=$("#createFolderBtn");
   if(addBtn){
     addBtn.textContent=sideCompact?"＋":t("folder_new");
   }

   folderListEl.innerHTML=folders.map(f=>{
     const cnt=folderProjectCount(f.id);
     const isActive=f.id===activeFolder.id;
     const isEditing=editingFolderId===f.id;
     return `<div class="folder-item ${isActive?"active":""}" title="${esc(f.name)} (${cnt}/${MAX_PROJECTS_PER_FOLDER})">
       <button type="button" class="folder-select" data-select-folder="${f.id}">
         <span class="folder-ico">📁</span>
         ${isEditing
           ?`<input class="folder-name-input" data-folder-rename-input="${f.id}" value="${esc(f.name)}" maxlength="60">`
           :`<span class="folder-label">${esc(f.name)}</span>`}
       </button>
       <span class="folder-count">${cnt}/${MAX_PROJECTS_PER_FOLDER}</span>
       <div class="folder-actions">
         <button type="button" class="folder-icon-btn" data-rename-folder="${f.id}" title="${esc(t("folder_rename_title"))}" aria-label="${esc(t("folder_rename_title"))}">✎</button>
         <button type="button" class="folder-icon-btn del" data-delete-folder="${f.id}" title="${esc(t("folder_delete_title"))}" aria-label="${esc(t("folder_delete_title"))}">🗑</button>
       </div>
     </div>`;
   }).join("");

   folderListEl.querySelectorAll("[data-select-folder]").forEach(btn=>{
     btn.onclick=e=>{
       if(e.target.closest("[data-folder-rename-input]")||e.target.closest(".folder-actions"))return;
       activeFolderId=btn.dataset.selectFolder;
       localStorage.setItem("spindle-active-folder",activeFolderId);
       renderProfileView();
     };
   });

   folderListEl.querySelectorAll("[data-rename-folder]").forEach(btn=>{
     btn.onclick=e=>{
       e.preventDefault();
       e.stopPropagation();
       const id=btn.dataset.renameFolder;
       editingFolderId=id;
       if(sideCompact){
         sideCompact=false;
         applySideCompact();
       }
       renderProfileView();
       requestAnimationFrame(()=>{
         const inp=document.querySelector(`[data-folder-rename-input="${id}"]`);
         if(inp){inp.focus();inp.select()}
       });
     };
   });

   folderListEl.querySelectorAll("[data-folder-rename-input]").forEach(inp=>{
     const id=inp.dataset.folderRenameInput;
     inp.onkeydown=e=>{
       if(e.key==="Enter"){e.preventDefault();commitFolderRename(id,inp.value)}
       if(e.key==="Escape"){e.preventDefault();editingFolderId=null;renderProfileView()}
     };
     inp.onblur=()=>commitFolderRename(id,inp.value);
   });

   folderListEl.querySelectorAll("[data-delete-folder]").forEach(btn=>{
     btn.onclick=e=>{
       e.preventDefault();
       e.stopPropagation();
       openDeleteFolderModal(btn.dataset.deleteFolder);
     };
   });

   const folderProjects=projects.filter(p=>(p.folderId||folders[0].id)===activeFolder.id);
   const atLimit=folderProjects.length>=MAX_PROJECTS_PER_FOLDER;

   mainEl.innerHTML=`<div class="catalog-head">
     <div>
       <h1>${esc(t("projects_heading"))} · ${esc(activeFolder.name)}</h1>
       <p>${folderProjects.length}/${MAX_PROJECTS_PER_FOLDER} ${plural(folderProjects.length,t("pl_projects"))} · ${t("catalog_sub")}</p>
     </div>
     <div class="catalog-actions">
       <input class="catalog-search" id="projectSearch" value="${esc(projectSearch)}" placeholder="${esc(t("search_projects_ph"))}">
       <div class="catalog-io-row">
         <button type="button" class="top-btn" id="profileImportBtn">↑ ${esc(t("btn_import"))}</button>
         <button type="button" class="top-btn" id="profileExportBtn">↓ ${esc(t("btn_export_short"))}</button>
       </div>
       <button type="button" class="catalog-new" id="catalogNew" ${atLimit?'title="'+esc(t("folder_limit_reached"))+'"':""}>${t("catalog_new")}</button>
     </div>
   </div>
   <div id="profileResults"></div>`;

   const searchEl=$("#projectSearch");
   if(searchEl){
     searchEl.oninput=e=>{
       projectSearch=e.target.value;
       renderProfileResults(activeFolder);
     };
   }
   $("#profileImportBtn").onclick=()=>$("#importFileInput").click();
   $("#profileExportBtn").onclick=exportBackup;
   $("#catalogNew").onclick=newProject;

   renderProfileResults(activeFolder);
 }
