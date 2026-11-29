/* state — shared mutable application state */
let projects=[], activeProjectId=null, state=null; // filled in by boot() in main.js
 let folders=initFolders();
 let activeFolderId=localStorage.getItem("spindle-active-folder")||folders[0].id;
 if(!folders.some(f=>f.id===activeFolderId))activeFolderId=folders[0].id;
 let tabs=[];
 let activeTabId=null;
 let selected=null, selectedEdge=null, editOpen=false, connectFrom=null, dragging=null, panning=null, searchTerm="", filter="map", edgeDrag=null;
 let lastNodeClick={id:null,t:0};
let didDrag=false, appMode="canvas", projectSearch="", editingFolderId=null, tourStep=0, pendingCloseTabId=null, pendingDeleteProjectId=null, pendingDeleteFolderId=null;
 let spaceDown=false, pinch=null, gsiStarted=false;
 const activePointers=new Map();
 let undoStack=[], redoStack=[], lastBeginUndo=0;
 function currentSession(){try{return JSON.parse(localStorage.getItem(SESSION_STORAGE)||"null")}catch{return null}}
 let session=currentSession();
 let sideCompact=localStorage.getItem(SIDE_COMPACT_STORAGE);
 if(sideCompact===null)sideCompact=window.innerWidth<=600;
 else sideCompact=sideCompact==="1";
