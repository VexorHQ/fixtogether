// Shared Vercel serverless proxy. Key stays server-side (env SIGN_SPEAK_API_KEY).
async function proxy(req,res,endpoint,build){
  if(req.method!=='POST')return res.status(405).json({error:'Method not allowed'});
  const KEY=process.env.SIGN_SPEAK_API_KEY||'';
  if(!KEY)return res.status(503).json({error:'Sign-Speak API key not configured on server. Demo mode still works.'});
  const payload=build(req.body||{});
  if(payload.error)return res.status(400).json({error:payload.error});
  try{
    const r=await fetch('https://api.sign-speak.com/'+endpoint,{method:'POST',headers:{'X-api-key':KEY,'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(180000)});
    const buf=Buffer.from(await r.arrayBuffer());
    res.status(r.status);res.setHeader('Content-Type',endpoint==='produce-sign'&&r.ok?'video/mp4':(r.headers.get('content-type')||'application/json'));res.send(buf);
  }catch(e){res.status(502).json({error:'Sign-Speak request failed: '+e.message})}
}
module.exports={proxy};
