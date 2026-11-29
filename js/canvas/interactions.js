/* interactions — pointer / wheel / keyboard handling on the canvas */
 function onNodeDown(e){
   if(e.target.closest(".port")||e.target.closest(".node-resize")||e.target.closest("[data-open-att]"))return;
   if(spaceDown)return;
   e.stopPropagation();const el=e.currentTarget,n=node(el.dataset.id);if(!n)return;
   el.focus({preventScroll:true});
   selected=n.id;selectedEdge=null;didDrag=false;
   const w=worldPoint(e);dragging={id:n.id,ox:w.x-n.x,oy:w.y-n.y,sx:e.clientX,sy:e.clientY,el,moved:false};
   el.setPointerCapture?.(e.pointerId);
 }
 function handleNodeTap(id){
   const now=Date.now();
   if(connectFrom&&connectFrom!==id){if(addEdge(connectFrom,id))toast(t("toast_conn_created"));connectFrom=null;lastNodeClick={id:null,t:0};return}
   if(lastNodeClick.id===id&&now-lastNodeClick.t<350){lastNodeClick={id:null,t:0};selected=id;selectedEdge=null;openInspector();return}
   lastNodeClick={id,t:now};selected=id;selectedEdge=null;
 }
 function startEdgeDrag(e,fromId){
   e.stopPropagation();e.preventDefault();selected=fromId;selectedEdge=null;connectFrom=null;
   edgeDrag={from:fromId,to:worldPoint(e)};
   const move=ev=>{edgeDrag.to=worldPoint(ev);drawEdges()};
   const up=ev=>{
     document.removeEventListener("pointermove",move);document.removeEventListener("pointerup",up);
     const hit=document.elementsFromPoint(ev.clientX,ev.clientY).find(el=>el.classList?.contains("node"));
     const target=hit?.dataset.id;
     if(target&&target!==fromId&&addEdge(fromId,target))toast(t("toast_conn_created"));
     else toast(t("toast_drop_node"));
     edgeDrag=null;render();
   };
   document.addEventListener("pointermove",move);document.addEventListener("pointerup",up);
 }
 function getPinchStats(){
   const pts=[...activePointers.values()];if(pts.length<2)return null;
   const [p1,p2]=pts,cx=(p1.x+p2.x)/2,cy=(p1.y+p2.y)/2,dist=Math.max(1,Math.hypot(p2.x-p1.x,p2.y-p1.y));
   return {cx,cy,dist};
 }
 function endCanvasPointer(e){
   activePointers.delete(e.pointerId);
   if(pinch&&activePointers.size<2){pinch=null;save()}
   if(panning){if(panning.moved)save();panning=null;$("#canvas").classList.remove("panning")}
 }

