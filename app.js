const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
let stream,recorder,chunks=[],videoBlob=null,started=0,timerInt,selectedId=null,draftSource='typed by you',lowLines=0;const editedFields=new Set();
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cases=()=>{try{const a=JSON.parse(localStorage.getItem('fixtogether-cases')||'[]');return Array.isArray(a)?a.filter(c=>c&&c.id&&c.issue).map(c=>({status:'Open',timeline:[],replies:[],...c,timeline:Array.isArray(c.timeline)?c.timeline:[],replies:Array.isArray(c.replies)?c.replies:[]})):[]}catch{return[]}};
const saveCases=c=>localStorage.setItem('fixtogether-cases',JSON.stringify(c));
fetch('api/health').then(r=>r.json()).then(h=>$('#apiStatus').textContent=h.apiConfigured?'Sign-Speak API connected on server.':'Demo mode: Sign-Speak API key not configured yet (access opens Dec 16). Real integration is wired server-side.').catch(()=>$('#apiStatus').textContent='Static demo hosting: labelled demo works here. Live IRIS 5 needs the server deployment with the entrant key (API opens Dec 16).');
$$('nav button').forEach(b=>b.onclick=()=>{$$('.view').forEach(v=>v.hidden=true);$('#view-'+b.dataset.view).hidden=false;if(b.dataset.view==='cases')renderCases()});
$('#largeText').onclick=e=>{document.body.classList.toggle('large');e.target.setAttribute('aria-pressed',document.body.classList.contains('large'))};
$('#contrast').onclick=e=>{document.body.classList.toggle('contrast');e.target.setAttribute('aria-pressed',document.body.classList.contains('contrast'))};
function ready(){$('#recognize').disabled=!(videoBlob&&$('#consent').checked)}
$('#consent').onchange=ready;
$('#camBtn').onclick=async()=>{try{stream=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:1280},height:{ideal:720}},audio:false});$('#preview').srcObject=stream;$('#recBtn').disabled=false;$('#camMsg').textContent='Camera on. Keep head, torso and hands in the guide.'}catch(e){$('#camMsg').textContent='Camera unavailable: '+e.message+'. Upload a video instead.'}};
$('#recBtn').onclick=()=>{if(!window.MediaRecorder){$('#camMsg').textContent='Recording is not supported in this browser. Upload a video instead.';return}
 if(recorder&&recorder.state==='recording'){recorder.stop();return}
 chunks=[];recorder=new MediaRecorder(stream);recorder.ondataavailable=e=>e.data.size&&chunks.push(e.data);
 recorder.onstop=()=>{stream&&stream.getTracks().forEach(t=>t.stop());videoBlob=new Blob(chunks,{type:recorder.mimeType||'video/webm'});$('#preview').srcObject=null;$('#preview').src=URL.createObjectURL(videoBlob);$('#preview').controls=true;$('#recBtn').textContent='● Record again';clearInterval(timerInt);ready()};
 recorder.start();started=Date.now();$('#recBtn').textContent='■ Stop';
 timerInt=setInterval(()=>{const s=Math.floor((Date.now()-started)/1000);$('#timer').textContent=s+'s / 120s';if(s>=120)recorder.stop()},250);
};
$('#file').onchange=e=>{videoBlob=e.target.files[0]||null;if(videoBlob&&!/^video\//.test(videoBlob.type)){alert('Please choose a video file.');videoBlob=null;e.target.value=''}if(videoBlob&&videoBlob.size>25*1024*1024){alert('Video too large (max 25 MB). Record a shorter clip.');videoBlob=null;e.target.value=''}if(videoBlob){$('#preview').srcObject=null;$('#preview').src=URL.createObjectURL(videoBlob);$('#preview').controls=true}ready()};
const b64=blob=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(',')[1]);r.onerror=no;r.readAsDataURL(blob)});
function showRegions(regions,source='IRIS 5 recognition'){
 $('#regions').innerHTML=regions.map(r=>{const conf=r.confidence==null?null:(r.confidence<=0?Math.exp(r.confidence):Math.min(1,r.confidence));const low=conf!=null&&conf<.6;
 return `<div class="region ${low?'low':''}"><b>${esc(r.text)}</b><br><small>${r.start!=null&&r.end!=null?Number(r.start).toFixed(1)+'–'+Number(r.end).toFixed(1)+'s · ':''}${source} · ${conf==null?'confidence not provided':'confidence '+Math.round(conf*100)+'%'}${low?' · please check this line':''}</small></div>`}).join('');
 lowLines=regions.filter(r=>r.confidence!=null&&(r.confidence<=0?Math.exp(r.confidence):r.confidence)<.6).length;draftSource=source;$('#transcript').value=regions.map(r=>r.text).join(' ');
}
$('#recognize').onclick=async()=>{
 $('#regions').innerHTML='<p>Recognizing… short clips work best. This can take a minute.</p>';
 try{
  const r=await fetch('api/recognize',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({payload:await b64(videoBlob),model:$('#model').value})});
  const j=await r.json();if(!r.ok)throw new Error(j.error||r.status);
  const pred=Array.isArray(j.prediction)?j.prediction.flat():[];
  const regions=pred.length?pred.map(p=>({text:p.prediction||p.text||'',start:p.timestamp_start_sec,end:p.timestamp_end_sec,confidence:p.confidence}))
    :[{text:j.text||j.transcript||JSON.stringify(j)}];
  showRegions(regions.filter(r=>r.text),'IRIS 5 recognition');structure();
 }catch(e){$('#regions').innerHTML='<p role="alert">Recognition failed: '+esc(e.message)+'</p>'}
};
$('#demoBtn').onclick=()=>{showRegions([
 {text:'The kitchen ceiling is leaking.',start:0,end:3.2,confidence:Math.log(.91)},
 {text:'It started on Tuesday and it is getting worse.',start:3.2,end:7.1,confidence:Math.log(.84)},
 {text:'Please book a repair visit this week. Text me when you arrive.',start:7.1,end:11.4,confidence:Math.log(.52)}],'Demo fixture — not recognition');
 $('#regions').insertAdjacentHTML('afterbegin','<p><b>Demo transcript — not recognition.</b></p>');structure()};
