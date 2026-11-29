/* backup — export / import of .spindle backups */
 /* =========================================================
    FOLDER-AWARE BACKUP / EXPORT & IMPORT (WITH STRICT 20-CAP)
    ========================================================= */
 function findOrCreateTargetFolder(preferredName,preferredOriginalId,idResolutionMap,pendingCounts=new Map()){
   const cleanName=(preferredName||"").trim()||t("folder_imported");
   const totalInFolder=fId=>folderProjectCount(fId)+(pendingCounts.get(fId)||0);

   if(preferredOriginalId&&idResolutionMap.has(preferredOriginalId)){
     const mappedId=idResolutionMap.get(preferredOriginalId);
     const existing=folders.find(f=>f.id===mappedId);
     if(existing&&totalInFolder(existing.id)<MAX_PROJECTS_PER_FOLDER)return existing.id;
   }

   let candidate=folders.find(f=>{
     const fname=f.name.trim().toLowerCase();
     const targetLower=cleanName.toLowerCase();
     return (fname===targetLower||fname.startsWith(targetLower+" ("))&&totalInFolder(f.id)<MAX_PROJECTS_PER_FOLDER;
   });
   if(candidate){
     if(preferredOriginalId)idResolutionMap.set(preferredOriginalId,candidate.id);
     return candidate.id;
   }

   let finalName=cleanName;
   let suffix=2;
   while(folders.some(f=>f.name.trim().toLowerCase()===finalName.toLowerCase())){
     finalName=`${cleanName} (${suffix++})`;
   }
   const created=makeFolder(finalName);
   folders.push(created);
   saveFolders();
   if(preferredOriginalId)idResolutionMap.set(preferredOriginalId,created.id);
   return created.id;
 }

 function assignFolderWithCapacity(preferredFolderId,preferredFolderName,idResolutionMap,pendingCounts=new Map()){
   const totalInFolder=fId=>folderProjectCount(fId)+(pendingCounts.get(fId)||0);
   if(preferredFolderId&&folders.some(f=>f.id===preferredFolderId)&&totalInFolder(preferredFolderId)<MAX_PROJECTS_PER_FOLDER){
     return preferredFolderId;
   }
   if(preferredFolderName){
     return findOrCreateTargetFolder(preferredFolderName,preferredFolderId,idResolutionMap,pendingCounts);
   }
   if(totalInFolder(activeFolderId)<MAX_PROJECTS_PER_FOLDER){
     return activeFolderId;
   }
   return findOrCreateTargetFolder(t("folder_imported"),null,idResolutionMap,pendingCounts);
 }

 function normalizeImportedProject(raw,fileName,targetFolderId=null){
   if(!raw||typeof raw!=="object")throw new Error(t("err_import_json"));
   const source=raw.project&&typeof raw.project==="object"?raw.project:raw;
   if(!Array.isArray(source.nodes)||!Array.isArray(source.edges))throw new Error(t("err_import_format"));
   const assignedFolderId=targetFolderId||assignFolderWithCapacity(null,source.folderName||null,new Map(),new Map());
   const imported=makeProject(String(source.name||fileName.replace(/\.(json|spindle)$/i,"")||"Imported project").trim()||"Imported project",assignedFolderId);
   imported.createdAt=Number(source.createdAt)||Date.now();
   imported.updatedAt=Date.now();
   imported.camera=source.camera&&typeof source.camera==="object"?{x:Number(source.camera.x)||0,y:Number(source.camera.y)||0,scale:Number(source.camera.scale)||1}:{x:0,y:0,scale:1};
   const idMap=new Map();
   imported.nodes=source.nodes.map(n=>{
     const id=uid();
     if(n?.id)idMap.set(n.id,id);
     return {...deepClone(n),id,attachments:Array.isArray(n?.attachments)?n.attachments:[]};
   });
   imported.edges=source.edges.map(e=>({id:edgeUid(),a:idMap.get(e?.a),b:idMap.get(e?.b),kind:e?.kind||"related"})).filter(e=>e.a&&e.b&&e.a!==e.b);
   return imported;
 }

 function backupProjectsSnapshot(){
   const folderById=new Map(folders.map(f=>[f.id,f]));
   const source=projects.map(p=>{
     const copy=cloneProject(p);
     const f=folderById.get(copy.folderId||folders[0].id)||folders[0];
     copy.folderId=f.id;
     copy.folderName=f.name;
     return copy;
   });
   tabs.forEach(tab=>{
     const copy=cloneProject(tab.state);
     const f=folderById.get(copy.folderId||folders[0].id)||folders[0];
     copy.folderId=f.id;
     copy.folderName=f.name;
     const i=source.findIndex(p=>p.id===tab.id);
     if(i>=0)source[i]=copy;
     else source.push(copy);
   });
   return source;
 }

 function backupFoldersSnapshot(){
   return folders.map(f=>({id:f.id,name:f.name,createdAt:f.createdAt||Date.now()}));
 }

 function triggerSpindleDownload(blob,filename){
   const typedBlob=new Blob([blob],{type:"application/octet-stream"});
   const url=URL.createObjectURL(typedBlob);
   const a=document.createElement("a");
   a.href=url;
   a.download=filename;
   a.style.display="none";
   document.body.appendChild(a);
   a.click();
   a.remove();
   setTimeout(()=>URL.revokeObjectURL(url),4000);
 }
 function fallbackJsonExport(){
   try{
     const snapshot=backupProjectsSnapshot();
     const foldersSnap=backupFoldersSnapshot();
     const payload=JSON.stringify({format:"SPINDLE_BACKUP",version:2,createdAt:Date.now(),app:"SPINDLE",folders:foldersSnap,projects:snapshot},null,2);
     triggerSpindleDownload(new Blob([payload],{type:"application/octet-stream"}),`spindle-backup-${new Date().toISOString().slice(0,10)}.spindle`);
     toast(t("toast_json_export").replace("{n}",snapshot.length),"success");
   }catch(err){console.error(err);toast(t("toast_export_fail")+(err?.message||t("err_unknown")),"error")}
 }
 async function exportBackup(){
   if(!window.JSZip){fallbackJsonExport();return}
   try{
     const zip=new JSZip();
     const snapshot=backupProjectsSnapshot();
     const foldersSnap=backupFoldersSnapshot();
     const attachmentIds=new Set();
     snapshot.forEach(project=>(project.nodes||[]).forEach(n=>(n.attachments||[]).forEach(a=>{if(a?.id)attachmentIds.add(String(a.id))})));
     zip.file("backup.json",JSON.stringify({format:"SPINDLE_BACKUP",version:2,createdAt:Date.now(),app:"SPINDLE",folders:foldersSnap,projects:snapshot},null,2));
     const attachmentsFolder=zip.folder("attachments");
     let missing=0;
     for(const id of attachmentIds){
       const blob=await getAttachment(id);
       if(blob)attachmentsFolder.file(id,blob);
       else missing++;
     }
     const out=await zip.generateAsync({type:"arraybuffer",compression:"DEFLATE",compressionOptions:{level:6}});
     triggerSpindleDownload(new Blob([out],{type:"application/octet-stream"}),`spindle-backup-${new Date().toISOString().slice(0,10)}.spindle`);
     toast(t("toast_backup_ok").replace("{p}",snapshot.length).replace("{f}",attachmentIds.size-missing),"success");
     if(missing)toast(t("toast_backup_missing").replace("{n}",missing),"error");
   }catch(err){
     console.error(err);
     toast(t("toast_zip_fail"),"error");
     fallbackJsonExport();
   }
 }
 function remapProjectAttachmentIds(project){
   const map=new Map();
   (project.nodes||[]).forEach(n=>(n.attachments||[]).forEach(a=>{
     if(!a?.id)return;
     const old=String(a.id);
     if(!map.has(old))map.set(old,"a"+Date.now().toString(36)+Math.random().toString(36).slice(2,10));
     a.id=map.get(old);
   }));
   return map;
 }

 function importBackupProjectsArray(backup,zip=null){
   const backupFoldersById=new Map();
   if(Array.isArray(backup.folders)){
     backup.folders.forEach(bf=>{
       if(bf&&bf.id&&bf.name)backupFoldersById.set(String(bf.id),String(bf.name));
     });
   }
   const foldersCountBefore=folders.length;
   const idResolutionMap=new Map();
   const pendingCounts=new Map();
   let lastTargetFolderId=activeFolderId;

   const prepared=backup.projects.map(rawProject=>{
     const origFolderId=rawProject?.folderId?String(rawProject.folderId):null;
     const origFolderName=(rawProject?.folderName||(origFolderId?backupFoldersById.get(origFolderId):"")||"").trim();
     let targetFolderId;
     if(origFolderName){
       targetFolderId=findOrCreateTargetFolder(origFolderName,origFolderId,idResolutionMap,pendingCounts);
     }else{
       targetFolderId=assignFolderWithCapacity(null,null,idResolutionMap,pendingCounts);
     }
     pendingCounts.set(targetFolderId,(pendingCounts.get(targetFolderId)||0)+1);
     lastTargetFolderId=targetFolderId;
     return normalizeImportedProject(rawProject,`${rawProject.name||"Imported project"}.spindle`,targetFolderId);
   });

   const createdFoldersCount=Math.max(0,folders.length-foldersCountBefore);
   if(lastTargetFolderId&&folders.some(f=>f.id===lastTargetFolderId)){
     activeFolderId=lastTargetFolderId;
     localStorage.setItem("spindle-active-folder",activeFolderId);
   }
   return {prepared,createdFoldersCount};
 }

 async function importBackupFromZip(file){
   if(!window.JSZip)throw new Error(t("err_jszip"));
   const zip=await JSZip.loadAsync(file);
   const backupEntry=zip.file("backup.json");
   if(!backupEntry)throw new Error(t("err_no_backup"));
   const backup=JSON.parse(await backupEntry.async("string"));
   if(backup.format!=="SPINDLE_BACKUP"||!Array.isArray(backup.projects))throw new Error(t("err_not_backup"));

   const {prepared,createdFoldersCount}=importBackupProjectsArray(backup,zip);
   let importedProjects=0,importedFiles=0,missingFiles=0;

   for(const project of prepared){
     const attachmentMap=remapProjectAttachmentIds(project);
     for(const [oldId,newId] of attachmentMap){
       const entry=zip.file(`attachments/${oldId}`);
       if(!entry){missingFiles++;continue}
       const blob=await entry.async("blob");
       await putAttachment(newId,blob);
       importedFiles++;
     }
     projects.unshift(project);
     await persistProjectData(project);
     importedProjects++;
   }

   if(importedProjects){
     if(appMode==="profile")renderProfileView();
     else activateTab(projects[0].id);
     const msg=createdFoldersCount>0
       ?t("toast_restore_folders").replace("{p}",importedProjects).replace("{fld}",createdFoldersCount).replace("{f}",importedFiles)
       :t("toast_restore").replace("{p}",importedProjects).replace("{f}",importedFiles);
     toast(msg,"success");
     if(missingFiles)toast(t("toast_restore_missing").replace("{n}",missingFiles),"error");
   }
 }
 async function importProjectFile(file){
   try{
     const head=new Uint8Array(await file.slice(0,4).arrayBuffer());
     const isZip=head[0]===0x50&&head[1]===0x4B;
     if(isZip){
       await importBackupFromZip(file);
     }else{
       const raw=JSON.parse(await file.text());
       if(raw.format==="SPINDLE_BACKUP"&&Array.isArray(raw.projects)){
         const {prepared,createdFoldersCount}=importBackupProjectsArray(raw,null);
         for(const imported of prepared){
           projects.unshift(imported);
           await persistProjectData(imported);
         }
         if(appMode==="profile")renderProfileView();
         else if(prepared.length)activateTab(projects[0].id);
         const msg=createdFoldersCount>0
           ?t("toast_restore_folders").replace("{p}",prepared.length).replace("{fld}",createdFoldersCount).replace("{f}",0)
           :t("toast_restore").replace("{p}",prepared.length).replace("{f}",0);
         toast(msg,"success");
       }else{
         const targetFolderId=assignFolderWithCapacity(null,raw?.folderName||null,new Map(),new Map());
         const imported=normalizeImportedProject(raw,file.name||"imported-project.spindle",targetFolderId);
         activeFolderId=targetFolderId;
         localStorage.setItem("spindle-active-folder",activeFolderId);
         projects.unshift(imported);
         await persistProjectData(imported);
         if(appMode==="profile")renderProfileView();
         else activateTab(imported.id);
         toast(t("toast_import_ok").replace("{name}",imported.name),"success");
       }
     }
   }catch(err){
     console.error(err);
     toast(err?.message||t("toast_import_fail"),"error");
   }finally{
     const input=$("#importFileInput");if(input)input.value="";
   }
 }
