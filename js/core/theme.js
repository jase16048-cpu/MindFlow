/* theme — light/dark theme */
 let theme=localStorage.getItem(THEME_STORAGE)||"dark";
 if(theme!=="light"&&theme!=="dark")theme="dark";
 function applyTheme(nextTheme){
   theme=nextTheme==="light"?"light":"dark";
   document.documentElement.dataset.theme=theme;
   localStorage.setItem(THEME_STORAGE,theme);
   $$("[data-theme-toggle]").forEach(btn=>{
     btn.textContent=theme==="dark"?"☀":"☾";
     btn.setAttribute("aria-pressed",theme==="light"?"true":"false");
   });
 }
 applyTheme(theme);
