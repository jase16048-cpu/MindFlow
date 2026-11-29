/* auth — sign in/out, landing<->app switching, Google sign-in */
 function showApp(targetRoute){
   if(!session){openAuth();return}
   $("#landing").classList.add("hidden");
   $("#app").classList.remove("hidden");
   updateUserUI();
   const route=targetRoute||getRoute();
   if(route==="canvas"&&activeProjectId){
     const exists=projects.some(p=>p.id===activeProjectId);
     if(exists){activateTab(activeProjectId);setTimeout(maybeShowTour,50);return}
   }
   showProfileView();
   setTimeout(maybeShowTour,50);
 }
 function showLanding(){
   closeInspector();
   saveRoute("landing");
   $("#app").classList.add("hidden");
   $("#landing").classList.remove("hidden");
   updateLandingAuthState();
   requestAnimationFrame(positionHeroNodes);
 }
 function openAuth(){
   $("#authOverlay").classList.remove("hidden");
   gsiStarted=false;
   initGoogle();
 }
 function closeAuth(){$("#authOverlay").classList.add("hidden")}
 function setSession(user){
   session={...user,loggedAt:Date.now()};
   localStorage.setItem(SESSION_STORAGE,JSON.stringify(session));
   closeAuth();
   updateLandingAuthState();
   toast(t("welcome"));
   saveRoute("profile");
   showApp("profile");
 }
 function updateLandingAuthState(){
   const signedIn=!!session;
   $("#signInHeroBtn")?.classList.toggle("hidden",signedIn);
   $("#workspaceBtn")?.classList.toggle("hidden",!signedIn);
 }
 function signOut(){
   const dirty=tabs.some(t=>t.dirty);
   if(!dirty){doSignOut(false);return}
   $("#signoutOverlay").classList.remove("hidden");
 }
 function doSignOut(discard){
   if(discard)tabs.forEach(t=>{t.dirty=false});
   $("#signoutOverlay").classList.add("hidden");
   localStorage.removeItem(SESSION_STORAGE);session=null;tabs=[];activeTabId=null;undoStack=[];redoStack=[];
   closeInspector();
   saveRoute("landing");
   $("#app").classList.add("hidden");
   $("#landing").classList.remove("hidden");
   updateLandingAuthState();
   toast(t("toast_session_end"));
 }

 function updateUserUI(){
   const name=session?.name||"Local Thinker";
   const email=session?.email||"local@spindle.app";
   const initial=(name.trim()[0]||"S").toUpperCase();
   const avatarBox=$("#sideProfileAvatar");
   if(session?.picture){
     if(avatarBox)avatarBox.innerHTML=`<img src="${esc(session.picture)}" alt="">`;
   }else{
     if(avatarBox)avatarBox.textContent=initial;
   }
   if($("#sideProfileLabel")) $("#sideProfileLabel").textContent=session?.name?session.name.split(" ")[0]:t("nav_profile");
   if($("#profileDisplayEmail")) $("#profileDisplayEmail").textContent=email;
   const projInp=$("#projectNameInput");
   if(projInp&&document.activeElement!==projInp) projInp.value=state.name;
   updateActiveProjectPill();
   updateLandingAuthState();
 }
 function handleGoogleCredential(response){try{const payload=JSON.parse(atob(response.credential.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));setSession({sub:payload.sub,name:payload.name,email:payload.email,picture:payload.picture})}catch{toast(t("err_google"))}}
 function initGoogle(){
   if(gsiStarted)return;
   if(!window.google?.accounts?.id)return;
   if(GOOGLE_CLIENT_ID.startsWith("YOUR_"))return;
   const container=$("#googleSignInBtn");
   if(!container)return;
   const btnWidth=Math.max(240,Math.min(360,window.innerWidth-84));
   try{
     google.accounts.id.initialize({client_id:GOOGLE_CLIENT_ID,callback:handleGoogleCredential,auto_select:false});
     container.innerHTML="";
     google.accounts.id.renderButton(container,{theme:"outline",size:"large",width:btnWidth,text:"continue_with"});
     gsiStarted=true;
   }catch(err){console.warn(err)}
 }
