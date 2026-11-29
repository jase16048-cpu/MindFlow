/* controls — static button / input wiring */
function bindControls(){
 // CONTROLS
 $("#sideCollapseBtn").onclick=()=>{
   sideCompact=!sideCompact;
   applySideCompact();
 };

 $("#signInHeroBtn").onclick=()=>{if(session)showApp("profile");else openAuth()};
 $("#workspaceBtn").onclick=()=>{if(session)showApp("profile");else openAuth()};
 $("#navSignIn").onclick=e=>{e.preventDefault();if(session)showApp("profile");else openAuth()};
 $("#mobileNavSignIn").onclick=()=>{if(session)showApp("profile");else openAuth()};
 $("#authClose").onclick=closeAuth;
 $("#authOverlay").onclick=e=>{if(e.target.id==="authOverlay")closeAuth()};
 $("#googleSignInBtn").onclick=()=>{
   if(location.protocol==="file:")toast(t("toast_demo_session"));
   setSession({sub:"local-demo",name:"SPINDLE Thinker",email:"local@spindle.app"});
 };
 $("#signOutBtn").onclick=signOut;
 $("#signoutCancel").onclick=()=>$("#signoutOverlay").classList.add("hidden");
 $("#signoutDiscard").onclick=()=>doSignOut(true);
 $("#signoutSave").onclick=async()=>{await commitAllTabs();doSignOut(false)};
 $("#signoutOverlay").onclick=e=>{if(e.target.id==="signoutOverlay")$("#signoutOverlay").classList.add("hidden")};
 $("#closeProjectCancel").onclick=closeProjectModal;
 $("#closeProjectDiscard").onclick=async()=>{const id=pendingCloseTabId;closeProjectModal();if(id)await finishCloseTab(id,true)};
 $("#closeProjectSave").onclick=async()=>{const id=pendingCloseTabId;closeProjectModal();if(id)await finishCloseTab(id,false)};
 $("#closeProjectOverlay").onclick=e=>{if(e.target.id==="closeProjectOverlay")closeProjectModal()};
 $("#createProjectCancel").onclick=closeCreateProjectModal;
 $("#createProjectConfirm").onclick=createProjectFromModal;
 $("#createProjectOverlay").onclick=e=>{if(e.target.id==="createProjectOverlay")closeCreateProjectModal()};
 $("#createProjectInput").onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();createProjectFromModal()}if(e.key==="Escape"){e.preventDefault();closeCreateProjectModal()}};
 $("#deleteProjectCancel").onclick=closeDeleteProjectModal;
 $("#deleteProjectConfirm").onclick=confirmDeleteProject;
 $("#deleteProjectOverlay").onclick=e=>{if(e.target.id==="deleteProjectOverlay")closeDeleteProjectModal()};
 $("#deleteProjectOverlay").onkeydown=e=>{if(e.key==="Escape"){e.preventDefault();closeDeleteProjectModal()}};
 $("#deleteFolderCancel").onclick=closeDeleteFolderModal;
 $("#deleteFolderConfirm").onclick=confirmDeleteFolder;
 $("#deleteFolderOverlay").onclick=e=>{if(e.target.id==="deleteFolderOverlay")closeDeleteFolderModal()};
 $("#deleteFolderOverlay").onkeydown=e=>{if(e.key==="Escape"){e.preventDefault();closeDeleteFolderModal()}};
 $("#importFileInput").onchange=e=>{const file=e.target.files?.[0];if(file)importProjectFile(file)};
 $("#tourClose").onclick=closeTour;$("#tourSkip").onclick=closeTour;$("#tourNext").onclick=nextTour;$("#tourOverlay").onclick=e=>{if(e.target.id==="tourOverlay")closeTour()};

 $("#homeBtn").onclick=showLanding;
 $("#profileTabBtn").onclick=()=>showProfileView();
 $("#backProjectsBtn").onclick=()=>showProfileView();
 $("#returnCanvasBtn").onclick=()=>{
   const targetId=activeTabId||activeProjectId||projects[0]?.id;
   if(targetId)activateTab(targetId);
 };
 $("#createFolderBtn").onclick=createFolder;
 $("#projectNameInput").oninput=e=>renameProject(e.target.value);
 $("#projectNameInput").onblur=e=>commitProjectNameInput(e.target.value);
 $("#projectNameInput").onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();e.target.blur()}};
 $("#newBtn").onclick=()=>addNode();
 $("#addNodeBtn").onclick=()=>addNode();
 $("#canvasAiBtn").onclick=()=>connectAllIsolated();
 $("#connectHintBtn").onclick=()=>{
   if(selected)connectFrom=selected;
   else if(state.nodes[0])connectFrom=state.nodes[0].id;
   render();toast(t("hint_connect"))
 };
 $("#centerBtn").onclick=()=>{centerMap();toast(t("toast_centered"))};
 $("#centerSideBtn").onclick=()=>centerMap();
 $("#saveSideBtn").onclick=async()=>{await commitTab(activeTab(),true)};
 $("#inspectorToggle").onclick=toggleInspector;
 $("#closeInspector").onclick=closeInspector;$("#backdrop").onclick=closeInspector;
 $("#zoomIn").onclick=()=>{setCamera(state.camera.x,state.camera.y,state.camera.scale+.14);save()};
 $("#zoomOut").onclick=()=>{setCamera(state.camera.x,state.camera.y,state.camera.scale-.14);save()};

 $$(".side-type-btn[data-view]").forEach(b=>b.onclick=()=>{
   if(appMode!=="canvas")return;
   filter=b.dataset.view;
   syncSideActiveState();
   render();
 });
 $("#imageViewerClose").onclick=closeImageViewer;$("#imageViewer").onclick=e=>{if(e.target.id==="imageViewer")closeImageViewer()};
 $$("[data-theme-toggle]").forEach(btn=>btn.onclick=()=>applyTheme(theme==="dark"?"light":"dark"));
 $$(".lang-switch button").forEach(b=>b.onclick=()=>setLang(b.dataset.lang));
}
