/* nodes — node sizing, attachment markup, resize */
 const NODE_MIN_WIDTH=145;
 const NODE_MAX_WIDTH=520;
 const NODE_MIN_HEIGHT=92;
 const sizeCache=new Map();
 let nodeEls=new Map();

 function renderNodeAttachmentsHtml(n){
   const attachments=Array.isArray(n.attachments)?n.attachments:[];
   if(!attachments.length)return "";
   const images=attachments.filter(a=>a.kind==="image");
   const files=attachments.filter(a=>a.kind!=="image");
   let html=`<div class="node-attachments">`;
   if(images.length){
     html+=`<div class="node-img-grid ${images.length===1?"single":""}">`;
     images.forEach(img=>{
       html+=`<button type="button" class="node-thumb" data-open-att="${esc(img.id)}" title="${esc(t("att_open_img"))}: ${esc(img.name)}"><span class="node-thumb-placeholder">🖼</span><span class="node-thumb-expand">⤢</span></button>`;
     });
     html+=`</div>`;
   }
   if(files.length){
     html+=`<div class="node-file-list">`;
     files.forEach(f=>{
       html+=`<button type="button" class="node-file-chip" data-open-att="${esc(f.id)}" title="${esc(t("att_download"))}: ${esc(f.name)}"><span class="node-file-ico">${fileIconByName(f.name)}</span><span class="node-file-name">${esc(f.name)}</span></button>`;
     });
     html+=`</div>`;
   }
   html+=`</div>`;
   return html;
 }

 function hydrateNodeAttachmentThumbs(el,n){
   const attachments=Array.isArray(n.attachments)?n.attachments:[];
   attachments.forEach(att=>{
     const btn=el.querySelector(`[data-open-att="${CSS.escape(att.id)}"]`);
     if(!btn)return;
     btn.addEventListener("pointerdown",e=>e.stopPropagation());
     btn.addEventListener("click",e=>{e.stopPropagation();openAttachment(att)});
     if(att.kind==="image"){
       getAttachmentThumbUrl(att.id).then(url=>{
         if(!url||!btn.isConnected)return;
         btn.innerHTML=`<img src="${url}" alt="${esc(att.name)}"><span class="node-thumb-expand">⤢</span>`;
       }).catch(()=>{});
     }
   });
 }

 function nodeSizeHash(n){
   const attSig=(n.attachments||[]).map(a=>`${a.id}:${a.kind}:${a.name}`).join(",");
   return `${n.type}|${n.title||""}|${n.body||""}|${attSig}|${Number.isFinite(n.width)?n.width:0}|${lang}`;
 }
 function nodeTextMinSize(n,width){
   const probe=document.createElement("div");
   probe.className=`node ${n.type}`;
   probe.style.position="fixed";probe.style.left="-100000px";probe.style.top="-100000px";
   probe.style.visibility="hidden";probe.style.pointerEvents="none";
   probe.style.height="auto";probe.style.maxHeight="none";
   probe.style.minWidth="0";probe.style.minHeight="0";
   probe.style.boxSizing="border-box";
   probe.innerHTML=`<div class="type">${typeLabel(n.type)}</div><div class="title"></div><div class="body"></div>${renderNodeAttachmentsHtml(n)}`;
   probe.querySelector(".title").textContent=n.title||"";
   probe.querySelector(".body").textContent=n.body||"";
   if(width==null){
     probe.style.width="max-content";
     probe.style.maxWidth="none";
     probe.style.whiteSpace="normal";
     document.body.appendChild(probe);
     const naturalWidth=Math.max(NODE_MIN_WIDTH,Math.min(NODE_MAX_WIDTH,Math.ceil(probe.scrollWidth)));
     probe.remove();
     return {width:naturalWidth,height:0};
   }
   probe.style.width=Math.max(NODE_MIN_WIDTH,Math.min(NODE_MAX_WIDTH,width))+"px";
   probe.style.maxWidth=NODE_MAX_WIDTH+"px";
   document.body.appendChild(probe);
   const height=Math.max(NODE_MIN_HEIGHT,Math.ceil(probe.scrollHeight||probe.offsetHeight));
   probe.remove();
   return {width:Math.max(NODE_MIN_WIDTH,Math.min(NODE_MAX_WIDTH,Math.ceil(width))),height};
 }
 function getNodeAutoSize(n){
   const h=nodeSizeHash(n),cached=sizeCache.get(n.id);
   if(cached&&cached.h===h)return cached.size;
   const natural=nodeTextMinSize(n,null);
   const exact=nodeTextMinSize(n,natural.width);
   const size={w:natural.width,h:Math.max(NODE_MIN_HEIGHT,exact.height)};
   sizeCache.set(n.id,{h,size});
   return size;
 }
 function getNodeMinHeight(n,width){return nodeTextMinSize(n,width).height}
 function nodeCenter(n){
   const el=nodeEls.get(n.id),auto=getNodeAutoSize(n);
   return {x:n.x+(el?.offsetWidth||auto.w)/2,y:n.y+(el?.offsetHeight||auto.h)/2};
 }
 function startNodeResize(e,id){
   if(e.button!==0)return;e.preventDefault();e.stopPropagation();
   const n=node(id),el=e.currentTarget.closest(".node");if(!n||!el)return;
   selected=id;selectedEdge=null;beginUndo(true);const start={x:e.clientX,y:e.clientY,w:el.offsetWidth,h:el.offsetHeight};
   el.classList.add("resizing");el.setPointerCapture?.(e.pointerId);
   const move=ev=>{
     const scale=state.camera.scale||1;
     const candidateW=Math.max(NODE_MIN_WIDTH,Math.min(NODE_MAX_WIDTH,start.w+(ev.clientX-start.x)/scale));
     const minH=getNodeMinHeight(n,candidateW);
     const candidateH=Math.max(NODE_MIN_HEIGHT,start.h+(ev.clientY-start.y)/scale,minH);
     n.width=Math.round(candidateW);n.height=Math.round(candidateH);
     el.style.width=n.width+"px";el.style.height=n.height+"px";el.style.maxWidth=NODE_MAX_WIDTH+"px";el.style.maxHeight="none";drawEdges();
   };
   const up=()=>{document.removeEventListener("pointermove",move);document.removeEventListener("pointerup",up);document.removeEventListener("pointercancel",up);el.classList.remove("resizing");save();render()};
   document.addEventListener("pointermove",move);document.addEventListener("pointerup",up);document.addEventListener("pointercancel",up);
 }
