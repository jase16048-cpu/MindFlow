/* main — boot sequence. Runs after every other script has loaded. */
async function boot(){
 projects=await initProjectStorage();
 activeProjectId=localStorage.getItem("mindflow-active-project")||projects[0].id;
 state=projects.find(p=>p.id===activeProjectId)||projects[0];
 activeProjectId=state.id;

 applySideCompact();
 bindInteractions();
 bindControls();
 bindHero();
 setLang(lang);
 garbageCollectAttachments();

 // RESTORE PREVIOUS ROUTE ON RELOAD
 const savedRoute=getRoute();
 if(session&&(savedRoute==="profile"||savedRoute==="canvas")){
   showApp(savedRoute);
 }else{
   updateLandingAuthState();
   requestAnimationFrame(positionHeroNodes);
 }
}
boot();
