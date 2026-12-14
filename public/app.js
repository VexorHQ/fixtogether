const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
let stream,recorder,chunks=[],videoBlob=null,videoUrl=null,started=0,timerInt,selectedId=null,draftSource='typed by you',lowLines=0,saving=false,transcriptEdited=false;const editedFields=new Set(),structuredFields=new Set();
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const STATUSES=['Open','Replied','Visit confirmed','Done'];
const str=(v,n=2000)=>typeof v==='string'?v.slice(0,n):'';
function sanitizeCase(c){
 if(!c||typeof c!=='object'||!/^FT-[A-Z0-9-]{2,40}$/.test(c.id||'')||!str(c.issue,300).trim())return null;
 const created=isNaN(Date.parse(c.created))?new Date().toISOString():new Date(c.created).toISOString();
 const tl=Array.isArray(c.timeline)?c.timeline.filter(t=>t&&!isNaN(Date.parse(t.at))&&str(t.text,500)).slice(0,200).map(t=>({at:new Date(t.at).toISOString(),text:str(t.text,500)})):[];
 const rp=Array.isArray(c.replies)?c.replies.filter(r=>r&&str(r.text,2000)).slice(0,100).map(r=>({text:str(r.text,2000),at:isNaN(Date.parse(r.at))?created:new Date(r.at).toISOString()})):[];
 const prov={};if(c.provenance&&typeof c.provenance==='object')for(const k of['issue','location','since','urgency','access','action','notes'])prov[k]=str(c.provenance[k],80)||'not stated';
 const cp=(c.commPrefs&&typeof c.commPrefs==='object')?c.commPrefs:{};const commPrefs={method:str(cp.method,60),noCall:!!cp.noCall,writing:!!cp.writing,interpreter:!!cp.interpreter};
 return{commPrefs,id:c.id,created,status:STATUSES.includes(c.status)?c.status:'Open',issue:str(c.issue,300),location:str(c.location,300),since:str(c.since,300),urgency:str(c.urgency,120)||'Routine',access:str(c.access,500),action:str(c.action,500),notes:str(c.notes),transcript:str(c.transcript,5000),source:str(c.source,80)||'typed by you',lowConfidenceLines:Math.max(0,Math.min(99,parseInt(c.lowConfidenceLines)||0)),provenance:prov,responseTargetHours:Math.max(1,Math.min(720,Number(c.responseTargetHours)||168)),timeline:tl,replies:rp,visitAt:isNaN(Date.parse(c.visitAt))?'':new Date(c.visitAt).toISOString()};
}
function mergeCases(existing,incoming){
 const seen=new Set(existing.map(c=>c.id));let added=0,skipped=0;const out=[...existing];
 for(const raw of incoming){const c=sanitizeCase(raw);if(!c||seen.has(c.id)){skipped++;continue}seen.add(c.id);out.push(c);added++}
 out.sort((a,b)=>new Date(b.created)-new Date(a.created));return{cases:out,added,skipped};
}
const cases=()=>{try{const a=JSON.parse(localStorage.getItem('fixtogether-cases')||'[]');return Array.isArray(a)?a.map(sanitizeCase).filter(Boolean):[]}catch{return[]}};
const saveCases=c=>{try{localStorage.setItem('fixtogether-cases',JSON.stringify(c));return true}catch{return false}};
fetch('api/health').then(r=>r.json()).then(h=>$('#apiStatus').textContent=h.apiConfigured?'Sign-Speak API connected on server.':'Demo mode: Sign-Speak API key not configured yet (access opens Dec 16). Real integration is wired server-side.').catch(()=>$('#apiStatus').textContent='Static demo hosting: labelled demo works here. Live IRIS 5 needs the server deployment with the entrant key (API opens Dec 16).');
$$('nav button').forEach(b=>b.onclick=()=>{$$('.view').forEach(v=>v.hidden=true);const v=$('#view-'+b.dataset.view);v.hidden=false;$$('nav button').forEach(x=>x.removeAttribute('aria-current'));b.setAttribute('aria-current','page');if(b.dataset.view==='cases')renderCases();const h=v.querySelector('h2');if(h)h.focus({preventScroll:true})});
const prefs=(()=>{try{return JSON.parse(localStorage.getItem('fixtogether-prefs')||'{}')}catch{return{}}})();
const applyPrefs=()=>{document.body.classList.toggle('large',!!prefs.large);document.body.classList.toggle('contrast',!!prefs.contrast);$('#largeText').setAttribute('aria-pressed',!!prefs.large);$('#contrast').setAttribute('aria-pressed',!!prefs.contrast);try{localStorage.setItem('fixtogether-prefs',JSON.stringify(prefs))}catch{}};
const commFromPrefs=()=>({method:prefs.commMethod||'Text message',noCall:!!prefs.commNoCall,writing:!!prefs.commWriting,interpreter:!!prefs.commInterpreter});
function applyCommPrefs(){const c=commFromPrefs();$('#commMethod').value=['Text message','Email','Written note','Video relay service'].includes(c.method)?c.method:'Text message';$('#commNoCall').checked=c.noCall;$('#commWriting').checked=c.writing;$('#commInterpreter').checked=c.interpreter}
['commMethod','commNoCall','commWriting','commInterpreter'].forEach(id=>{$('#'+id).addEventListener('change',()=>{prefs.commMethod=$('#commMethod').value;prefs.commNoCall=$('#commNoCall').checked;prefs.commWriting=$('#commWriting').checked;prefs.commInterpreter=$('#commInterpreter').checked;applyPrefs()})});
applyCommPrefs();
$('#largeText').onclick=()=>{prefs.large=!prefs.large;applyPrefs()};
$('#contrast').onclick=()=>{prefs.contrast=!prefs.contrast;applyPrefs()};applyPrefs();
document.querySelector('nav button').setAttribute('aria-current','page');
const draftKey='fixtogether-draft';
function saveDraft(){try{const f=$('#caseForm');localStorage.setItem(draftKey,JSON.stringify({transcript:$('#transcript').value,fields:Object.fromEntries(fieldNames.map(n=>[n,f.elements[n].value])),source:draftSource,lowLines,edited:[...editedFields],structured:[...structuredFields],transcriptEdited,at:new Date().toISOString()}));$('#draftMsg').textContent='Draft saved on this device only.'}catch{$('#draftMsg').textContent='Draft could not be saved (storage full).'}}
function clearDraft(){try{localStorage.removeItem(draftKey)}catch{};$('#draftMsg').textContent='Draft cleared from this device.'}

