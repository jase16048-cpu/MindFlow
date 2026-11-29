/* i18n — language state, t(), plural(), setLang() */
 let lang=localStorage.getItem(LANG_KEY)||"ru";
 if(!I18N[lang])lang="ru";
 function t(key,vars){let s=(I18N[lang]&&I18N[lang][key])||I18N.en[key]||key;if(vars)for(const k in vars)s=s.split("{"+k+"}").join(vars[k]);return s}
 function typeLabel(typeKey){
   const item=TYPES[typeKey];
   if(!item)return typeKey;
   return lang==="ru"?item.label:item.enLabel;
 }
 function edgeKindLabel(kind){
   const slug=String(kind||"related").toLowerCase().trim().replace(/\s+/g,"_");
   const key="edge_"+slug;
   return (I18N[lang]&&I18N[lang][key])||kind;
 }
 function plural(n,forms){const f=String(forms).split("|");if(lang==="ru"){const a=Math.abs(n)%100,b=a%10;if(a>10&&a<20)return f[2];if(b>1&&b<5)return f[1];if(b===1)return f[0];return f[2]}return n===1?f[0]:(f[1]||f[0])}
 function syncLangButtons(){$$(".lang-switch button").forEach(b=>b.classList.toggle("active",b.dataset.lang===lang))}
 function applyStaticI18n(){
   $$("[data-i18n]").forEach(el=>{el.textContent=t(el.dataset.i18n)});
   $$("[data-i18n-html]").forEach(el=>{el.innerHTML=t(el.dataset.i18nHtml)});
   $$("[data-i18n-ph]").forEach(el=>{el.placeholder=t(el.dataset.i18nPh)});
   $$("[data-i18n-title]").forEach(el=>{el.title=t(el.dataset.i18nTitle)});
   updateUserUI();
 }
 function setLang(l){
   lang=I18N[l]?l:"ru";
   localStorage.setItem(LANG_KEY,lang);
   document.documentElement.lang=lang;
   document.title=t("doc_title");
   applyStaticI18n();syncLangButtons();
   renderWorkspaceTabs();
   if(appMode==="profile")renderProfileView();
   render();
   if(!$("#tourOverlay").classList.contains("hidden"))renderTour();
 }
