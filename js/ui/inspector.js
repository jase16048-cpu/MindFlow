/* inspector — right-hand inspector panel */
 function openInspector(){
   if(appMode!=="canvas")return;
   editOpen=true;
   $("#app").classList.remove("inspector-collapsed");
   $("#inspector").classList.add("open");
   $("#backdrop").classList.add("open");
   renderInspector();
   requestAnimationFrame(()=>drawEdges());
 }
 function closeInspector(){
   editOpen=false;
   connectFrom=null;
   $("#app").classList.add("inspector-collapsed");
   $("#inspector").classList.remove("open");
   $("#backdrop").classList.remove("open");
   render();
   requestAnimationFrame(()=>drawEdges());
 }
 function toggleInspector(){
   if(appMode!=="canvas")return;
   const isCollapsed=$("#app").classList.contains("inspector-collapsed")&&!$("#inspector").classList.contains("open");
   if(isCollapsed)openInspector();
   else closeInspector();
 }
 function renderInspector(){
   const count=state.nodes.length,edges=state.edges.length;
   $("#insTitle").textContent=filter==="map"?t("ins_mindmap"):typeLabel(filter);
   const visibleCount=visibleNodes().length;
   $("#insSub").textContent=filter==="map"?`${count} ${t("lbl_nodes")} · ${edges} ${t("lbl_edges")}`:`${visibleCount} ${typeLabel(filter)} · ${edges} ${t("lbl_edges")}`;
   const box=$("#insContent");
   let selectedNode=selected?node(selected):null;
   let html="";
   if(selectedEdge && !selectedNode){
     const ce=state.edges.find(e=>e.id===selectedEdge),a=ce&&node(ce.a),b=ce&&node(ce.b);
     if(ce&&a&&b) html+=`<div class="insight"><b>${t("lbl_connection")}</b>${esc(a.title)} ↔ ${esc(b.title)}</div><div class="field"><label>${t("lbl_relationship")}</label><select id="edgeKindInput">${EDGE_KINDS.map(k=>`<option value="${esc(k)}" ${ce.kind===k?"selected":""}>${esc(edgeKindLabel(k))}</option>`).join("")}</select></div><button type="button" class="danger" id="deleteEdgeInput">${t("btn_del_conn")}</button>`;
   }else if(selectedNode){
     const links=state.edges.filter(e=>e.a===selectedNode.id||e.b===selectedNode.id).map(e=>({e,n:node(e.a===selectedNode.id?e.b:e.a)})).filter(x=>x.n);
     html+=`<div class="field"><label>${t("lbl_name")}</label><textarea id="titleInput" class="title-editor" rows="2">${esc(selectedNode.title)}</textarea></div>
     <div class="field"><label>${t("lbl_context")}</label><textarea id="bodyInput">${esc(selectedNode.body)}</textarea></div>
     <div class="row"><div class="field"><label>${t("lbl_type")}</label><select id="typeInput">${Object.keys(TYPES).map(k=>`<option value="${k}">${esc(typeLabel(k))}</option>`).join("")}</select></div>
     <div class="field"><label>${t("lbl_status")}</label><button type="button" id="doneInput" class="ins-tool" style="width:100%;text-align:left">${selectedNode.done?t("lbl_done"):t("lbl_open")}</button></div></div>
     <div class="field attachments"><label>${t("lbl_files_images")}</label><div class="attachment-drop" id="attachmentDrop"><b>${t("att_drop_b")}</b><span>${t("att_drop_s")}</span></div><div class="attachment-actions"><button type="button" id="pickImagesBtn">${t("btn_images")}</button><button type="button" id="pickFilesBtn">${t("btn_files")}</button><input id="imageFileInput" type="file" multiple accept="*/*" hidden><input id="anyFileInput" type="file" multiple hidden></div><div class="attachment-count">${(selectedNode.attachments||[]).filter(a=>a.kind==="image").length}/${MAX_IMAGES_PER_NODE} ${t("att_images")} · ${(selectedNode.attachments||[]).filter(a=>a.kind!=="image").length} ${t("att_files")}</div><div id="attachmentLimit" class="attachment-limit hidden"></div><div id="attachmentList" class="attachment-list"></div></div>
     <div class="field"><label>${t("lbl_connections")} (${links.length})</label>${links.length?links.map(x=>`<div class="conn"><span>↔ ${esc(x.n.title)} <small style="color:#666">· ${esc(edgeKindLabel(x.e.kind))}</small></span><button type="button" data-edge="${x.e.id}">×</button></div>`).join(""):`<div class="ins-empty">${t("conn_empty")}</div>`}</div>
     <button type="button" class="danger" id="deleteInput">${t("btn_del_node")}</button>`;
   }else{
     html+=`<div class="ins-empty"><b style="color:#ddd8e6;display:block;margin-bottom:5px">${t("empty_ins_b")}</b>${t("empty_ins_p")}</div>
     <div style="height:12px"></div>
     <div class="insight ai-card"><div class="ai-title"><span class="ai-spark">✦</span><b>${t("copilot")}</b></div><div class="ai-answer" id="aiAnswer">${buildInsight()}</div><div class="ai-input"><input id="aiInput" placeholder="${esc(t("ai_ph"))}"><button type="button" id="aiAsk">${t("btn_ask")}</button></div><div id="aiActions">${buildAiActions()}</div></div>
     <div style="height:8px"></div><div class="field"><label>${t("lbl_filter")}</label><select id="filterInput"><option value="map">${t("opt_everything")}</option>${Object.keys(TYPES).map(k=>`<option value="${k}">${esc(typeLabel(k))}</option>`).join("")}</select></div>`;
   }
   box.innerHTML=html;
   const searchEl=$("#search"); if(searchEl){searchEl.value=searchTerm;searchEl.oninput=e=>{searchTerm=e.target.value;render()}; }
   if($("#aiAsk")) $("#aiAsk").onclick=()=>askAi($("#aiInput").value);
   if($("#aiInput")) $("#aiInput").addEventListener("keydown",e=>{if(e.key==="Enter")askAi(e.target.value)});
   if(selectedNode){
     $("#typeInput").value=selectedNode.type;
     $("#titleInput").oninput=e=>{selectedNode.title=e.target.value;save();updateNode(selectedNode.id)};
     $("#bodyInput").oninput=e=>{selectedNode.body=e.target.value;save();updateNode(selectedNode.id)};
     $("#typeInput").onchange=e=>{beginUndo(true);selectedNode.type=e.target.value;save();render()};
     $("#doneInput").onclick=()=>{beginUndo(true);selectedNode.done=!selectedNode.done;save();render()};
     $("#deleteInput").onclick=()=>{removeNode(selectedNode.id);toast(t("toast_node_deleted"))};
     box.querySelectorAll("[data-edge]").forEach(b=>b.onclick=()=>{removeEdge(b.dataset.edge);render()});
     bindAttachmentUI(selectedNode);
   }else if(selectedEdge){
     if($("#edgeKindInput"))$("#edgeKindInput").onchange=e=>{const ce=state.edges.find(x=>x.id===selectedEdge);if(!ce)return;beginUndo(true);ce.kind=e.target.value;save();drawEdges();renderInspector();toast(t("toast_rel_updated"))};
     if($("#deleteEdgeInput")) $("#deleteEdgeInput").onclick=()=>{const id=selectedEdge;selectedEdge=null;removeEdge(id);toast(t("toast_conn_removed"))};
   }else{
     $("#filterInput").value=filter;$("#filterInput").onchange=e=>{filter=e.target.value;syncSideActiveState();render()}; bindAiActions();
   }
 }
 async function bindAttachmentUI(selectedNode){
  const drop=$("#attachmentDrop"),imageInput=$("#imageFileInput"),fileInput=$("#anyFileInput"),pickImages=$("#pickImagesBtn"),pickFiles=$("#pickFilesBtn"),list=$("#attachmentList"),limit=$("#attachmentLimit");if(!drop||!list)return;
  const renderList=async()=>{const attachments=Array.isArray(selectedNode.attachments)?selectedNode.attachments:[];list.innerHTML="";for(const attachment of attachments){const item=document.createElement("div");item.className="attachment-item";const preview=document.createElement("div");preview.className="attachment-preview";if(attachment.kind==="image"){try{const blob=await getAttachment(attachment.id);if(blob){const url=URL.createObjectURL(blob);const img=document.createElement("img");img.src=url;img.alt=attachment.name;preview.appendChild(img);img.onload=()=>URL.revokeObjectURL(url)}}catch{}}if(!preview.children.length)preview.textContent=attachment.kind==="image"?"IMG":fileIconByName(attachment.name);preview.title=t("att_open_title");preview.style.cursor="pointer";preview.onclick=()=>openAttachment(attachment);const info=document.createElement("div");info.className="attachment-info";info.innerHTML=`<div class="attachment-name" title="${esc(attachment.name)}">${esc(attachment.name)}</div><div class="attachment-meta">${esc(t(attachment.kind==="image"?"att_img":"att_file"))} · ${formatFileSize(attachment.size)}</div>`;const open=document.createElement("button");open.className="attachment-open";open.textContent=attachment.kind==="image"?"↗":"↓";open.title=t(attachment.kind==="image"?"att_open_img":"att_download");open.onclick=()=>openAttachment(attachment);const remove=document.createElement("button");remove.className="attachment-remove";remove.textContent="×";remove.title=t("att_remove");remove.onclick=()=>deleteNodeAttachment(selectedNode.id,attachment.id);item.append(preview,info,open,remove);list.appendChild(item)}const imageCount=attachments.filter(a=>a.kind==="image").length;if(limit){limit.textContent=imageCount>=MAX_IMAGES_PER_NODE?t("att_limit"):"";limit.classList.toggle("hidden",imageCount<MAX_IMAGES_PER_NODE)}};
  const handleFiles=files=>addFilesToNode(files);pickImages.onclick=()=>imageInput.click();pickFiles.onclick=()=>fileInput.click();imageInput.onchange=e=>{handleFiles(e.target.files);e.target.value=""};fileInput.onchange=e=>{handleFiles(e.target.files);e.target.value=""};["dragenter","dragover"].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();e.stopPropagation();drop.classList.add("dragover")}));["dragleave","drop"].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();e.stopPropagation();if(ev==="dragleave"&&!drop.contains(e.relatedTarget))drop.classList.remove("dragover");if(ev==="drop"){drop.classList.remove("dragover");handleFiles(e.dataTransfer.files)}}));await renderList();
 }
 function updateNode(id){
   const n=node(id),el=document.querySelector(`.node[data-id="${id}"]`);
   if(!n||!el)return;
   el.querySelector(".title").textContent=n.title||"";
   el.querySelector(".body").textContent=n.body||"";
   el.style.maxWidth=NODE_MAX_WIDTH+"px";el.style.maxHeight="none";
   if(Number.isFinite(n.width)){
     const width=Math.max(NODE_MIN_WIDTH,Math.min(NODE_MAX_WIDTH,n.width));
     const minHeight=getNodeMinHeight(n,width);
     const height=Math.max(NODE_MIN_HEIGHT,Number.isFinite(n.height)?n.height:minHeight,minHeight);
     n.width=Math.round(width);n.height=Math.round(height);
     el.style.width=n.width+"px";el.style.height=n.height+"px";
   }else{
     const auto=getNodeAutoSize(n);
     el.style.width=auto.w+"px";el.style.height=auto.h+"px";
   }
   drawEdges();
 }
