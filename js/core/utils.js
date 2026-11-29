/* utils — ids, escaping, cloning, file helpers, toast, route storage */
 function uid(){return "n"+Date.now().toString(36)+Math.random().toString(36).slice(2,7)}
 function folderUid(){return "f"+Date.now().toString(36)+Math.random().toString(36).slice(2,7)}
 function edgeUid(){return "e"+Date.now().toString(36)+Math.random().toString(36).slice(2,7)}
 const deepClone=o=>typeof structuredClone==="function"?structuredClone(o):JSON.parse(JSON.stringify(o));
 const cloneProject=deepClone;
 function saveRoute(route){localStorage.setItem(ROUTE_STORAGE,route)}
 function getRoute(){return localStorage.getItem(ROUTE_STORAGE)||"landing"}
 function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
 function formatFileSize(size){if(!size)return "0 B";const units=["B","KB","MB","GB"];let i=0,n=size;while(n>=1024&&i<units.length-1){n/=1024;i++}return `${n>=10||i===0?Math.round(n):n.toFixed(1)} ${units[i]}`}
 function attachmentIsImage(file){if((file.type||"").toLowerCase().startsWith("image/"))return true;return /\.(apng|avif|bmp|gif|ico|jpe?g|jfif|png|svg|tif?f|webp|heic|heif)$/i.test(file.name||"")}
 function fileIconByName(name){
  const ext=(String(name||"").split(".").pop()||"").toLowerCase();
  if(["pdf"].includes(ext))return "📕";
  if(["doc","docx","txt","rtf","md"].includes(ext))return "📝";
  if(["xls","xlsx","csv"].includes(ext))return "📊";
  if(["ppt","pptx"].includes(ext))return "📽️";
  if(["zip","rar","7z","tar","gz","spindle"].includes(ext))return "🗜️";
  if(["mp3","wav","ogg","flac","m4a"].includes(ext))return "🎵";
  if(["mp4","mov","avi","mkv","webm"].includes(ext))return "🎬";
  if(["js","ts","py","html","css","json"].includes(ext))return "💻";
  return "📄";
 }
 function toast(msg,type="info"){let el=document.createElement("div");el.className=`spindle-toast ${type}`;el.textContent=msg;document.body.appendChild(el);requestAnimationFrame(()=>el.classList.add("show"));setTimeout(()=>{el.classList.remove("show");setTimeout(()=>el.remove(),220)},2200)}
