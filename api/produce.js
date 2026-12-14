const {proxy}=require('./_proxy');
module.exports=(req,res)=>proxy(req,res,'produce-sign',j=>{
  const english=String(j.english||'').trim();
  if(!english||english.length>1000)return{error:'Reply text required (max 1000 chars)'};
  const model=['v2_subj1','v2_subj2','v2_subj3','MALE','FEMALE'].includes(j.model)?j.model:'v2_subj1';
  return{english,request_class:'BLOCKING',model};
});
