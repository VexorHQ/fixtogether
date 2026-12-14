const {proxy}=require('./_proxy');
module.exports=(req,res)=>proxy(req,res,'recognize-sign',j=>{
  if(!j.payload||typeof j.payload!=='string'||j.payload.length<100||!/^[A-Za-z0-9+/=\s]+$/.test(j.payload))return{error:'Video payload missing'};
  const model=['iris.5.glimpse','iris.5.glance','iris.5.view','iris.5.gaze'].includes(j.model)?j.model:'iris.5.glance';
  return{payload:j.payload,request_class:'BLOCKING',single_recognition_mode:false,model,hint:String(j.hint||'Housing repair request.').slice(0,300)};
});
