module.exports=(req,res)=>res.status(200).json({ok:true,version:'0.2.0',apiConfigured:!!process.env.SIGN_SPEAK_API_KEY,models:['iris.5.glimpse','iris.5.glance','iris.5.view','iris.5.gaze']});
