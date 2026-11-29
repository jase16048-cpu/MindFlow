/* storage — IndexedDB: projects, attachment blobs, attachment GC */
 let projectDbPromise=null;
 function openProjectDb(){
   if(projectDbPromise)return projectDbPromise;
   projectDbPromise=new Promise((resolve,reject)=>{
     const req=indexedDB.open(PROJECT_DB,1);
     req.onupgradeneeded=()=>{const db=req.result;if(!db.objectStoreNames.contains(PROJECT_STORE))db.createObjectStore(PROJECT_STORE,{keyPath:"id"})};
     req.onsuccess=()=>resolve(req.result);
     req.onerror=()=>reject(req.error||new Error(t("err_idb_open")));
   });
   return projectDbPromise;
 }
 async function idbGetAllProjects(){
   const db=await openProjectDb();
   return new Promise((resolve,reject)=>{
     const tx=db.transaction(PROJECT_STORE,"readonly"),store=tx.objectStore(PROJECT_STORE),req=store.getAll();
     req.onsuccess=()=>resolve(Array.isArray(req.result)?req.result:[]);
     req.onerror=()=>reject(req.error||new Error(t("err_idb_read")));
   });
 }
 async function idbPutProject(project){
   const db=await openProjectDb();
   return new Promise((resolve,reject)=>{
     const tx=db.transaction(PROJECT_STORE,"readwrite");
     tx.objectStore(PROJECT_STORE).put(project);
     tx.oncomplete=()=>resolve();
     tx.onerror=()=>reject(tx.error||new Error(t("err_idb_save")));
     tx.onabort=()=>reject(tx.error||new Error(t("err_idb_abort")));
   });
 }
 async function idbDeleteProject(id){
   const db=await openProjectDb();
   return new Promise((resolve,reject)=>{
     const tx=db.transaction(PROJECT_STORE,"readwrite");
     tx.objectStore(PROJECT_STORE).delete(id);
     tx.oncomplete=()=>resolve();
     tx.onerror=()=>reject(tx.error||new Error(t("err_idb_delete")));
   });
 }
 async function idbPutProjects(list){
   const db=await openProjectDb();
   return new Promise((resolve,reject)=>{
     const tx=db.transaction(PROJECT_STORE,"readwrite"),store=tx.objectStore(PROJECT_STORE);
     list.forEach(project=>store.put(project));
     tx.oncomplete=()=>resolve();
     tx.onerror=()=>reject(tx.error||new Error(t("err_idb_save_all")));
   });
 }
 async function initProjectStorage(){
   let stored=await idbGetAllProjects();
   if(!stored.length){
     let legacy=null;
     try{legacy=JSON.parse(localStorage.getItem(STORAGE)||"null")}catch{}
     if(!Array.isArray(legacy)||!legacy.length){
       let old=null;
       try{old=JSON.parse(localStorage.getItem(OLD_STORAGE)||"null")}catch{}
       const first=old&&Array.isArray(old.nodes)?{...old,id:uid(),folderId:folders[0].id,createdAt:Date.now(),updatedAt:Date.now(),name:old.name||"My thinking"}:makeProject("My thinking",folders[0].id);
       legacy=[first];
     }
     await idbPutProjects(legacy);
     stored=legacy;
     localStorage.removeItem(STORAGE);
   }
   let changed=false;
   const counts=new Map();
   folders.forEach(f=>counts.set(f.id,0));

   stored.forEach(p=>{
     if(!p.folderId||!folders.some(f=>f.id===p.folderId)){
       p.folderId=folders[0].id;
       changed=true;
     }
     const curCount=counts.get(p.folderId)||0;
     if(curCount>=MAX_PROJECTS_PER_FOLDER){
       const sourceFolder=folders.find(f=>f.id===p.folderId)||folders[0];
       let target=folders.find(f=>(counts.get(f.id)||0)<MAX_PROJECTS_PER_FOLDER&&f.name.startsWith(sourceFolder.name));
       if(!target){
         let suffix=2;
         let nextName=`${sourceFolder.name} (${suffix})`;
         while(folders.some(f=>f.name.trim().toLowerCase()===nextName.toLowerCase())){
           suffix++;
           nextName=`${sourceFolder.name} (${suffix})`;
         }
         target=makeFolder(nextName);
         folders.push(target);
         counts.set(target.id,0);
         saveFolders();
       }
       p.folderId=target.id;
       changed=true;
     }
     counts.set(p.folderId,(counts.get(p.folderId)||0)+1);
   });
   if(changed)await idbPutProjects(stored);
   stored.sort((a,b)=>(b.createdAt||0)-(a.createdAt||0)); // IndexedDB returns id order; keep newest first like unshift()
   return stored;
 }
 const ATTACHMENT_DB="spindle-attachments-v1";
 const ATTACHMENT_STORE="files";
 let attachmentDbPromise=null, imageViewerUrl=null;
 const thumbUrlCache=new Map();
 async function openAttachmentDb(){
  if(attachmentDbPromise)return attachmentDbPromise;
  attachmentDbPromise=new Promise((resolve,reject)=>{if(!window.indexedDB){reject(new Error("IndexedDB is not available"));return}const req=indexedDB.open(ATTACHMENT_DB,1);req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains(ATTACHMENT_STORE))req.result.createObjectStore(ATTACHMENT_STORE)};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error||new Error("Unable to open attachment storage"))});
  return attachmentDbPromise;
 }
 async function putAttachment(id,file){const db=await openAttachmentDb();await new Promise((resolve,reject)=>{const tx=db.transaction(ATTACHMENT_STORE,"readwrite");tx.objectStore(ATTACHMENT_STORE).put(file,id);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error||new Error("Unable to save attachment"))})}
 async function getAttachment(id){const db=await openAttachmentDb();return await new Promise((resolve,reject)=>{const tx=db.transaction(ATTACHMENT_STORE,"readonly"),req=tx.objectStore(ATTACHMENT_STORE).get(id);req.onsuccess=()=>resolve(req.result||null);req.onerror=()=>reject(req.error||new Error("Unable to read attachment"))})}
 async function getAttachmentThumbUrl(id){
  if(thumbUrlCache.has(id))return thumbUrlCache.get(id);
  const blob=await getAttachment(id);
  if(!blob)return null;
  const url=URL.createObjectURL(blob);
  thumbUrlCache.set(id,url);
  return url;
 }
 function revokeThumbUrl(id){
  const url=thumbUrlCache.get(id);
  if(url){URL.revokeObjectURL(url);thumbUrlCache.delete(id)}
 }
 async function removeAttachmentBlob(id){
  revokeThumbUrl(id);
  try{const db=await openAttachmentDb();await new Promise((resolve,reject)=>{const tx=db.transaction(ATTACHMENT_STORE,"readwrite");tx.objectStore(ATTACHMENT_STORE).delete(id);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)})}catch(err){console.warn(err)}
 }
 async function listAttachmentIds(){
  const db=await openAttachmentDb();
  return await new Promise((resolve,reject)=>{
    const tx=db.transaction(ATTACHMENT_STORE,"readonly"),store=tx.objectStore(ATTACHMENT_STORE),req=store.getAllKeys();
    req.onsuccess=()=>resolve(req.result||[]);
    req.onerror=()=>reject(req.error||new Error("Unable to list attachments"));
  });
 }
 async function garbageCollectAttachments(){
  try{
    const referenced=new Set();
    (Array.isArray(projects)?projects:[]).forEach(project=>(project.nodes||[]).forEach(n=>(n.attachments||[]).forEach(a=>{if(a?.id)referenced.add(String(a.id))})));
    tabs.forEach(tab=>(tab.state.nodes||[]).forEach(n=>(n.attachments||[]).forEach(a=>{if(a?.id)referenced.add(String(a.id))})));
    const stored=await listAttachmentIds();
    const orphaned=stored.filter(id=>!referenced.has(String(id)));
    if(!orphaned.length)return 0;
    orphaned.forEach(id=>revokeThumbUrl(String(id)));
    const db=await openAttachmentDb();
    await new Promise((resolve,reject)=>{
      const tx=db.transaction(ATTACHMENT_STORE,"readwrite"),store=tx.objectStore(ATTACHMENT_STORE);
      orphaned.forEach(id=>store.delete(id));
      tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error||new Error("Unable to clean attachments"));
    });
    return orphaned.length;
  }catch(err){console.warn("SPINDLE Garbage Collection failed:",err);return 0}
 }
 async function saveProjects(){
   try{await idbPutProjects(projects)}catch(err){console.error(err);toast(t("err_save_projects_all")+(err?.message||t("err_unknown")),"error")}
 }
