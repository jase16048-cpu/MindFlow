/* render — node + edge rendering */
 function visibleNodes(){return state.nodes.filter(n=>{
   const typeOk=filter==="map"||n.type===filter;
   const q=searchTerm.trim().toLowerCase();
   const searchOk=!q||`${n.title} ${n.body} ${n.type} ${typeLabel(n.type)}`.toLowerCase().includes(q);
   return typeOk&&searchOk;
 })}
 function render(){
   if(selectedEdge && !state.edges.some(e=>e.id===selectedEdge)) selectedEdge=null;
   const projInp=$("#projectNameInput");
   if(projInp&&document.activeElement!==projInp)projInp.value=state.name;
   $("#emptyApp").style.display=state.nodes.length?"none":"block";applyCamera();
   const wrap=$("#nodes");wrap.innerHTML="";nodeEls=new Map();
   const visible=new Set(visibleNodes().map(n=>n.id));
   state.nodes.forEach(n=>{
     const el=document.createElement("div");el.className=`node ${n.type} ${selected===n.id?"selected":""} ${connectFrom===n.id?"connecting":""} ${visible.has(n.id)?"":"dim"}`;
     el.dataset.id=n.id;el.style.left=n.x+"px";el.style.top=n.y+"px";
     el.tabIndex=0;el.setAttribute("role","button");el.setAttribute("aria-label",`${typeLabel(n.type)}: ${n.title||"Untitled"}`);
     el.innerHTML=`<button type="button" class="port top" data-port="top" aria-label="connect"></button><button type="button" class="port right" data-port="right" aria-label="connect"></button><button type="button" class="port bottom" data-port="bottom" aria-label="connect"></button><button type="button" class="port left" data-port="left" aria-label="connect"></button><div class="type">${esc(typeLabel(n.type))}</div><div class="title"></div><div class="body"></div>${renderNodeAttachmentsHtml(n)}<button type="button" class="node-resize" aria-label="Resize node" title="${t("resize_title")}"></button>`;
     el.querySelector(".title").textContent=n.title;el.querySelector(".body").textContent=n.body;
     hydrateNodeAttachmentThumbs(el,n);
     const autoSize=getNodeAutoSize(n);
     el.style.maxWidth=NODE_MAX_WIDTH+"px";
     el.style.maxHeight="none";
     if(Number.isFinite(n.width)){
       const width=Math.max(NODE_MIN_WIDTH,Math.min(NODE_MAX_WIDTH,n.width));
       const minHeight=getNodeMinHeight(n,width);
       const height=Math.max(NODE_MIN_HEIGHT,Number.isFinite(n.height)?n.height:minHeight,minHeight);
       el.style.width=width+"px";el.style.height=height+"px";
       if(n.width!==width)n.width=Math.round(width);if(n.height!==height)n.height=Math.round(height);
     }else{el.style.width=autoSize.w+"px";el.style.height=autoSize.h+"px";}
     if(n.done){el.style.opacity=visible.has(n.id)?".62":".12";el.querySelector(".title").style.textDecoration="line-through"}
     el.addEventListener("pointerdown",onNodeDown);el.addEventListener("click",onNodeClick);el.addEventListener("dblclick",e=>{e.stopPropagation();selected=n.id;selectedEdge=null;openInspector()});
     el.addEventListener("focus",()=>{selected=n.id;selectedEdge=null;document.querySelectorAll(".node.selected").forEach(x=>{if(x!==el)x.classList.remove("selected")});el.classList.add("selected");drawEdges();renderInspector()});
     el.addEventListener("keydown",ev=>{
       if(ev.key==="Enter"){ev.preventDefault();selected=n.id;selectedEdge=null;openInspector();return}
       const step=ev.shiftKey?20:2;let moved=false;
       if(ev.key==="ArrowLeft"){n.x-=step;moved=true}else if(ev.key==="ArrowRight"){n.x+=step;moved=true}
       else if(ev.key==="ArrowUp"){n.y-=step;moved=true}else if(ev.key==="ArrowDown"){n.y+=step;moved=true}
       if(moved){ev.preventDefault();el.style.left=n.x+"px";el.style.top=n.y+"px";drawEdges();save()}
     });
     el.querySelector(".node-resize")?.addEventListener("pointerdown",e=>startNodeResize(e,n.id));
     el.querySelectorAll(".port").forEach(p=>p.addEventListener("pointerdown",e=>startEdgeDrag(e,n.id,p.dataset.port)));
     nodeEls.set(n.id,el);
     wrap.appendChild(el)
   });
   drawEdges();renderInspector()
 }
 function edgeColor(n){return TYPES[n?.type]?.color||"#7f60aa"}
 function edgePath(a,b){
   const A=nodeCenter(a),B=nodeCenter(b);
   const dx=B.x-A.x,dy=B.y-A.y;
   let x1=A.x,y1=A.y,x2=B.x,y2=B.y,c1x,c1y,c2x,c2y;
   if(Math.abs(dx)>=Math.abs(dy)){
     const dir=dx>=0?1:-1;
     x1+=dir*(nodeEls.get(a.id)?.offsetWidth||0)/2;
     x2-=dir*(nodeEls.get(b.id)?.offsetWidth||0)/2;
     const bend=Math.max(45,Math.min(150,Math.abs(x2-x1)*.45));
     c1x=x1+dir*bend;c1y=y1;c2x=x2-dir*bend;c2y=y2;
   }else{
     const dir=dy>=0?1:-1;
     y1+=dir*(nodeEls.get(a.id)?.offsetHeight||0)/2;
     y2-=dir*(nodeEls.get(b.id)?.offsetHeight||0)/2;
     const bend=Math.max(45,Math.min(150,Math.abs(y2-y1)*.45));
     c1x=x1;c1y=y1+dir*bend;c2x=x2;c2y=y2-dir*bend;
   }
   return `M ${x1} ${y1} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${x2} ${y2}`;
 }
 function drawEdges(){
   const svg=$("#edges"),layer=$("#edgeActionLayer");svg.innerHTML='<defs><filter id="edgeGlow" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="2.2" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>';layer.innerHTML="";
   state.edges.forEach(e=>{
     const a=node(e.a),b=node(e.b);if(!a||!b)return;
     const d=edgePath(a,b),isSel=e.id===selectedEdge,color=edgeColor(a);
     const line=document.createElementNS("http://www.w3.org/2000/svg","path");
     line.classList.add("edge");if(e.a===selected||e.b===selected||isSel)line.classList.add("sel");
     line.setAttribute("d",d);line.style.stroke=color;svg.appendChild(line);
     const hit=document.createElementNS("http://www.w3.org/2000/svg","path");
     hit.classList.add("edge-hit");hit.setAttribute("d",d);
     hit.addEventListener("click",ev=>{ev.stopPropagation();selectedEdge=e.id;selected=null;drawEdges();renderInspector()});
     hit.addEventListener("dblclick",ev=>{ev.stopPropagation();removeEdge(e.id);toast(t("toast_conn_removed"))});
     svg.appendChild(hit);
     if(isSel){
       const A=nodeCenter(a),B=nodeCenter(b);
       const action=document.createElement("button");action.className="edge-action";
       action.style.left=((A.x+B.x)/2)+"px";action.style.top=((A.y+B.y)/2)+"px";
       action.innerHTML=`<span class="edge-kind">${esc(edgeKindLabel(e.kind))}</span><span>${esc(t("btn_remove_edge"))}</span>`;
       action.onclick=ev=>{ev.stopPropagation();removeEdge(e.id);selectedEdge=null;toast(t("toast_conn_removed"))};
       layer.appendChild(action);
     }
   });
   if(edgeDrag){
     const a=node(edgeDrag.from),p=edgeDrag.to;
     if(a&&p){const A=nodeCenter(a),line=document.createElementNS("http://www.w3.org/2000/svg","path");line.classList.add("edge","sel");line.style.stroke=edgeColor(a);line.setAttribute("d",`M ${A.x} ${A.y} C ${A.x+40} ${A.y}, ${p.x-40} ${p.y}, ${p.x} ${p.y}`);svg.appendChild(line)}
   }
 }
