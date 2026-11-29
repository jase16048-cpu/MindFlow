/* undo — undo / redo snapshots */
 function snapshot(){return deepClone({nodes:state.nodes,edges:state.edges,camera:state.camera,name:state.name})}
 function beginUndo(force=false){
   const now=Date.now();
   if(!force&&now-lastBeginUndo<900)return;
   lastBeginUndo=now;
   undoStack.push(snapshot());
   if(undoStack.length>60)undoStack.shift();
   redoStack.length=0;
 }
 function applySnapshot(s){
   const tab=activeTab();if(!tab)return;
   tab.state.nodes=s.nodes;tab.state.edges=s.edges;tab.state.camera=s.camera;tab.state.name=s.name;
   state=tab.state;selected=null;selectedEdge=null;connectFrom=null;edgeDrag=null;
   $("#projectNameInput").value=state.name;
   tab.dirty=true;tab.state.updatedAt=Date.now();
   renderWorkspaceTabs();$("#saveStatus").textContent=t("status_unsaved");scheduleAutosave(tab);
   render();
 }
 function undo(){const tab=activeTab();if(!tab||!undoStack.length){toast(t("toast_nothing_undo"));return}redoStack.push(snapshot());applySnapshot(undoStack.pop());toast(t("toast_undone"))}
 function redo(){const tab=activeTab();if(!tab||!redoStack.length){toast(t("toast_nothing_redo"));return}undoStack.push(snapshot());applySnapshot(redoStack.pop());toast(t("toast_redone"))}
