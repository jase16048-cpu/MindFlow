/* landing — draggable hero nodes on the landing page */
 function positionHeroNodes(){
   const visual=$("#heroVisual"),tethers=$("#heroTethers");if(!visual||!tethers)return;
   const r=visual.getBoundingClientRect(),cx=r.width/2,cy=r.height/2;
   tethers.setAttribute("viewBox",`0 0 ${r.width} ${r.height}`);
   visual.querySelectorAll(".hero-node").forEach(nodeEl=>{
     const cls=[...nodeEl.classList].find(c=>/^hn\d$/.test(c));if(!cls)return;
     const line=tethers.querySelector(`[data-for="${cls}"]`);if(!line)return;
     const nr=nodeEl.getBoundingClientRect();
     line.setAttribute("x1",cx);line.setAttribute("y1",cy);
     line.setAttribute("x2",nr.left-r.left+nr.width/2);line.setAttribute("y2",nr.top-r.top+nr.height/2);
   });
 }

function bindHero(){
 $("#heroVisual")?.querySelectorAll(".hero-node").forEach(nodeEl=>{
   let drag=null;
   nodeEl.addEventListener("pointerdown",e=>{
     e.preventDefault();nodeEl.setPointerCapture?.(e.pointerId);nodeEl.classList.add("dragging");
     const dx=parseFloat(nodeEl.dataset.dx||0),dy=parseFloat(nodeEl.dataset.dy||0);
     drag={sx:e.clientX-dx,sy:e.clientY-dy};
   });
   nodeEl.addEventListener("pointermove",e=>{
     if(!drag)return;
     const dx=e.clientX-drag.sx,dy=e.clientY-drag.sy;
     nodeEl.dataset.dx=dx;nodeEl.dataset.dy=dy;
     nodeEl.style.transform=`translate3d(${dx}px,${dy}px,0)`;
     positionHeroNodes();
   });
   const stop=()=>{if(!drag)return;drag=null;nodeEl.classList.remove("dragging");positionHeroNodes()};
   nodeEl.addEventListener("pointerup",stop);nodeEl.addEventListener("pointercancel",stop);
 });
 window.addEventListener("resize",positionHeroNodes);
}
