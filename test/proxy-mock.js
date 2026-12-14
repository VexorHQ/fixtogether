// Dec 16 readiness: proxy contract against a local mock upstream (no real key, no fake recognition in product).
const assert=require('assert'),http=require('http'),{spawn}=require('child_process');
const upstream=http.createServer((req,res)=>{
  let b='';req.on('data',c=>b+=c);req.on('end',()=>{
    assert.equal(req.headers['x-api-key'],'test-key');
    const j=JSON.parse(b);
    if(req.url==='/recognize-sign'){assert.equal(j.model,'iris.5.view');res.setHeader('Content-Type','application/json');res.end(JSON.stringify({prediction:[[{prediction:'Ceiling leak',timestamp_start_sec:0,timestamp_end_sec:2,confidence:-0.2}]]}))}
    else if(req.url==='/produce-sign'){assert.equal(j.english,'Visit Thursday');res.setHeader('Content-Type','video/mp4');res.end(Buffer.from('fake-mp4-for-contract-test'))}
    else{res.statusCode=404;res.end('{}')}
  });
});
upstream.listen(0,async()=>{
  const up=upstream.address().port;
  const child=spawn('node',['server.js'],{env:{...process.env,PORT:'4199',SIGN_SPEAK_API_KEY:'test-key',SIGN_SPEAK_API_BASE:'http://127.0.0.1:'+up},stdio:'pipe'});
  try{
    await new Promise(r=>setTimeout(r,600));
    let r=await fetch('http://127.0.0.1:4199/api/health');let j=await r.json();assert.equal(j.apiConfigured,true);
    r=await fetch('http://127.0.0.1:4199/api/recognize',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({payload:'QUJD'.repeat(40),model:'iris.5.view'})});
    j=await r.json();assert.equal(j.prediction[0][0].prediction,'Ceiling leak');
    r=await fetch('http://127.0.0.1:4199/api/produce',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({english:'Visit Thursday',model:'v2_subj2'})});
    assert.match(r.headers.get('content-type'),/video/);assert.equal(await r.text(),'fake-mp4-for-contract-test');
    r=await fetch('http://127.0.0.1:4199/api/recognize',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({payload:'!!!'})});
    assert.equal(r.status,400);
    console.log('proxy mock ok');
  }finally{child.kill();upstream.close()}
});
