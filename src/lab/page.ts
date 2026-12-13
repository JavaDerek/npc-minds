/** The lab's single page: no build, no dependencies. Everything it shows is streamed from the server. */
export const LAB_PAGE = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>NPC lab</title>
<style>
:root{color-scheme:light dark;--bg:#fafafa;--fg:#1c1c1e;--mut:#6b6b70;--card:#fff;--line:#d8d8de;--acc:#2f5fd0;--bad:#c0392b;--warn:#b7791f;--good:#2f855a}
@media(prefers-color-scheme:dark){:root{--bg:#161618;--fg:#ececf0;--mut:#9a9aa3;--card:#212124;--line:#3a3a40;--acc:#7aa2ff;--bad:#ff7b6b;--warn:#e6b450;--good:#5fd49a}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font:15px/1.5 system-ui,sans-serif}
main{max-width:900px;margin:0 auto;padding:20px 16px 80px}
h1{font-size:20px;margin:0 0 2px}h2{font-size:13px;letter-spacing:.07em;text-transform:uppercase;color:var(--mut);margin:26px 0 8px}
.sub{color:var(--mut);margin:0 0 14px}
textarea{width:100%;background:var(--card);color:var(--fg);border:1px solid var(--line);border-radius:8px;padding:10px;font:inherit}
#problem{min-height:200px;resize:vertical}
button{background:var(--acc);color:#fff;border:0;border-radius:8px;padding:9px 16px;font:inherit;cursor:pointer}
button:disabled{opacity:.45;cursor:not-allowed}
.row{display:flex;gap:12px;align-items:center;margin:10px 0;flex-wrap:wrap}
label.pick{font-size:13px;color:var(--mut)}select{background:var(--card);color:var(--fg);border:1px solid var(--line);border-radius:6px;padding:4px 6px;font:inherit}
.card{background:var(--card);border:1px solid var(--line);border-radius:8px;padding:10px 14px;margin:10px 0}
.card.bad{border-left:4px solid var(--bad)}.card.warn{border-left:4px solid var(--warn)}.card.good{border-left:4px solid var(--good)}
.card.npc{border-left:4px solid var(--acc)}.card.ref{border-left:4px solid var(--mut)}
.t{font-weight:600}.tag{font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:var(--mut)}
code,pre.q{font:12px/1.4 ui-monospace,monospace}pre.q{background:var(--bg);border:1px solid var(--line);border-radius:6px;padding:6px 8px;margin:6px 0 0;white-space:pre-wrap;word-break:break-word}
pre{white-space:pre-wrap;word-break:break-word;margin:0;font:inherit}
.status{color:var(--mut)}details{margin:6px 0}summary{cursor:pointer;color:var(--mut)}
.banner{font-weight:600;padding:10px 14px;border-radius:8px;border:1px solid var(--line);margin:12px 0}
.banner.good{color:var(--good);border-color:var(--good)}.banner.bad{color:var(--bad);border-color:var(--bad)}
.note{font-size:13px;color:var(--mut)}
.card.human{border-left:4px solid var(--good);background:color-mix(in srgb,var(--good) 7%,var(--card))}
.say{font-style:italic}
#together{display:none}#together.on{display:block}
#turn{min-height:70px;resize:vertical}
button.alt{background:var(--card);color:var(--fg);border:1px solid var(--line)}
</style></head><body><main>
<h1>NPC lab</h1>
<p class="sub">Describe a situation. The guardrails tell you what is wrong with it until it passes; then the engine runs it and you watch the planning cycle until it concludes.</p>
<textarea id="problem" placeholder="You have a jar of peanut butter, a jar of jelly, two pieces of bread and a knife. Make a pb&j!"></textarea>
<div class="row">
  <button id="check">Check my setup</button>
  <label class="pick">author <select id="author"></select></label>
  <label class="pick">auditor <select id="auditor"></select></label>
  <label class="pick">referee <select id="referee"></select></label>
  <span id="npc" class="note"></span>
</div>
<div id="status" class="status"></div>
<h2>Guardrails</h2>
<div id="findings"><p class="note">Nothing checked yet.</p></div>
<div class="row"><button id="stepthrough" disabled>Step through</button><button id="next" disabled>Next</button><button id="stoprun" class="alt" disabled>Stop</button><button id="run" disabled>Run the engine</button><button id="join" class="alt" disabled>Join in</button><span class="note" id="runnote">Enabled only when the setup above has passed. Editing the text un-passes it.</span></div>
<div id="together">
<h2>Together</h2>
<p class="note">You and the NPC share one world and nothing resets. Say something to it, or do something in the world (the same referee rules your act). This is a look, not a measurement.</p>
<div class="card"><div class="tag">what you see</div><pre id="view" class="q">Waiting for the first round…</pre></div>
<textarea id="turn" placeholder="Say a line to the NPC, or describe what you do." maxlength="1000"></textarea>
<div class="row"><button id="say" disabled>Say</button><button id="do" disabled>Do</button><button id="end" class="alt" disabled>End</button><span id="turnnote" class="note"></span></div>
</div>
<h2>Planning cycle</h2>
<div id="cycle"><p class="note">Nothing run yet.</p></div>
</main>
<script>
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?"":s).replace(/[&<>]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;"}[c]));
let token=null,busy=false,config=null,session=null,awaiting=false;

function setBusy(b,msg){busy=b;$("check").disabled=b;$("run").disabled=b||!token;$("stepthrough").disabled=b||!token;$("join").disabled=b||!token;$("status").textContent=msg||"";}
function setAwaiting(a,note){awaiting=a;for(const k of ["say","do","end"])$(k).disabled=!a;$("turnnote").textContent=note||(a?"Your turn.":"");if(a)$("turn").focus();}

async function stream(url,body,onEvent){
  const r=await fetch(url,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body)});
  if(!r.ok){const d=await r.json().catch(()=>({}));throw new Error(d.error||("HTTP "+r.status));}
  const reader=r.body.getReader(),dec=new TextDecoder();let buf="";
  for(;;){
    const {done,value}=await reader.read();
    if(done)break;
    buf+=dec.decode(value,{stream:true});
    let i;
    while((i=buf.indexOf("\\n"))>=0){const line=buf.slice(0,i);buf=buf.slice(i+1);if(line.trim())onEvent(JSON.parse(line));}
  }
}

function finding(f){
  const cls=f.blocking?"bad":"warn";
  return '<div class="card '+cls+'"><div class="tag">'+(f.blocking?"must fix":"warning")+' · '+esc(f.source)+' · '+esc(f.id)+(f.lesson?' · lesson '+esc(f.lesson):'')+'</div>'+
    '<div class="t">'+esc(f.title)+'</div><div>'+esc(f.says)+'</div>'+
    (f.where?'<pre class="q">'+esc(f.where)+'</pre>':'')+(f.quote?'<div class="note">the world says:</div><pre class="q">'+esc(f.quote)+'</pre>':'')+'</div>';
}
function worldSummary(w){
  const items=w.items.map(i=>esc(i.name)+" ("+esc(i.at)+")").join(", ");
  return '<details><summary>the world the author wrote</summary><div class="note">scene: '+esc(w.scene.name)+' · items: '+items+'</div><pre class="q">'+esc(JSON.stringify(w,null,1))+'</pre></details>';
}
function showCheck(r){
  const blocking=r.findings.filter(f=>f.blocking);
  let h=r.ok?'<div class="banner good">Passed the guardrails'+(r.findings.length?' ('+r.findings.length+' warning'+(r.findings.length>1?'s':'')+')':'')+'. Run it when you are ready.</div>'
           :'<div class="banner bad">Not yet: '+blocking.length+' thing'+(blocking.length===1?'':'s')+' to fix'+(blocking.some(f=>f.source==="audit")?'. The world the author wrote broke these lines'+((r.rounds||[]).length?' even after '+r.rounds.length+' re-write'+(r.rounds.length>1?'s':''):'')+'; check again to have it written again, or change the text above if the problem itself is unclear.':'. Change the text above and check again.')+'</div>';
  h+=r.findings.map(finding).join("");
  if(r.world)h+=worldSummary(r.world);
  $("findings").innerHTML=h;
}

$("check").onclick=async()=>{
  const problem=$("problem").value;if(!problem.trim())return;
  token=null;$("cycle").innerHTML='<p class="note">Nothing run yet.</p>';
  $("findings").innerHTML="";setBusy(true,"starting (a cold Gemma load can take a minute or two)…");
  let result=null;
  try{
    await stream("/api/check",{problem,author:$("author").value,auditor:$("auditor").value},e=>{
      if(e.type==="stage")$("status").textContent=e.note+"…";
      else if(e.type==="audit-call")$("status").textContent="audit "+e.n+" of "+e.of+"…";
      else if(e.type==="result")result=e;
      else if(e.type==="error")throw new Error(e.error);
    });
    if(result){token=result.token;showCheck(result);}
  }catch(e){$("findings").innerHTML='<div class="card bad"><div class="t">The check could not run</div><pre>'+esc(e.message)+'</pre></div>';}
  setBusy(false,"");
};
$("problem").addEventListener("input",()=>{if(token){token=null;$("run").disabled=true;$("stepthrough").disabled=true;$("join").disabled=true;$("runnote").textContent="You edited the text: check it again.";}});
$("problem").addEventListener("keydown",e=>{if(e.key==="Enter"&&(e.ctrlKey||e.metaKey))$("check").click();});

let attemptEl=null;
function add(html){const d=document.createElement("div");d.innerHTML=html;$("cycle").appendChild(d.firstElementChild);window.scrollTo({top:document.body.scrollHeight});}
function onRecord(e){
  if(e.type==="run-start"){$("cycle").innerHTML="";add('<div class="card"><div class="tag">run</div>NPC '+esc(e.chairs.npc)+' · referee '+esc(e.chairs.referee)+' · up to '+e.maxAttempts+' attempts of '+e.maxStepsPerAttempt+' steps</div>');}
  else if(e.type==="attempt-start")add('<h2>Attempt '+e.attempt+'</h2>');
  else if(e.type==="together-start"){$("cycle").innerHTML="";add('<div class="card"><div class="tag">together</div>NPC '+esc(e.chairs&&e.chairs.npc)+' · referee '+esc(e.chairs&&e.chairs.referee)+(e.maxRounds?' · up to '+e.maxRounds+' rounds':'')+' · one shared world, nothing resets</div>');}
  else if(e.type==="human-wait"){$("view").textContent=e.view||"";}
  else if(e.type==="human-turn"){
    const head=e.kind==="say"?"you said":e.kind==="act"?"you did":"you ended it";
    const r=e.ruling||{};
    add('<div class="card human"><div class="tag">you · round '+esc(e.round)+(e.step!=null?' · step '+esc(e.step):'')+' · '+head+(e.ruling?' · ruling '+esc(r.ruling):'')+(e.outcome?' · outcome '+esc(e.outcome.kind):'')+(e.goal&&e.goal.holds?' · <b>goal holds</b>':'')+'</div>'+
      (e.text?'<div class="'+(e.kind==="say"?'say':'')+'">'+esc(e.text)+'</div>':'')+(e.observation?'<div class="note">'+esc(e.observation)+'</div>':'')+
      (e.ruling?'<details><summary>ruling</summary><pre class="q">'+esc(JSON.stringify({ruling:r,outcome:e.outcome},null,1))+'</pre></details>':'')+'</div>');
  }
  else if(e.type==="awaiting"){setAwaiting(true);}
  else if(e.type==="idle-end"){setAwaiting(false,"Ended: nobody took a turn for a while.");}
  else if(e.type==="together-end")add('<div class="card"><div class="tag">together ended</div>'+esc(e.outcome)+'</div>');
  else if(e.type==="npc-turn"){
    const p=e.parsed||{};
    const said=e.say||p.say;
    const body=p.kind==="say"?'':p.kind==="step"?(p.plan?'<div><b>Plan</b> '+esc(p.plan)+'</div>':'')+'<div><b>Step</b> '+esc(p.step)+'</div>'+(p.thenDone?'<div><b>Done</b> '+esc(p.thenDone)+'</div>':'')
      :'<div><b>'+esc((p.kind||"?").toUpperCase())+'</b> '+esc(p.text)+'</div>';
    add('<div class="card npc"><div class="tag">NPC'+(e.step!=null?' · step '+esc(e.step):'')+(e.round!=null?' · round '+esc(e.round):'')+'</div>'+(said?'<div class="say"><b>Says</b> '+esc(said)+'</div>':'')+body+(e.error?'<div class="note">'+esc(e.error)+'</div>':'')+'<details><summary>raw reply</summary><pre class="q">'+esc(e.reply)+'</pre></details></div>');
  }
  else if(e.type==="step"){
    const r=e.ruling||{};
    add('<div class="card ref"><div class="tag">referee ruling · '+esc(r.ruling)+(r.target&&r.target!=="none"?' · '+esc(r.target):'')+' · outcome '+esc(e.outcome&&e.outcome.kind)+(e.goal&&e.goal.holds?' · <b>goal holds</b>':'')+'</div>'+
      '<div class="note">'+esc([r.target&&r.target!=="none"?"target "+r.target:"",r.instrument&&r.instrument!=="none"?"tool "+r.instrument:"",r.destination&&r.destination!=="none"?"to "+r.destination:"",(r.values||[]).length?"changes "+r.values.join(", "):"",r.direction&&r.direction!=="none"?r.direction:"",r.tier&&r.tier!=="none"?r.tier:"",r.why&&r.why!=="none"?"because "+r.why:""].filter(Boolean).join(" · "))+'</div><div>'+esc(e.observation)+'</div><details><summary>ruling and state</summary><pre class="q">'+esc(JSON.stringify({ruling:r,outcome:e.outcome,resolution:e.resolution},null,1))+'</pre></details></div>');
  }
  else if(e.type==="review")add('<div class="card ref"><div class="tag">closing review · '+esc(e.trigger)+'</div><div>'+esc((e.settled||[]).map(s=>s.value+': '+(s.met?'met':'not met')).join("; ")||"no judged values")+'</div></div>');
  else if(e.type==="attempt-check")add('<div class="card ref"><div class="tag">whole-attempt check</div><div>'+(e.works?'the arrangement works':'vetoed: it does not work')+'</div></div>');
  else if(e.type==="attempt-end")add('<div class="card"><div class="tag">attempt ended</div>'+esc(e.reason)+(e.goalHolds?' · goal holds':'')+'</div>');
  else if(e.type==="transport-retry")add('<div class="card warn"><div class="tag">retry</div>'+esc(e.chair)+': '+esc(e.error)+'</div>');
  else if(e.type==="infra-error")add('<div class="card bad"><div class="tag">infrastructure error</div>'+esc(e.chair)+': '+esc(e.error)+'</div>');
  else if(e.type==="done"&&session){
    const r=e.result,good=r.outcome==="solved";
    add('<div class="banner '+(good?'good':'bad')+'">'+({solved:"Solved together",gave_up:"The NPC gave up",ended:"You ended it","out-of-rounds":"Out of rounds","infra-error":"Stopped by an infrastructure error"}[r.outcome]||esc(r.outcome))+' · '+esc(r.rounds)+' round(s), '+esc(r.steps)+' step(s)</div>');
  }
  else if(e.type==="done"){
    const r=e.result,good=r.outcome==="solved";
    add('<div class="banner '+(good?'good':'bad')+'">'+({solved:"Solved at attempt "+r.solvedAtAttempt,gave_up:"The NPC gave up",exhausted:"Out of attempts","infra-error":"Stopped by an infrastructure error"}[r.outcome]||esc(r.outcome))+' · '+r.attemptsUsed+' attempt(s), '+r.steps+' step(s)</div>');
  }
  else if(e.type==="error")add('<div class="card bad"><div class="t">The run stopped</div><pre>'+esc(e.error)+'</pre></div>');
}
let runId=null;
function setNext(on,note){$("next").disabled=!on;$("stoprun").disabled=!on;if(note!==undefined)$("status").textContent=note;}
async function tellRun(stop){if(!runId)return;const id=runId;runId=null;setNext(false,stop?"stopping…":"the NPC is thinking, then the referee…");
  await fetch("/api/run/next",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(stop?{session:id,stop:true}:{session:id})});}
$("next").onclick=()=>tellRun(false);
$("stoprun").onclick=()=>tellRun(true);
$("stepthrough").onclick=async()=>{
  if(!token)return;setBusy(true,"starting (a cold Gemma load can take a minute or two)…");$("cycle").innerHTML="";
  try{await stream("/api/run",{token,referee:$("referee").value,stepping:true},e=>{if(e.type==="awaiting-next"){runId=e.session;setNext(true,"Press Next for the NPC's next move.");}else if(e.type==="idle-end")add('<div class="card warn"><div class="tag">stopped</div>Nobody pressed Next for a while.</div>');else onRecord(e);});}
  catch(e){add('<div class="card bad"><div class="t">The run could not start</div><pre>'+esc(e.message)+'</pre></div>');}
  runId=null;setNext(false);setBusy(false,"");
};
$("run").onclick=async()=>{
  if(!token)return;setBusy(true,"running (the NPC is thinking)…");$("cycle").innerHTML="";
  try{await stream("/api/run",{token,referee:$("referee").value},onRecord);}
  catch(e){add('<div class="card bad"><div class="t">The run could not start</div><pre>'+esc(e.message)+'</pre></div>');}
  setBusy(false,"");
};

async function sendTurn(kind){
  if(!session||!awaiting)return;
  const text=$("turn").value.trim();
  if(kind!=="end"&&!text){$("turnnote").textContent="Type something first.";return;}
  setAwaiting(false,"sent…");
  let r;
  try{r=await fetch("/api/together/turn",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(kind==="end"?{session,kind}:{session,kind,text})});}
  catch(e){setAwaiting(true,"Could not send ("+e.message+"); try again.");return;}
  if(r.ok){$("turn").value="";$("turnnote").textContent=kind==="end"?"ending…":"the NPC is thinking…";}
  else{const d=await r.json().catch(()=>({}));setAwaiting(r.status===400,d.error||("HTTP "+r.status));}
}
$("say").onclick=()=>sendTurn("say");
$("do").onclick=()=>sendTurn("act");
$("end").onclick=()=>sendTurn("end");
$("turn").addEventListener("keydown",e=>{if(e.key==="Enter"&&(e.ctrlKey||e.metaKey))sendTurn("say");});
$("join").onclick=async()=>{
  if(!token)return;setBusy(true,"together: one shared world with the NPC…");$("cycle").innerHTML="";
  $("together").classList.add("on");$("view").textContent="Waiting for the first round…";setAwaiting(false);
  try{await stream("/api/together",{token,referee:$("referee").value},e=>{if(e.type==="session")session=e.id;else onRecord(e);});}
  catch(e){add('<div class="card bad"><div class="t">Together could not start</div><pre>'+esc(e.message)+'</pre></div>');}
  session=null;setAwaiting(false,"Session over.");setBusy(false,"");
};

fetch("/api/config").then(r=>r.json()).then(c=>{
  config=c;
  for(const k of ["author","auditor","referee"]){
    $(k).innerHTML=c.chairs[k].map(x=>'<option value="'+esc(x.key)+'"'+(x.key===c.defaults[k]?' selected':'')+'>'+esc(x.label)+(x.local?' (local)':'')+'</option>').join("");
  }
  $("npc").textContent="NPC: "+c.npc.id+", thinking off";
});
</script></body></html>`;
