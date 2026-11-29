/* attachments — adding/opening/removing node attachments */
 async function addFilesToNode(files){
  const selectedNode=selected?node(selected):null;if(!selectedNode){toast(t("toast_select_node"));return}const list=[...files].filter(Boolean);if(!list.length)return;beginUndo(true);selectedNode.attachments=Array.isArray(selectedNode.attachments)?selectedNode.attachments:[];let remainingImages=Math.max(0,MAX_IMAGES_PER_NODE-selectedNode.attachments.filter(a=>a.kind==="image").length),added=0,skipped=0;
  for(const file of list){const isImage=attachmentIsImage(file);if(isImage&&remainingImages<=0){skipped++;continue}const id="a"+Date.now().toString(36)+Math.random().toString(36).slice(2,9);try{await putAttachment(id,file);selectedNode.attachments.push({id,name:file.name||"Untitled file",type:file.type||"application/octet-stream",size:file.size||0,kind:isImage?"image":"file",createdAt:Date.now()});if(isImage)remainingImages--;added++}catch(err){console.error(err);toast(t("toast_save_file_fail"))}}
  if(added){save();render();renderInspector()}if(skipped)toast(t("toast_images_limit",{n:skipped}));
 }
 async function openAttachment(attachment){
  try{
   const blob=await getAttachment(attachment.id);
   if(!blob){toast(t("toast_file_missing"));return}
   const url=URL.createObjectURL(blob);
   if(attachment.kind==="image"){
    const viewer=$("#imageViewer"),img=$("#imageViewerImg");
    if(!viewer||!img){URL.revokeObjectURL(url);toast(t("toast_viewer_unavailable"));return}
    if(imageViewerUrl)URL.revokeObjectURL(imageViewerUrl);
    imageViewerUrl=url;
    img.onerror=()=>{toast(t("toast_img_format"));closeImageViewer()};
    img.onload=()=>viewer.classList.remove("hidden");
    img.src=url;
   }else{
    const a=document.createElement("a");a.href=url;a.download=attachment.name||"download";a.target="_blank";document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)
   }
  }catch(err){console.error(err);toast(t("toast_open_fail"))}
 }
 function closeImageViewer(){
  if(imageViewerUrl){URL.revokeObjectURL(imageViewerUrl);imageViewerUrl=null}
  const img=$("#imageViewerImg"),viewer=$("#imageViewer");
  if(img){img.onload=null;img.onerror=null;img.removeAttribute("src")}
  if(viewer)viewer.classList.add("hidden")
 }
 async function deleteNodeAttachment(nodeId,attachmentId){const n=node(nodeId);if(!n)return;beginUndo(true);n.attachments=Array.isArray(n.attachments)?n.attachments:[];n.attachments=n.attachments.filter(a=>a.id!==attachmentId);revokeThumbUrl(attachmentId);save();render();renderInspector();await garbageCollectAttachments()}
