/* graph — node + edge CRUD */
 function node(id){return state.nodes.find(n=>n.id===id)}
 function addNode(x,y,type="idea"){
   if(appMode!=="canvas")return;
   const w=$("#canvas").clientWidth,h=$("#canvas").clientHeight;
   const cx=(w/2-state.camera.x)/state.camera.scale,cy=(h/2-state.camera.y)/state.camera.scale;
   const off=(state.nodes.length%8)*28; // cascade so new nodes never hide each other
   const n={id:uid(),x:x??cx-80+off,y:y??cy-45+off,type,title:type==="task"?t("new_task"):type==="project"?t("new_project"):t("new_thought"),body:t("add_context"),done:false};
   state.nodes.push(n);selected=n.id;save();render();openInspector();
 }
 async function removeNode(id){beginUndo(true);state.nodes=state.nodes.filter(n=>n.id!==id);state.edges=state.edges.filter(e=>e.a!==id&&e.b!==id);sizeCache.delete(id);if(selected===id)selected=null;save();renderInspector();render();await garbageCollectAttachments()}
 function addEdge(a,b,kind="related"){
   if(!a||!b||a===b||state.edges.some(e=>(e.a===a&&e.b===b)||(e.a===b&&e.b===a)))return false;
   beginUndo(true);
   state.edges.push({id:edgeUid(),a,b,kind});save();render();return true
 }
 function removeEdge(id){beginUndo(true);state.edges=state.edges.filter(e=>e.id!==id);save();renderInspector();render()}