function ready(){$('#recognize').disabled=!(videoBlob&&$('#consent').checked)}
$('#consent').onchange=ready;
function setVideo(blob){if(videoUrl)URL.revokeObjectURL(videoUrl);videoBlob=blob;videoUrl=blob?URL.createObjectURL(blob):null;$('#consent').checked=false;const v=$('#preview');v.srcObject=null;if(videoUrl){v.src=videoUrl;v.controls=true}else{v.removeAttribute('src');v.controls=false}ready()}
$('#discardVideo').onclick=()=>{if(recorder&&recorder.state==='recording')recorder.stop();stream&&stream.getTracks().forEach(t=>t.stop());stream=null;setVideo(null);$('#file').value='';$('#recBtn').disabled=true;$('#camBtn').textContent='Turn camera on';$('#camMsg').textContent='Video discarded. Nothing was sent.'};
$('#camBtn').onclick=async()=>{if(stream)return;try{stream=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:1280},height:{ideal:720}},audio:false});$('#preview').srcObject=stream;$('#preview').controls=false;$('#recBtn').disabled=false;$('#recBtn').textContent='● Record';$('#camBtn').textContent='Turn camera on';$('#camMsg').textContent='Camera on. Keep head, torso and hands in the guide.'}catch(e){$('#camMsg').textContent='Camera unavailable: '+e.message+'. Upload a video instead.'}};
$('#recBtn').onclick=()=>{if(!window.MediaRecorder){$('#camMsg').textContent='Recording is not supported in this browser. Upload a video instead.';return}
 if(recorder&&recorder.state==='recording'){recorder.stop();return}
 chunks=[];recorder=new MediaRecorder(stream);recorder.ondataavailable=e=>e.data.size&&chunks.push(e.data);
 recorder.onerror=()=>{clearInterval(timerInt);$('#camMsg').textContent='Recording failed. Turn the camera on and try again, or upload a video.';$('#recBtn').disabled=true;$('#camBtn').textContent='Turn camera on to record again'};
 recorder.onstop=()=>{stream&&stream.getTracks().forEach(t=>t.stop());stream=null;setVideo(new Blob(chunks,{type:recorder.mimeType||'video/webm'}));$('#recBtn').textContent='● Record';$('#recBtn').disabled=true;$('#camBtn').textContent='Turn camera on to record again';$('#timer').textContent='';clearInterval(timerInt)};
 recorder.start();started=Date.now();$('#recBtn').textContent='■ Stop';
 timerInt=setInterval(()=>{const s=Math.floor((Date.now()-started)/1000);$('#timer').textContent=s+'s / 120s';if(s>=120)recorder.stop()},250);
};
$('#file').onchange=e=>{videoBlob=e.target.files[0]||null;if(videoBlob&&!/^video\//.test(videoBlob.type)){alert('Please choose a video file.');videoBlob=null;e.target.value=''}if(videoBlob&&videoBlob.size>25*1024*1024){alert('Video too large (max 25 MB). Record a shorter clip.');videoBlob=null;e.target.value=''}setVideo(videoBlob)};
const b64=blob=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(',')[1]);r.onerror=no;r.readAsDataURL(blob)});
function showRegions(regions,source='IRIS 5 recognition'){
 $('#regions').innerHTML=regions.map(r=>{const conf=r.confidence==null?null:(r.confidence<=0?Math.exp(r.confidence):Math.min(1,r.confidence));const low=conf!=null&&conf<.6;
 return `<button type="button" class="region regionBtn ${low?'low':''}" ${r.start!=null?`data-seek="${Number(r.start)||0}" title="Tap to jump the preview here"`:''}><b>${esc(r.text)}</b><br><small>${r.start!=null&&r.end!=null?Number(r.start).toFixed(1)+'–'+Number(r.end).toFixed(1)+'s · ':''}${source} · ${conf==null?'confidence not provided':'confidence '+Math.round(conf*100)+'%'}${low?' · please check this line':''}</small></button>`}).join('');
 transcriptEdited=false;lowLines=regions.filter(r=>r.confidence!=null&&(r.confidence<=0?Math.exp(r.confidence):r.confidence)<.6).length;draftSource=source;$('#transcript').value=regions.map(r=>r.text).join(' ');$$('#regions [data-seek]').forEach(el=>el.onclick=()=>{const v=$('#preview');if(v.src){v.currentTime=Number(el.dataset.seek)||0;v.play&&v.play().catch(()=>{})}});
}
$('#recognize').onclick=async()=>{
 $('#regions').innerHTML='<p>Recognizing… short clips work best. This can take a minute.</p>';
 try{
  const r=await fetch('api/recognize',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({payload:await b64(videoBlob),model:$('#model').value})});
  const j=await r.json().catch(()=>{throw new Error('Server returned a non-JSON response ('+r.status+'). Live API needs the server deployment.')});if(!r.ok)throw new Error(j.error||r.status);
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
function fieldOrigin(n){const v=$('#caseForm').elements[n].value.trim();if(!v)return'not stated — will say so, never invented';if(editedFields.has(n))return'edited by you';if(structuredFields.has(n))return draftSource+(transcriptEdited?' (transcript edited by you)':'');return'default — please check it'}
function renderEvidence(){const f=$('#caseForm');$('#emergencyNote').hidden=!/Emergency/.test(f.elements.urgency.value);$('#evidence').innerHTML='<b>Where each field came from</b><ul>'+fieldNames.map(n=>{const v=f.elements[n].value.trim();return `<li><b>${n}:</b> ${esc(v||'—')} <span class="badge">${esc(fieldOrigin(n))}</span></li>`}).join('')+'</ul>'+(lowLines?`<p><b>${lowLines} low-confidence line(s)</b> need your check before confirming.</p>`:'')}
fieldNames.forEach(n=>{$('#caseForm').elements[n].addEventListener('input',()=>{editedFields.add(n);$('#confirm').checked=false;renderEvidence();saveDraft()})});
$$('[data-issue]').forEach(b=>b.onclick=()=>{$$('[data-issue]').forEach(x=>x.setAttribute('aria-pressed',x===b));const f=$('#caseForm');f.elements.issue.value=b.dataset.issue;editedFields.add('issue');$('#confirm').checked=false;renderEvidence();saveDraft()});
$$('[data-location]').forEach(b=>b.onclick=()=>{$$('[data-location]').forEach(x=>x.setAttribute('aria-pressed',x===b));const f=$('#caseForm');f.elements.location.value=b.dataset.location;editedFields.add('location');$('#confirm').checked=false;renderEvidence();saveDraft()});
$('#transcript').addEventListener('input',()=>{transcriptEdited=true;$('#confirm').checked=false;renderEvidence();saveDraft()});
function structure(){
 const t=$('#transcript').value.toLowerCase(),f=$('#caseForm');
 if(!t.trim()){$('#regions').insertAdjacentHTML('afterbegin','<p role="alert"><b>Nothing to structure yet.</b> Sign, upload, run the demo, or type the transcript first — FixTogether will not invent a case.</p>');return}
 $('#confirm').checked=false;
 const set=(n,v)=>{if(v&&!editedFields.has(n)){f.elements[n].value=v;structuredFields.add(n)}};
 set('issue',/leak/.test(t)?'Ceiling leak':/heat|boiler|radiator/.test(t)?'Heating problem':/lock|door/.test(t)?'Door / lock problem':/water|tap|pipe/.test(t)?'Water / plumbing problem':'Repair needed');
 set('location',/kitchen/.test(t)?'Kitchen':/bathroom|toilet|shower/.test(t)?'Bathroom':/bedroom/.test(t)?'Bedroom':/living room|lounge/.test(t)?'Living room':/hallway|hall/.test(t)?'Hallway':'');
 set('since',/tuesday/.test(t)?'Since Tuesday, getting worse':/yesterday/.test(t)?'Since yesterday':/last night/.test(t)?'Since last night':/last week/.test(t)?'Since last week':'');
 set('urgency',/emergency|flood|fire|gas smell|smoke/.test(t)?'Emergency — call local emergency services first':/worse|urgent|no heat|no water|soon/.test(t)?'Urgent':'Routine');
 set('access',/text me/.test(t)?'Text me on arrival':'');
 set('action',/appointment|visit|book/.test(t)?'Book a repair visit':'Arrange repair');renderEvidence();saveDraft();
}
$('#structure').onclick=structure;
try{const d=JSON.parse(localStorage.getItem(draftKey)||'null');if(d&&d.fields){$('#transcript').value=str(d.transcript,5000);fieldNames.forEach(n=>{const v=str(d.fields[n],2000);$('#caseForm').elements[n].value=n==='urgency'&&!['Routine','Soon','Urgent','Emergency — call local emergency services first'].includes(v)?'Routine':v});draftSource=str(d.source,80)||'typed by you';lowLines=Math.max(0,Math.min(99,parseInt(d.lowLines)||0));(d.edited||[]).forEach(n=>fieldNames.includes(n)&&editedFields.add(n));(d.structured||[]).forEach(n=>fieldNames.includes(n)&&structuredFields.add(n));transcriptEdited=!!d.transcriptEdited;$('#draftMsg').textContent='Draft restored from this device ('+new Date(d.at).toLocaleString()+'). Check it before confirming.';renderEvidence()}}catch{}
$('#clearDraft').onclick=()=>{$('#caseForm').reset();$('#transcript').value='';editedFields.clear();structuredFields.clear();transcriptEdited=false;lowLines=0;draftSource='typed by you';$('#confirm').checked=false;clearDraft();renderEvidence()};

$('#caseForm').onsubmit=e=>{e.preventDefault();if(saving)return;saving=true;const f=new FormData(e.target);
 const c={id:'FT-'+Date.now().toString(36).toUpperCase()+'-'+Math.random().toString(36).slice(2,7).toUpperCase(),created:new Date().toISOString(),status:'Open',
  issue:f.get('issue'),location:f.get('location'),since:f.get('since'),urgency:f.get('urgency'),access:f.get('access'),action:f.get('action'),notes:f.get('notes'),
  transcript:$('#transcript').value,commPrefs:commFromPrefs(),source:draftSource,lowConfidenceLines:lowLines,provenance:Object.fromEntries(fieldNames.map(n=>[n,fieldOrigin(n)])),responseTargetHours:/Emergency/.test(f.get('urgency'))?4:f.get('urgency')==='Urgent'?24:f.get('urgency')==='Soon'?72:168,timeline:[{at:new Date().toISOString(),text:'Case confirmed by tenant'}],replies:[]};
 const all=cases();all.unshift(c);if(!saveCases(all)){saving=false;$('#saveMsg').textContent='Could not save: browser storage is full. Export a backup or delete an old case first.';return}selectedId=c.id;$('#saveMsg').textContent='Saved '+c.id+'. Open My cases to track replies.';e.target.reset();$('#confirm').checked=false;editedFields.clear();structuredFields.clear();transcriptEdited=false;lowLines=0;draftSource='typed by you';clearDraft();saving=false;renderEvidence()};
const isOverdue=c=>c.status==='Open'&&Date.now()-new Date(c.created)>(c.responseTargetHours||168)*36e5;
function renderCases(forceDetail=false){
 const q=$('#search').value.toLowerCase(),st=$('#filter').value;
 const list=cases().filter(c=>(!st||c.status===st)&&(!q||(c.issue+' '+c.location+' '+c.id+' '+c.status+' '+c.notes+' '+c.transcript+' '+c.action).toLowerCase().includes(q)))
  .sort((a,b)=>(isOverdue(b)-isOverdue(a))||(new Date(b.created)-new Date(a.created)));
 $('#caseList').innerHTML=list.length?list.map(c=>`<button class="caseItem" data-id="${esc(c.id)}"><b>${esc(c.issue)}</b> · ${esc(c.location)} · ${esc(c.status)}<br><small>Step ${statusStep(c).n} of 4 · ${esc(statusStep(c).label)}<br>${esc(c.id)} · ${new Date(c.created).toLocaleString()}${isOverdue(c)?' · <span class="badge overdue">reply overdue</span>':''}</small></button>`).join(''):'<p>No cases match. Save a confirmed case, or import a backup above.</p>';
 $$('.caseItem').forEach(b=>b.onclick=()=>showCase(b.dataset.id));
 if(selectedId&&cases().some(c=>c.id===selectedId)&&(forceDetail||$('#caseDetail').hidden))showCase(selectedId);
}
$('#exportAll').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({app:'FixTogether',version:1,exported:new Date().toISOString(),cases:cases()},null,2)],{type:'application/json'}));a.download='fixtogether-backup.json';a.click();$('#importMsg').textContent='Backup exported. It contains full case records including transcripts — store it somewhere private.'};
$('#importFile').onchange=async e=>{const file=e.target.files[0];e.target.value='';if(!file)return;
 if(file.size>1024*1024){$('#importMsg').textContent='Import rejected: file over 1 MB. Nothing was changed.';return}
 try{const j=JSON.parse(await file.text());const incoming=Array.isArray(j)?j:(j&&j.app==='FixTogether'&&Array.isArray(j.cases)?j.cases:null);
  if(!incoming)throw new Error('not a FixTogether backup');
  if(incoming.some(c=>!sanitizeCase(c)))throw new Error('backup contains an invalid case');
  const merged=mergeCases(cases(),incoming);
  if(!saveCases(merged.cases))throw new Error('browser storage is full');
  $('#importMsg').textContent=`Imported ${merged.added} case(s); skipped ${merged.skipped} duplicate(s).`;renderCases(true);
 }catch(err){$('#importMsg').textContent='Import rejected whole ('+err.message+'). Nothing was changed.'}};
