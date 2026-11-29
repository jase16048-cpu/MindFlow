/* ai — local "Copilot" hints and Connect-Isolated algorithm */
 function buildAiActions(){
   if(!state.nodes.length)return "";
   const isolated=state.nodes.filter(n=>!state.edges.some(e=>e.a===n.id||e.b===n.id));
   const task=state.nodes.find(n=>n.type==="task"&&!n.done);
   const project=state.nodes.find(n=>n.type==="project");
   let actions="";
   if(isolated.length>=1) actions+=`<button type="button" class="ai-action" data-ai="connect-isolated">${t("ai_connect_isolated")}</button>`;
   if(task&&project) actions+=`<button type="button" class="ai-action" data-ai="link-task-project">${t("ai_link_task")}</button>`;
   return actions;
 }
 function askAi(question){
   const q=(question||"").trim().toLowerCase();
   const answer=$("#aiAnswer"),actions=$("#aiActions");
   if(!answer)return;
   let text="";
   if(!q){text=buildInsight()}
   else if(/связ|connect|isolat|link/.test(q)){
     const iso=state.nodes.filter(n=>!state.edges.some(e=>e.a===n.id||e.b===n.id));
     text=iso.length?t("ai_ans_connect").replace("{n}",iso.length):t("ai_ans_connect_all");
   }else if(/задач|task|todo|шаг|step/.test(q)){
     const tasks=state.nodes.filter(n=>n.type==="task");
     const open=tasks.filter(t=>!t.done);
     text=tasks.length?t("ai_ans_task").replace("{n}",tasks.length).replace("{o}",open.length):t("ai_ans_task_none");
   }else if(/иде|idea|глав|focus|фокус/.test(q)){
     const ideas=state.nodes.filter(n=>n.type==="idea");
     text=t("ai_ans_idea").replace("{n}",ideas.length);
   }else{
     text=`${t("ai_ans_generic").replace("{n}",state.nodes.length).replace("{e}",state.edges.length)} ${buildInsight()}`;
   }
   answer.textContent=text;
   if(actions){actions.innerHTML=buildAiActions();bindAiActions()}
 }
 function buildInsight(){
   if(!state.nodes.length) return t("insight_empty");
   const isolated=state.nodes.filter(n=>!state.edges.some(e=>e.a===n.id||e.b===n.id));
   const tasks=state.nodes.filter(n=>n.type==="task"&&!n.done);
   const projects=state.nodes.filter(n=>n.type==="project");
   if(!state.edges.length) return t("insight_nolinks");
   if(isolated.length) return t("insight_isolated").replace("{n}",isolated.length).replace("{p}",plural(isolated.length,t("pl_isolated")));
   if(tasks.length) return t("insight_tasks").replace("{n}",tasks.length);
   if(projects.length) return t("insight_projects");
   return t("insight_default");
 }
 function bindAiActions(){
   document.querySelectorAll("[data-ai]").forEach(btn=>btn.onclick=()=>{
     const act=btn.dataset.ai;
     if(act==="connect-isolated"){
       connectAllIsolated();
       return;
     }
     if(act==="link-task-project"){
       const task=state.nodes.find(n=>n.type==="task"&&!n.done);
       const project=state.nodes.find(n=>n.type==="project");
       if(task&&project&&addEdge(task.id,project.id,"requires")){toast(`${task.title} → ${project.title}`);renderInspector()}
     }
   })
 }
 function scoreCandidatePair(a,b){
   const stop=new Set(["the","and","for","with","from","into","that","this","have","will","your","what","when","where","which","как","что","это","для","или","без","при","над","под","про","его","она","они","оно","все","всё","так","уже","еще","ещё","если","чтобы","когда","где","кем","чем","мой","моя","мои","свой","свои","новая","новый","новое","мысль","идея","заметка","задача","проект","человек","добавь","контекст","new","thought","idea","note","task","project","person","add","context"]);
   const tokens=n=>`${n.title||""} ${n.body||""}`.toLowerCase().replace(/[^a-zа-яё0-9\s-]/gi," ").split(/\s+/).filter(w=>w.length>2&&!stop.has(w));
   const ta=new Set(tokens(a)),tb=new Set(tokens(b));
   let shared=0;ta.forEach(w=>{if(tb.has(w))shared++});
   const union=new Set([...ta,...tb]).size;
   const textSim=union?shared/union:0;
   const pair=[a.type,b.type].sort().join(":");
   const typeBoost={"idea:project":.34,"project:task":.34,"idea:note":.28,"idea:task":.26,"person:project":.26,"person:task":.24,"note:project":.24,"note:task":.22,"idea:person":.20,"idea:idea":.18,"note:note":.16,"task:task":.14,"project:project":.14}[pair]||.12;
   const ca=nodeCenter(a),cb=nodeCenter(b),dist=Math.hypot(ca.x-cb.x,ca.y-cb.y);
   const prox=1/(1+dist/420);
   const kind=a.type==="task"&&b.type==="project"?"requires":a.type==="project"&&b.type==="task"?"requires":(a.type==="idea"&&b.type==="note")||(a.type==="note"&&b.type==="idea")?"inspired by":"related";
   return {score:textSim*.55+typeBoost+prox*.25,kind};
 }
 function connectAllIsolated(){
   const n=state.nodes.length;
   if(n<2){toast(t("conn_min_nodes"));return}
   const ids=state.nodes.map(x=>x.id),idx=new Map(ids.map((id,i)=>[id,i]));
   const parent=ids.map((_,i)=>i);
   const find=i=>parent[i]===i?i:(parent[i]=find(parent[i]));
   const unite=(i,j)=>{i=find(i);j=find(j);if(i===j)return false;parent[i]=j;return true};
   const hasEdge=new Set();
   state.edges.forEach(e=>{
     if(!idx.has(e.a)||!idx.has(e.b)||e.a===e.b)return;
     hasEdge.add([e.a,e.b].sort().join("|"));
     unite(idx.get(e.a),idx.get(e.b));
   });
   const candidatePairs=[];
   for(let i=0;i<n;i++){
     for(let j=i+1;j<n;j++){
       const a=state.nodes[i],b=state.nodes[j],key=[a.id,b.id].sort().join("|");
       if(hasEdge.has(key))continue;
       const cand=scoreCandidatePair(a,b);
       candidatePairs.push({i,j,a,b,score:cand.score,kind:cand.kind});
     }
   }
   candidatePairs.sort((x,y)=>y.score-x.score);
   let added=0;
   for(const cand of candidatePairs){
     if(!unite(cand.i,cand.j))continue;
     if(addEdge(cand.a.id,cand.b.id,cand.kind))added++;
   }
   const components=new Set(ids.map((_,i)=>find(i))).size;
   const answer=$("#aiAnswer"),actions=$("#aiActions");
   const msg=components===1
     ?t("conn_done").replace("{n}",added)
     :t("conn_partial").replace("{n}",added).replace("{c}",components);
   if(answer)answer.textContent=msg;
   if(actions){actions.innerHTML=buildAiActions();bindAiActions()}
   toast(msg);
 }
