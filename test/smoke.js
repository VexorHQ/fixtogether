const assert=require('assert');process.env.PORT=0;const s=require('../server');
s.listen(0,async()=>{const base='http://127.0.0.1:'+s.address().port;
 try{
  let r=await fetch(base+'/');assert.equal(r.status,200);assert.match(await r.text(),/FixTogether/);
  r=await fetch(base+'/api/health');let j=await r.json();assert.equal(j.ok,true);
  r=await fetch(base+'/api/recognize',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({payload:'x'.repeat(200)})});
  assert.equal(r.status,503); // no key in test env: clear demo-mode error, no fake recognition
  r=await fetch(base+'/api/produce',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({english:''})});
  assert.equal(r.status,400);
  r=await fetch(base+'/../server.js');assert.equal(r.status,404);
  console.log('smoke ok');s.close();
 }catch(e){console.error(e);s.close();process.exit(1)}
});
