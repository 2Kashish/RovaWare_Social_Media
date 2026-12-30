import express from 'express';
import cors from 'cors';
import multer from 'multer';
import {randomUUID} from 'node:crypto';
import {resolve,join} from 'node:path';
import {existsSync} from 'node:fs';
import {hashPassword,verifyPassword,hashToken,makeToken,cookieName,readToken} from './auth.js';
import {seedWorkspace,sendError,str,getItem,buildPost,buildCampaign,processDue,analytics} from './workspace.js';
import {generateCaptionOptions} from './captionLogic.js';

const COOKIE_AGE=7*86400000;
const mime=new Set(['image/jpeg','image/png','image/webp','image/gif','video/mp4','video/webm','video/quicktime']);
function validMedia(buffer,type){
  if(type==='image/png')return buffer.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
  if(type==='image/jpeg')return buffer[0]===255&&buffer[1]===216&&buffer[2]===255;
  if(type==='image/gif')return ['GIF87a','GIF89a'].includes(buffer.subarray(0,6).toString());
  if(type==='image/webp')return buffer.subarray(0,4).toString()==='RIFF'&&buffer.subarray(8,12).toString()==='WEBP';
  if(type==='video/webm')return buffer.subarray(0,4).equals(Buffer.from([26,69,223,163]));
  return buffer.subarray(4,8).toString()==='ftyp';
}
const upload=multer({storage:multer.memoryStorage(),limits:{fileSize:8*1024*1024,files:1},fileFilter:(req,file,cb)=>mime.has(file.mimetype)?cb(null,true):cb(Object.assign(new Error('Unsupported media format.'),{status:400}))});
export function createApp({storage,frontendOrigin='http://localhost:5173',secureCookies=false,frontendDist}){
  const app=express();
  const api=express.Router();
  const locks=new Map();
  async function locked(id,fn){
    const prev=locks.get(id)||Promise.resolve();
    const task=prev.catch(()=>{}).then(fn);
    locks.set(id,task);
    try{return await task}finally{if(locks.get(id)===task)locks.delete(id)}
  }
  app.disable('x-powered-by');
  app.use((req,res,next)=>{res.set('X-Content-Type-Options','nosniff');res.set('Referrer-Policy','same-origin');res.set('X-Frame-Options','DENY');next()});
  const allowedOrigins=new Set(frontendOrigin.split(',').map(x=>x.trim()).filter(Boolean));
  app.use((req,res,next)=>{
    const origin=req.get('origin');
    const sameOrigin=origin===req.protocol+'://'+req.get('host')||(secureCookies&&origin==='https://'+req.get('host'));
    if(origin&&!sameOrigin&&!allowedOrigins.has(origin))return res.status(403).json({message:'Origin is not allowed.'});
    next();
  });
  app.use(cors({origin:(o,cb)=>cb(null,Boolean(o&&allowedOrigins.has(o))),credentials:true}));
  app.use(express.json({limit:'1mb'}));
  app.use('/api',api);
  const data=(res,value,status=200)=>res.status(status).json({data:value});
  api.use((req,res,next)=>{res.set('Cache-Control','no-store');next()});
  api.get('/health',(req,res)=>data(res,{status:'ok',storage:storage.mode,socialMode:'sandbox'}));
  const attempts=new Map();
  const limit=(req,res,next)=>{const now=Date.now(),ip=req.ip;for(const [k,v] of attempts){if(now-v.since>60000)attempts.delete(k)}const a=attempts.get(ip)||{since:now,n:0};if(++a.n>10)return res.status(429).json({message:'Too many attempts. Try again in a minute.'});attempts.set(ip,a);next()};
  function emailFrom(body){const email=str(body.email,'Email',254,true).toLowerCase();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))sendError(400,'Enter a valid email address.');return email}
  const publicUser=u=>({email:u._id,name:u.name,sandbox:true,storage:storage.mode});
  const cookieOpts={httpOnly:true,secure:secureCookies,sameSite:'lax',path:'/'};
  async function session(res,user){
    const token=makeToken();await storage.putSession({_id:hashToken(token),userId:user._id,expiresAt:new Date(Date.now()+COOKIE_AGE).toISOString()});res.cookie(cookieName,token,{...cookieOpts,maxAge:COOKIE_AGE});return publicUser(user);
  }
  api.post('/auth/register',limit,async(req,res)=>{
    const b=req.body||{},email=emailFrom(b),name=str(b.name,'Name',80,true);
    if(typeof b.password!=='string'||b.password.length<8||b.password.length>128)sendError(400,'Password must contain 8 to 128 characters.');
    const passwordHash=await hashPassword(b.password);
    const user={_id:email,name,passwordHash,workspace:seedWorkspace(),toolkit:null};
    if(!await locked(email,()=>storage.createUser(user)))sendError(409,'An account already exists for that email.');
    data(res,await session(res,user),201);
  });
  api.post('/auth/login',limit,async(req,res)=>{
    const b=req.body||{},email=emailFrom(b);
    if(typeof b.password!=='string'||b.password.length>128)sendError(401,'Incorrect email or password.');
    const user=await storage.getUser(email);
    if(!user||!await verifyPassword(b.password,user.passwordHash))sendError(401,'Incorrect email or password.');
    data(res,await session(res,user));
  });
  api.use(async(req,res,next)=>{
    const token=readToken(req),s=token?await storage.getSession(hashToken(token)):null;
    if(!s)return res.status(401).json({message:'Please sign in.'});
    req.userId=s.userId;req.sessionId=s._id;next();
  });
  // Workspace updates are serialized in this single server process, including scheduled jobs.
  const read=fn=>async(req,res)=>{const u=await storage.getUser(req.userId);if(!u)sendError(401,'Please sign in.');data(res,await fn(u.workspace,u,req))};
  const mutate=(fn,status=200)=>async(req,res)=>{
    const v=await locked(req.userId,async()=>{const u=await storage.getUser(req.userId);if(!u)sendError(401,'Please sign in.');const v=await fn(u.workspace,u,req);await storage.putUser(u);return v});
    if(status===204)return res.sendStatus(204);data(res,v,status);
  };
  api.get('/auth/session',read((w,u)=>publicUser(u)));
  api.post('/auth/logout',async(req,res)=>{await storage.deleteSession(req.sessionId);res.clearCookie(cookieName,cookieOpts);data(res,{loggedOut:true})});
  api.get('/accounts',read(w=>w.accounts));
  api.post('/accounts/:id/connect',mutate((w,u,req)=>{const a=getItem(w.accounts,req.params.id,'Channel');a.connected=true;a.sandbox=true;return a}));
  api.delete('/accounts/:id',mutate((w,u,req)=>{getItem(w.accounts,req.params.id,'Channel').connected=false},204));
  api.get('/posts',read(w=>w.posts));
  api.post('/posts',mutate((w,u,req)=>{if(w.posts.length>=1000)sendError(409,'Workspace post limit reached.');const p=buildPost(req.body||{},w);w.posts.unshift(p);return p},201));
  api.patch('/posts/:id',mutate((w,u,req)=>{const old=getItem(w.posts,req.params.id,'Post');const p=buildPost(req.body||{},w,old);w.posts=w.posts.map(x=>x.id===p.id?p:x);return p}));
  api.delete('/posts/:id',mutate((w,u,req)=>{getItem(w.posts,req.params.id,'Post');w.posts=w.posts.filter(x=>x.id!==req.params.id);for(const c of w.campaigns)c.postIds=c.postIds.filter(x=>x!==req.params.id)},204));
  api.get('/campaigns',read(w=>w.campaigns));
  api.post('/campaigns',mutate((w,u,req)=>{if(w.campaigns.length>=200)sendError(409,'Campaign limit reached.');const c=buildCampaign(req.body||{},w);w.campaigns.unshift(c);return c},201));
  api.patch('/campaigns/:id',mutate((w,u,req)=>{const c=buildCampaign(req.body||{},w,getItem(w.campaigns,req.params.id,'Campaign'));w.campaigns=w.campaigns.map(x=>x.id===c.id?c:x);return c}));
  api.delete('/campaigns/:id',mutate((w,u,req)=>{getItem(w.campaigns,req.params.id,'Campaign');w.campaigns=w.campaigns.filter(x=>x.id!==req.params.id)},204));
  api.get('/messages',read(w=>w.messages));
  api.patch('/messages/:id/read',mutate((w,u,req)=>{const m=getItem(w.messages,req.params.id,'Message');m.unread=false;return m}));
  api.post('/messages/:id/reply',mutate((w,u,req)=>{const m=getItem(w.messages,req.params.id,'Message');if(m.replies.length>=200)sendError(409,'Reply limit reached.');const text=str(req.body?.text,'Reply',2000,true);const reply={text,at:new Date().toISOString(),sandbox:true};m.replies.push(reply);return reply},201));
  api.get('/analytics',read(w=>analytics(w)));
  api.get('/publication-events',read(w=>w.events));
  api.get('/toolkit',read((w,u)=>u.toolkit));
  api.put('/toolkit',mutate((w,u,req)=>{const b=req.body;if(!b||Array.isArray(b)||typeof b!=='object'||JSON.stringify(b).length>500000)sendError(400,'Invalid or oversized toolkit.');u.toolkit=b;return {saved:true}}));
  api.post('/captions/generate',read((w,u,req)=>{const b=req.body||{};return generateCaptionOptions({topic:str(b.topic,'Topic',160,true),audience:str(b.audience,'Audience',200),tone:str(b.tone,'Tone',60),goal:str(b.goal,'Goal',60),platform:str(b.platform,'Platform',30),hashtags:str(b.hashtags,'Hashtags',200)})}));
  api.get('/media',read(w=>w.media));
  api.post('/media',upload.single('file'),mutate(async(w,u,req)=>{
    const f=req.file;if(!f||!validMedia(f.buffer,f.mimetype))sendError(400,'Choose a valid image or video file.');
    if(w.media.length>=100||w.media.reduce((n,m)=>n+(m.size||0),0)+f.size>50*1024*1024)sendError(409,'Media workspace storage limit reached.');
    const id=randomUUID(),record={id,name:str(f.originalname,'Filename',200,true),type:f.mimetype,size:f.size,url:'/api/media/'+id};
    await storage.putMedia({_id:id,owner:req.userId,buffer:f.buffer,type:f.mimetype});w.media.push(record);return record;
  },201));
  api.get('/media/:id',async(req,res)=>{const m=await storage.getMedia(req.params.id,req.userId);if(!m)sendError(404,'Media not found.');res.type(m.type).set('Cache-Control','private, no-store').send(m.buffer)});
  api.use((req,res)=>res.status(404).json({message:'API route not found.'}));
  if(frontendDist&&existsSync(join(frontendDist,'index.html'))){
    app.use(express.static(resolve(frontendDist)));
    app.get('/{*path}',(req,res)=>res.sendFile(resolve(frontendDist,'index.html')));
  }
  app.use((err,req,res,next)=>{if(res.headersSent)return next(err);const status=err.code==='LIMIT_FILE_SIZE'?413:err.status||500;if(status>=500)console.error('Server error:',err.message);res.status(status).json({message:status>=500?'Server could not complete the request.':err.code==='LIMIT_FILE_SIZE'?'Maximum file size is 8 MB.':err.message})});
  let ticking=false;
  async function tick(){
    if(ticking)return;ticking=true;
    try{
      for(const listed of await storage.listUsers())await locked(listed._id,async()=>{const u=await storage.getUser(listed._id);if(u&&processDue(u.workspace))await storage.putUser(u)});
    }finally{ticking=false}
  }
  return {app,tick};
}
