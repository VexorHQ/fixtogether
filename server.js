const http=require('http'),fs=require('fs'),path=require('path');
const PORT=process.env.PORT||4173, KEY=process.env.SIGN_SPEAK_API_KEY||'', BASE=(process.env.SIGN_SPEAK_API_BASE||'https://api.sign-speak.com').replace(/\/$/,''), ROOT=path.join(__dirname,'public');
const types={'.html':'text/html','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.png':'image/png'};
function send(res,code,body,type='application/json'){res.writeHead(code,{'Content-Type':type,'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'self'; media-src 'self' blob:; img-src 'self' data: blob:; style-src 'self' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; script-src 'self'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'",'X-Frame-Options':'DENY','Cache-Control':'no-store'});res.end(body)}
function body(req,limit){return new Promise((ok,no)=>{let n=0,ch=[];req.on('data',c=>{n+=c.length;if(n>limit){no(Object.assign(new Error('Too large'),{code:413}));req.destroy()}else ch.push(c)});req.on('end',()=>ok(Buffer.concat(ch)));req.on('error',no)})}
async function proxy(res,endpoint,payload){
 if(!KEY)return send(res,503,JSON.stringify({error:'Sign-Speak API key not configured on server. Demo mode still works.'}));
 try{
  const r=await fetch(BASE+'/'+endpoint,{method:'POST',headers:{'X-api-key':KEY,'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(180000)});
  const buf=Buffer.from(await r.arrayBuffer());
  const ct=r.headers.get('content-type')||'application/json';
  // produce-sign success is mp4 bytes; pass through. Errors are JSON.
  send(res,r.status,buf,ct.includes('video')||endpoint==='produce-sign'&&r.ok?'video/mp4':ct);
 }catch(e){send(res,502,JSON.stringify({error:'Sign-Speak request failed: '+e.message}))}
}
const server=http.createServer(async(req,res)=>{
 try{
  const u=new URL(req.url,'http://x');
  if(u.pathname==='/api/health')return send(res,200,JSON.stringify({ok:true,version:'0.2.0',apiConfigured:!!KEY,models:['iris.5.glimpse','iris.5.glance','iris.5.view','iris.5.gaze']}));
  if(req.method==='POST'&&u.pathname==='/api/recognize'){
   const j=JSON.parse(await body(req,40*1024*1024));
   if(!j.payload||typeof j.payload!=='string'||j.payload.length<100||!/^[A-Za-z0-9+/=\s]+$/.test(j.payload))return send(res,400,JSON.stringify({error:'Video payload missing'}));
   const model=['iris.5.glimpse','iris.5.glance','iris.5.view','iris.5.gaze'].includes(j.model)?j.model:'iris.5.glance';
   return proxy(res,'recognize-sign',{payload:j.payload,request_class:'BLOCKING',single_recognition_mode:false,model,hint:String(j.hint||'Housing repair request.').slice(0,300)});
  }
  if(req.method==='POST'&&u.pathname==='/api/produce'){
   const j=JSON.parse(await body(req,20000));
   const english=String(j.english||'').trim(); if(!english||english.length>1000)return send(res,400,JSON.stringify({error:'Reply text required (max 1000 chars)'}));
   const model=['v2_subj1','v2_subj2','v2_subj3','MALE','FEMALE'].includes(j.model)?j.model:'v2_subj1';
   return proxy(res,'produce-sign',{english,request_class:'BLOCKING',model});
  }
  if(req.method!=='GET'&&req.method!=='HEAD')return send(res,405,JSON.stringify({error:'Method not allowed'}));
  let p=u.pathname==='/'?'/index.html':decodeURIComponent(u.pathname);
  const file=path.normalize(path.join(ROOT,p));
  if(!(file===ROOT||file.startsWith(ROOT+path.sep))||!fs.existsSync(file)||fs.statSync(file).isDirectory())return send(res,404,'Not found','text/plain');
  send(res,200,fs.readFileSync(file),types[path.extname(file)]||'application/octet-stream');
 }catch(e){send(res,e.code||500,JSON.stringify({error:e.message}))}
});
if(require.main===module)server.listen(PORT,()=>console.log('FixTogether http://localhost:'+PORT+' apiConfigured='+!!KEY));
module.exports=server;