function bindInteractions(){
 document.addEventListener("pointermove",e=>{
   if(!dragging)return;const n=node(dragging.id);if(!n)return;
   if(Math.hypot(e.clientX-dragging.sx,e.clientY-dragging.sy)>4){didDrag=true;if(!dragging.moved){dragging.moved=true;beginUndo(true)}}
   const w=worldPoint(e);n.x=Math.round(w.x-dragging.ox);n.y=Math.round(w.y-dragging.oy);
   dragging.el.style.left=n.x+"px";dragging.el.style.top=n.y+"px";drawEdges();
 });
 document.addEventListener("pointerup",()=>{
   if(!dragging)return;
   const id=dragging.id,wasDrag=didDrag;
   if(wasDrag)save();
   dragging=null;didDrag=false;
   if(!wasDrag)handleNodeTap(id);
   render();
 });
 $("#canvas").addEventListener("pointerdown",e=>{
   activePointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
   if(activePointers.size===2){
     dragging=null;panning=null;edgeDrag=null;
     const stats=getPinchStats();if(stats)pinch={...stats,camera:{...state.camera}};
     $("#canvas").classList.remove("panning");return;
   }
   if(e.target.closest(".edge-action, button, .zoom-ui, .canvas-ai"))return; // let overlay buttons receive their own clicks
   if(!spaceDown&&e.target.closest(".node"))return;
   if(!spaceDown&&e.button!==0&&e.button!==1&&e.pointerType==="mouse")return;
   selected=null;selectedEdge=null;connectFrom=null;
   panning={sx:e.clientX-state.camera.x,sy:e.clientY-state.camera.y,ox:e.clientX,oy:e.clientY,moved:false,pointerId:e.pointerId};
   $("#canvas").setPointerCapture?.(e.pointerId);
   $("#canvas").classList.add("panning");render();
 });
 $("#canvas").addEventListener("pointermove",e=>{
   if(activePointers.has(e.pointerId))activePointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
   if(activePointers.size>=2&&pinch){
     const stats=getPinchStats();if(!stats)return;
     const rect=$("#canvas").getBoundingClientRect();
     const sx=stats.cx-rect.left,sy=stats.cy-rect.top;
     const ns=Math.max(.35,Math.min(2.2,pinch.camera.scale*(stats.dist/pinch.dist)));
     const wx=(pinch.cx-rect.left-pinch.camera.x)/pinch.camera.scale;
     const wy=(pinch.cy-rect.top-pinch.camera.y)/pinch.camera.scale;
     setCamera(sx-wx*ns,sy-wy*ns,ns);return;
   }
   if(!panning)return;
   if(Math.hypot(e.clientX-panning.ox,e.clientY-panning.oy)>3)panning.moved=true;
   setCamera(e.clientX-panning.sx,e.clientY-panning.sy);
 });
 $("#canvas").addEventListener("pointerup",endCanvasPointer);
 $("#canvas").addEventListener("pointercancel",endCanvasPointer);
 $("#canvas").addEventListener("wheel",e=>{
   e.preventDefault();
   if(e.ctrlKey||e.metaKey){
     const p=screenPoint(e),os=state.camera.scale,ns=Math.max(.35,Math.min(2.2,os*(e.deltaY>0?.92:1.08)));
     const wx=(p.x-state.camera.x)/os,wy=(p.y-state.camera.y)/os;setCamera(p.x-wx*ns,p.y-wy*ns,ns);
   }else{
     setCamera(state.camera.x-e.deltaX,state.camera.y-e.deltaY,state.camera.scale);
   }
   save();
 },{passive:false});
 document.addEventListener("keydown",e=>{
   const tag=document.activeElement?.tagName||"";
   if(e.key==="Escape"){
     if(!$("#createProjectOverlay").classList.contains("hidden")){e.preventDefault();closeCreateProjectModal();return}
     if(!$("#deleteProjectOverlay").classList.contains("hidden")){e.preventDefault();closeDeleteProjectModal();return}
     if(!$("#deleteFolderOverlay").classList.contains("hidden")){e.preventDefault();closeDeleteFolderModal();return}
     if(!$("#imageViewer").classList.contains("hidden")){e.preventDefault();closeImageViewer();return}
     if(editOpen){e.preventDefault();closeInspector();return}
   }
   if(e.code==="Space"&&!["INPUT","TEXTAREA","SELECT"].includes(tag)){
     spaceDown=true;$("#canvas").classList.add("space-pan");if(document.activeElement===document.body)e.preventDefault();
   }
   if((e.ctrlKey||e.metaKey)&&!e.altKey&&!["INPUT","TEXTAREA","SELECT"].includes(tag)){
     const k=e.key.toLowerCase();
     if(k==="z"&&!e.shiftKey){e.preventDefault();undo();return}
     if((k==="z"&&e.shiftKey)||k==="y"){e.preventDefault();redo();return}
   }
   if(["INPUT","TEXTAREA","SELECT"].includes(tag))return;
   if((e.key==="Delete"||e.key==="Backspace")&&selected){e.preventDefault();removeNode(selected);toast(t("toast_node_deleted"))}
   else if((e.key==="Delete"||e.key==="Backspace")&&selectedEdge){e.preventDefault();const id=selectedEdge;selectedEdge=null;removeEdge(id);toast(t("toast_conn_removed"))}
 });
 document.addEventListener("keyup",e=>{if(e.code==="Space"){spaceDown=false;$("#canvas").classList.remove("space-pan")}});
 window.addEventListener("blur",()=>{spaceDown=false;$("#canvas").classList.remove("space-pan");activePointers.clear();pinch=null;panning=null});
 window.addEventListener("beforeunload",()=>{try{localStorage.setItem("mindflow-active-project",activeProjectId)}catch{}});
}