$('#search').oninput=renderCases;$('#filter').onchange=renderCases;
function commLines(c){const p=c.commPrefs||{};const out=[];if(p.method)out.push('Please contact me by: '+p.method.toLowerCase()+'.');if(p.noCall)out.push('Do not voice-call me — I am Deaf. Please reply in writing.');if(p.writing)out.push('During the visit, please communicate with me in writing.');if(p.interpreter)out.push('I need an ASL interpreter for the visit.');return out}
function landlordMessage(c,opts={}){const u=(v)=>v||'not stated — please ask me';const comm=opts.comm===false?[]:commLines(c);return `Hello, I am reporting a repair.\nIssue: ${c.issue}\nLocation: ${u(c.location)}\nSince: ${u(c.since)}\nUrgency: ${c.urgency}${opts.access===false?'':'\nAccess: '+u(c.access)}\nRequested action: ${u(c.action)}${c.notes&&opts.notes!==false?'\nNotes: '+c.notes:''}${opts.transcript&&c.transcript?'\nWhat I signed (transcript): '+c.transcript:''}${comm.length?'\n'+comm.join('\n'):''}\nCase reference: ${c.id}. Please reply in writing so I can review it in signed form.`}
function followUpMessage(c){const hrs=Math.max(0,Math.round((Date.now()-new Date(c.created))/36e5));return `Hello, following up on repair case ${c.id} (${c.issue}${c.location?', '+c.location:''}), reported ${hrs} hours ago with urgency ${c.urgency}. I have not received a written reply yet. Please reply in writing with the next step and a visit time so I can review it in signed form.${c.commPrefs&&c.commPrefs.noCall?' Please do not voice-call me.':''}`}
function statusStep(c){const map={'Open':[1,'Waiting for landlord reply'],'Replied':[2,'Landlord replied — your turn'],'Visit confirmed':[3,'Visit booked'],'Done':[4,'Done']};const m=map[c.status]||map.Open;return{n:m[0],label:m[1]}}
function replyKeyDetails(text){const t=String(text||'');const times=[...new Set(t.match(/\b\d{1,2}(:\d{2})?\s?(am|pm)\b/gi)||[])];const days=[...new Set(t.match(/\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday|today|tomorrow)\b/gi)||[])];const phones=[...new Set(t.match(/\b\d[\d\s-]{6,}\d\b/g)||[])];return{times,days,phones,actionNeeded:/please confirm|confirm|let (me|us) know|\?/i.test(t)}}
function buildICS(c){const dt=new Date(c.visitAt);const pad=n=>String(n).padStart(2,'0');const f=d=>d.getUTCFullYear()+pad(d.getUTCMonth()+1)+pad(d.getUTCDate())+'T'+pad(d.getUTCHours())+pad(d.getUTCMinutes())+'00Z';const escI=s=>String(s||'').replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\n/g,'\\n');return['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//FixTogether//EN','BEGIN:VEVENT','UID:'+c.id+'@fixtogether','DTSTART:'+f(dt),'DTEND:'+f(new Date(dt.getTime()+36e5)),'SUMMARY:'+escI('Repair visit: '+c.issue),'DESCRIPTION:'+escI('Case '+c.id+'. '+(c.commPrefs&&c.commPrefs.noCall?'Do not voice-call me — text on arrival.':'Text on arrival.')),'END:VEVENT','END:VCALENDAR'].join('\r\n')}
function tenantReply(c,kind){const base={yes:`Hello, yes — that visit time works for me. Case ${c.id}. Please text me when you arrive.`,no:`Hello, that visit time does not work for me. Case ${c.id}. Please offer another time in writing.`,text:`Hello, please text me instead of calling — I am Deaf. Case ${c.id}. Written messages work best for me.`,interp:`Hello, for the visit I need communication in writing, or an ASL interpreter. Case ${c.id}. Please confirm how we will communicate.`};return base[kind]||base.yes}
function showCase(id){selectedId=id;const c=cases().find(x=>x.id===id);if(!c)return;const d=$('#caseDetail');d.hidden=false;
 const due=new Date(new Date(c.created).getTime()+(c.responseTargetHours||168)*36e5);const overdueHrs=Math.max(0,Math.round((Date.now()-due)/36e5));
 const step=statusStep(c);const visitCard=c.visitAt?(()=>{const v=new Date(c.visitAt);const days=Math.ceil((v-Date.now())/864e5);const when=days<0?'Visit time has passed':days===0?'Visit is today':days===1?'Visit is tomorrow':'Visit in '+days+' days';return `<div class="visitCard"><b>📅 ${when}</b><br>${v.toLocaleString()}<ul><li>Clear the area around the problem if you can.</li><li>Keep pets in another room.</li><li>${c.commPrefs&&c.commPrefs.noCall?'They were told: do not voice-call — text on arrival.':'Ask them to text on arrival.'}</li></ul><div class="row"><button id="icsBtn" type="button">Add to calendar (.ics)</button><button id="reschedBtn" type="button">Copy reschedule message</button></div></div>`})():'';
 d.innerHTML=`<h3>${esc(c.issue)} — ${esc(c.location)}</h3><ol class="stepper" aria-label="Case progress">${['Waiting for reply','Landlord replied','Visit booked','Done'].map((s,i)=>`<li class="${i+1<step.n?'done':i+1===step.n?'now':''}" ${i+1===step.n?'aria-current="step"':''}>${i+1<step.n?'✓':i+1} ${s}</li>`).join('')}</ol><p class="due">Step ${step.n} of 4 — ${esc(step.label)}</p>${visitCard}<p><b>${esc(c.id)}</b> · ${esc(c.status)} · ${esc(c.urgency)}</p>
 <p><span class="badge">Source: ${esc(c.source||'typed by you')}</span> ${c.lowConfidenceLines?`<span class="badge overdue">${c.lowConfidenceLines} low-confidence line(s) checked by tenant</span>`:''} <span class="badge">Reply target: ${c.responseTargetHours||168}h</span></p><p class="due">Reply due ${due.toLocaleString()}${isOverdue(c)?` — <span class="badge overdue">overdue by ${overdueHrs}h</span>`:''}</p><b>Where each field came from</b><ul class="prov">${fieldNames.map(n=>`<li><b>${n}:</b> ${esc(c[n]||'—')} <span class="badge">${esc((c.provenance||{})[n]||'not stated')}</span></li>`).join('')}</ul>${c.visitAt?`<p><b>Visit:</b> ${new Date(c.visitAt).toLocaleString()}</p>`:''}<p>Since: ${esc(c.since||'Unknown — not stated')}<br>Access: ${esc(c.access||'Unknown — ask tenant')}<br>Ask: ${esc(c.action||'Unknown')}<br>${esc(c.notes)}</p><p><b>Next step:</b> ${c.status==='Open'?'Landlord to reply':c.status==='Replied'?'Tenant to confirm visit or ask clarification':c.status==='Visit confirmed'?'Repair visit, then mark done':'None — case done'}</p>
 <h4>Sharing packet — you choose what leaves this device</h4><p class="note">Grounded only in the confirmed case above. Copying or exporting does <b>not</b> send anything; you send it through your usual channel.</p><div class="packet"><label class="check"><input type="checkbox" id="pktAccess" checked> Include access window</label><label class="check"><input type="checkbox" id="pktNotes" checked> Include notes</label><label class="check"><input type="checkbox" id="pktTranscript"> Include signed transcript</label><label class="check"><input type="checkbox" id="pktComm" checked> Include how to contact me</label></div><textarea id="landlordMsg" rows="6" readonly aria-label="Message preview">${esc(landlordMessage(c))}</textarea><div class="row"><button id="copyMsg">Copy message</button><button id="followUp">Draft follow-up (no reply yet)</button><button id="askClarify">Ask for clarification</button></div>
 <h4>One-tap reply — tap, copy, send your way</h4><div class="row replyBtns"><button type="button" data-reply="yes">✓ That time works</button><button type="button" data-reply="no">✗ That time does not work</button><button type="button" data-reply="text">💬 Text me, do not call</button><button type="button" data-reply="interp">🤟 Writing / interpreter please</button></div><p class="note" id="replyCopyMsg" role="status"></p>
 <h4>Timeline</h4><ul class="timeline">${c.timeline.map(t=>`<li>${new Date(t.at).toLocaleString()} — ${esc(t.text)}</li>`).join('')}</ul>
 <h4>Landlord reply (English)</h4><textarea id="replyText" rows="3" placeholder="We can visit Thursday at 10am. Please confirm."></textarea>
 <div class="row"><select id="avatar" aria-label="Avatar"><option value="v2_subj1">Avatar 1</option><option value="v2_subj2">Avatar 2</option><option value="v2_subj3">Avatar 3</option></select>
 <button id="signReply">Show reply signed</button><label>Visit date/time <input type="datetime-local" id="visitAt"></label><button id="confirmVisit" ${['Open','Replied'].includes(c.status)?'':'disabled'}>Confirm visit</button><button id="doneCase" ${c.status==='Done'?'disabled':''}>Mark done</button><button id="reopenCase" ${c.status==='Open'?'disabled':''}>Reopen</button>
 <button id="exportCase">Export JSON</button><button id="printCase">Print record</button><button id="deleteCase">Delete case</button></div>
 <div id="replyOut" aria-live="polite">${c.replies.map(r=>{const k=replyKeyDetails(r.text);const bits=[...k.days,...k.times,...k.phones];return `<div class="region"><b>Signed reply</b><br>${esc(r.text)}${bits.length?`<br><span class="badge">Key details: ${esc(bits.join(' · '))}</span>`:''}${k.actionNeeded?'<br><span class="badge overdue">Action needed: landlord asks you to confirm or reply</span>':''}</div>`}).join('')}</div>`;
 const update=fn=>{const all=cases(),x=all.find(y=>y.id===id);if(!x)return false;fn(x);if(!saveCases(all)){alert('Could not save: browser storage is full. Export a backup first.');return false}renderCases(true);return true};
 $('#copyMsg').onclick=async()=>{try{await navigator.clipboard.writeText($('#landlordMsg').value);$('#copyMsg').textContent='Copied'}catch{$('#landlordMsg').select();document.execCommand('copy')}};
 $$('[data-reply]').forEach(b=>b.onclick=async()=>{const msg=tenantReply(c,b.dataset.reply);$('#landlordMsg').value=msg;try{await navigator.clipboard.writeText(msg);$('#replyCopyMsg').textContent='Copied — paste it into your usual channel. Nothing was sent.'}catch{$('#landlordMsg').select();$('#replyCopyMsg').textContent='Message ready above — copy it. Nothing was sent.'}});
 const icsB=$('#icsBtn');if(icsB)icsB.onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([buildICS(c)],{type:'text/calendar'}));a.download=c.id+'-visit.ics';a.click()};
 const rsB=$('#reschedBtn');if(rsB)rsB.onclick=async()=>{const msg='Hello, I need to reschedule the repair visit for case '+c.id+' ('+new Date(c.visitAt).toLocaleString()+'). Please offer another time in writing.'+(c.commPrefs&&c.commPrefs.noCall?' Please do not voice-call me.':'');$('#landlordMsg').value=msg;try{await navigator.clipboard.writeText(msg)}catch{$('#landlordMsg').select()}};
 const refreshPacket=()=>{$('#landlordMsg').value=landlordMessage(c,{access:$('#pktAccess').checked,notes:$('#pktNotes').checked,transcript:$('#pktTranscript').checked,comm:$('#pktComm').checked})};
 ['pktAccess','pktNotes','pktTranscript','pktComm'].forEach(i=>$('#'+i).onchange=refreshPacket);
 $('#followUp').onclick=()=>{$('#landlordMsg').value=followUpMessage(c);$('#landlordMsg').focus()};
 $('#askClarify').disabled=!['Open','Replied'].includes(c.status);$('#askClarify').onclick=()=>update(x=>{if(!['Open','Replied'].includes(x.status))return;x.timeline.push({at:new Date().toISOString(),text:'Tenant asked the landlord for clarification'})});
 $('#confirmVisit').onclick=()=>{if(!$('#visitAt').value||isNaN(Date.parse($('#visitAt').value))){alert('Choose the visit date and time first, so your visit-day card and calendar are correct.');$('#visitAt').focus();return}update(x=>{if(!['Open','Replied'].includes(x.status))return;x.status='Visit confirmed';const va=$('#visitAt').value;if(va&&!isNaN(Date.parse(va)))x.visitAt=new Date(va).toISOString();x.timeline.push({at:new Date().toISOString(),text:'Tenant confirmed the visit'+(x.visitAt?' for '+new Date(x.visitAt).toLocaleString():'')})})};
 $('#doneCase').onclick=()=>update(x=>{if(x.status==='Done')return;x.status='Done';x.timeline.push({at:new Date().toISOString(),text:'Marked done'})});
 $('#reopenCase').onclick=()=>update(x=>{if(x.status==='Open')return;x.status='Open';x.timeline.push({at:new Date().toISOString(),text:'Case reopened by tenant'})});
 $('#deleteCase').onclick=()=>{if(!confirm('Delete this case record? This cannot be undone.'))return;if(!saveCases(cases().filter(x=>x.id!==id))){alert('Could not delete: storage error.');return}selectedId=null;d.hidden=true;renderCases(true)};
 $('#printCase').onclick=()=>window.print();
 $('#exportCase').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(c,null,2)],{type:'application/json'}));a.download=c.id+'.json';a.click()};
 $('#signReply').onclick=async()=>{
  const text=$('#replyText').value.trim();if(!text)return alert('Write the landlord reply first.');
  $('#replyOut').innerHTML='<p>Rendering signed reply…</p>';
  try{
   const r=await fetch('api/produce',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({english:text,model:$('#avatar').value})});
   if(!r.ok){const j=await r.json().catch(()=>({}));throw new Error(j.error||r.status)}
   const url=URL.createObjectURL(await r.blob());
   update(x=>{if(x.status==='Open')x.status='Replied';x.replies.push({text,at:new Date().toISOString()});x.timeline.push({at:new Date().toISOString(),text:'Landlord reply received and shown signed'})});
   $('#replyOut').innerHTML=`<video class="reply" controls autoplay src="${url}"></video><div class="region"><b>Original text</b><br>${esc(text)}</div>`;
  }catch(e){$('#replyOut').innerHTML=`<div class="region low"><b>Signed rendering unavailable:</b> ${esc(e.message)}<br>Original text:<br>${esc(text)}</div>`}
 };
}