const fieldNames=['issue','location','since','urgency','access','action','notes'];
function renderEvidence(){const f=$('#caseForm');$('#evidence').innerHTML='<b>Where each field came from</b><ul>'+fieldNames.map(n=>{const v=f.elements[n].value.trim();const origin=!v?'not stated — will say so, never invented':editedFields.has(n)?'edited by you':draftSource;return `<li><b>${n}:</b> ${esc(v||'—')} <span class="badge">${esc(origin)}</span></li>`}).join('')+'</ul>'+(lowLines?`<p><b>${lowLines} low-confidence line(s)</b> need your check before confirming.</p>`:'')}
fieldNames.forEach(n=>{$('#caseForm').elements[n].addEventListener('input',()=>{editedFields.add(n);$('#confirm').checked=false;renderEvidence()})});
$('#transcript').addEventListener('input',()=>{$('#confirm').checked=false});
function structure(){
 const t=$('#transcript').value.toLowerCase(),f=$('#caseForm');
 const set=(n,v)=>{if(v&&!editedFields.has(n))f.elements[n].value=v};
 set('issue',/leak/.test(t)?'Ceiling leak':/heat|boiler|radiator/.test(t)?'Heating problem':/lock|door/.test(t)?'Door / lock problem':/water|tap|pipe/.test(t)?'Water / plumbing problem':'Repair needed');
 set('location',/kitchen/.test(t)?'Kitchen':/bathroom/.test(t)?'Bathroom':/bedroom/.test(t)?'Bedroom':'');
 set('since',/tuesday/.test(t)?'Since Tuesday, getting worse':'');
 set('urgency',/emergency|flood|fire|gas smell|smoke/.test(t)?'Emergency — call local emergency services first':/worse|urgent|soon/.test(t)?'Urgent':'Routine');
 set('access',/text me/.test(t)?'Text me on arrival':'');
 set('action',/appointment|visit|book/.test(t)?'Book a repair visit':'Arrange repair');renderEvidence();
}
$('#structure').onclick=structure;
$('#caseForm').onsubmit=e=>{e.preventDefault();const f=new FormData(e.target);
 const c={id:'FT-'+Date.now().toString(36).toUpperCase(),created:new Date().toISOString(),status:'Open',
  issue:f.get('issue'),location:f.get('location'),since:f.get('since'),urgency:f.get('urgency'),access:f.get('access'),action:f.get('action'),notes:f.get('notes'),
  transcript:$('#transcript').value,source:draftSource,lowConfidenceLines:lowLines,provenance:Object.fromEntries(fieldNames.map(n=>[n,!f.get(n)?'not stated':editedFields.has(n)?'edited by you':draftSource])),responseTargetHours:/Emergency/.test(f.get('urgency'))?4:f.get('urgency')==='Urgent'?24:f.get('urgency')==='Soon'?72:168,timeline:[{at:new Date().toISOString(),text:'Case confirmed by tenant'}],replies:[]};
 const all=cases();all.unshift(c);try{saveCases(all)}catch{$('#saveMsg').textContent='Could not save: browser storage is full. Export or delete an old case first.';return}selectedId=c.id;$('#saveMsg').textContent='Saved '+c.id+'. Open My cases to track replies.';e.target.reset();$('#confirm').checked=false;editedFields.clear();lowLines=0;draftSource='typed by you';renderEvidence()};
