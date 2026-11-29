/* camera — pan / zoom / centering */
 function screenPoint(e){const r=$("#canvas").getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}}
 function worldPoint(e){const p=screenPoint(e);return{x:(p.x-state.camera.x)/state.camera.scale,y:(p.y-state.camera.y)/state.camera.scale}}
 function setCamera(x,y,s=state.camera.scale){state.camera={x,y,scale:Math.max(.35,Math.min(2.2,s))};applyCamera()}
 function applyCamera(){const w=$("#world");w.style.transform=`translate(${state.camera.x}px,${state.camera.y}px) scale(${state.camera.scale})`;$("#zoomLabel").textContent=Math.round(state.camera.scale*100)+"%"}
 function centerMap(){
   if(!state.nodes.length){setCamera(0,0,1);return}
   const xs=state.nodes.map(n=>n.x+72),ys=state.nodes.map(n=>n.y+34),minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
   const cw=$("#canvas").clientWidth,ch=$("#canvas").clientHeight, bw=Math.max(240,maxX-minX),bh=Math.max(180,maxY-minY);
   const s=Math.max(.55,Math.min(1.25,Math.min((cw-100)/bw,(ch-100)/bh)));
   setCamera(cw/2-(minX+maxX)/2*s,ch/2-(minY+maxY)/2*s,s);save()
 }
 function centerIfEmpty(){if(state.nodes.length===0)setCamera(0,0,1);applyCamera()}