function renderCases(){
 const q=$('#search').value.toLowerCase(),st=$('#filter').value;
 const list=cases().filter(c=>(!st||c.status===st)&&(!q||(c.issue+' '+c.location).toLowerCase().includes(q)));
 $('#caseList').innerHTML=list.length?list.map(c=>`<button class="caseItem" data-id="${esc(c.id)}"><b>${esc(c.issue)}</b> · ${esc(c.location)} · ${esc(c.status)}<br><small>${c.id} · ${new Date(c.created).toLocaleString()}${c.status==='Open'&&Date.now()-new Date(c.created)>(c.responseTargetHours||168)*36e5?' · <span class="badge overdue">reply overdue</span>':''}</small></button>`).join(''):'<p>No cases yet. Save a confirmed case first.</p>';
 $$('.caseItem').forEach(b=>b.onclick=()=>showCase(b.dataset.id));
 if(selectedId&&cases().some(c=>c.id===selectedId))showCase(selectedId);
}
$('#search').oninput=renderCases;$('#filter').onchange=renderCases;
function landlordMessage(c,opts={}){const u=(v)=>v||'not stated — please ask me';return `Hello, I am reporting a repair.\nIssue: ${c.issue}\nLocation: ${u(c.location)}\nSince: ${u(c.since)}\nUrgency: ${c.urgency}${opts.access===false?'':'\nAccess: '+u(c.access)}\nRequested action: ${u(c.action)}${c.notes&&opts.notes!==false?'\nNotes: '+c.notes:''}${opts.transcript&&c.transcript?'\nWhat I signed (transcript): '+c.transcript:''}\nCase reference: ${c.id}. Please reply in writing so I can review it in signed form.`}
function followUpMessage(c){const hrs=Math.max(0,Math.round((Date.now()-new Date(c.created))/36e5));return `Hello, following up on repair case ${c.id} (${c.issue}${c.location?', '+c.location:''}), reported ${hrs} hours ago with urgency ${c.urgency}. I have not received a written reply yet. Please reply in writing with the next step and a visit time so I can review it in signed form.`}
function showCase(id){selectedId=id;const c=cases().find(x=>x.id===id);if(!c)return;const d=$('#caseDetail');d.hidden=false;
 d.innerHTML=`<h3>${esc(c.issue)} — ${esc(c.location)}</h3><p><b>${c.id}</b> · ${esc(c.status)} · ${esc(c.urgency)}</p>
 <p><span class="badge">Source: ${esc(c.source||'typed by you')}</span> ${c.lowConfidenceLines?`<span class="badge overdue">${c.lowConfidenceLines} low-confidence line(s) checked by tenant</span>`:''} <span class="badge">Reply target: ${c.responseTargetHours||168}h</span></p><p>Since: ${esc(c.since||'Unknown — not stated')}<br>Access: ${esc(c.access||'Unknown — ask tenant')}<br>Ask: ${esc(c.action||'Unknown')}<br>${esc(c.notes)}</p><p><b>Next step:</b> ${c.status==='Open'?'Landlord to reply':c.status==='Replied'?'Tenant to confirm visit or ask clarification':c.status==='Visit confirmed'?'Repair visit, then mark done':'None — case done'}</p>
 <h4>Sharing packet — you choose what leaves this device</h4><p class="note">Grounded only in the confirmed case above. Copying or exporting does <b>not</b> send anything; you send it through your usual channel.</p><div class="packet"><label class="check"><input type="checkbox" id="pktAccess" checked> Include access window</label><label class="check"><input type="checkbox" id="pktNotes" checked> Include notes</label><label class="check"><input type="checkbox" id="pktTranscript"> Include signed transcript</label></div><textarea id="landlordMsg" rows="6" readonly aria-label="Message preview">${esc(landlordMessage(c))}</textarea><div class="row"><button id="copyMsg">Copy message</button><button id="followUp">Draft follow-up (no reply yet)</button><button id="askClarify">Ask for clarification</button></div>
 <h4>Timeline</h4><ul class="timeline">${c.timeline.map(t=>`<li>${new Date(t.at).toLocaleString()} — ${esc(t.text)}</li>`).join('')}</ul>
 <h4>Landlord reply (English)</h4><textarea id="replyText" rows="3" placeholder="We can visit Thursday at 10am. Please confirm."></textarea>
 <div class="row"><select id="avatar" aria-label="Avatar"><option value="v2_subj1">Avatar 1</option><option value="v2_subj2">Avatar 2</option><option value="v2_subj3">Avatar 3</option></select>
 <button id="signReply">Show reply signed</button><button id="confirmVisit">Confirm visit</button><button id="doneCase">Mark done</button>
 <button id="exportCase">Export JSON</button><button id="printCase">Print record</button><button id="deleteCase">Delete case</button></div>
 <div id="replyOut" aria-live="polite">${c.replies.map(r=>`<div class="region"><b>Signed reply</b><br>${esc(r.text)}</div>`).join('')}</div>`;
 const update=fn=>{const all=cases(),x=all.find(y=>y.id===id);fn(x);saveCases(all);renderCases()};
 $('#copyMsg').onclick=async()=>{try{await navigator.clipboard.writeText($('#landlordMsg').value);$('#copyMsg').textContent='Copied'}catch{$('#landlordMsg').select();document.execCommand('copy')}};
 const refreshPacket=()=>{$('#landlordMsg').value=landlordMessage(c,{access:$('#pktAccess').checked,notes:$('#pktNotes').checked,transcript:$('#pktTranscript').checked})};
 ['pktAccess','pktNotes','pktTranscript'].forEach(i=>$('#'+i).onchange=refreshPacket);
 $('#followUp').onclick=()=>{$('#landlordMsg').value=followUpMessage(c);$('#landlordMsg').focus()};
 $('#askClarify').onclick=()=>update(x=>{x.status='Replied';x.timeline.push({at:new Date().toISOString(),text:'Tenant asked the landlord for clarification'})});
 $('#confirmVisit').onclick=()=>update(x=>{x.status='Visit confirmed';x.timeline.push({at:new Date().toISOString(),text:'Tenant confirmed the visit'})});
 $('#doneCase').onclick=()=>update(x=>{x.status='Done';x.timeline.push({at:new Date().toISOString(),text:'Marked done'})});
 $('#deleteCase').onclick=()=>{if(!confirm('Delete this case record? This cannot be undone.'))return;saveCases(cases().filter(x=>x.id!==id));selectedId=null;d.hidden=true;renderCases()};
 $('#printCase').onclick=()=>window.print();
 $('#exportCase').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(c,null,2)],{type:'application/json'}));a.download=id+'.json';a.click()};
 $('#signReply').onclick=async()=>{
  const text=$('#replyText').value.trim();if(!text)return alert('Write the landlord reply first.');
  $('#replyOut').innerHTML='<p>Rendering signed reply…</p>';
  try{
   const r=await fetch('api/produce',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({english:text,model:$('#avatar').value})});
   if(!r.ok){const j=await r.json().catch(()=>({}));throw new Error(j.error||r.status)}
   const url=URL.createObjectURL(await r.blob());
   update(x=>{x.status='Replied';x.replies.push({text,at:new Date().toISOString()});x.timeline.push({at:new Date().toISOString(),text:'Landlord reply received and shown signed'})});
   $('#replyOut').innerHTML=`<video class="reply" controls autoplay src="${url}"></video><div class="region"><b>Original text</b><br>${esc(text)}</div>`;
  }catch(e){$('#replyOut').innerHTML=`<div class="region low"><b>Signed rendering unavailable:</b> ${esc(e.message)}<br>Original text:<br>${esc(text)}</div>`}
 };
}
