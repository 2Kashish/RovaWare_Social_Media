import {initialAccounts,initialPosts,initialMessages,initialCampaigns,initialAnalytics} from './seed.js';
import {getDemoTiming} from './captionLogic.js';
import {randomUUID} from 'node:crypto';
export function seedWorkspace(){
  return structuredClone({accounts:initialAccounts.map(a=>({...a,sandbox:true})),posts:initialPosts.map(p=>({...p,sandbox:true})),messages:initialMessages,campaigns:initialCampaigns,media:[],events:[]});
}
export function sendError(status,message){throw Object.assign(new Error(message),{status})}
export function str(value,name,max,required=false){
  if(typeof value!=='string')value='';
  value=value.trim();
  if(required&&!value)sendError(400,name+' is required.');
  if(value.length>max)sendError(400,name+' is too long.');
  return value;
}
export function getItem(list,id,name='Record'){const item=list.find(x=>x.id===id);if(!item)sendError(404,name+' not found.');return item}
function ids(value,name,valid,max=20){
  if(!Array.isArray(value)||value.length>max||value.some(x=>typeof x!=='string'||!valid.includes(x)))sendError(400,'Invalid '+name+'.');
  return [...new Set(value)];
}
export function buildPost(body,workspace,existing){
  const p={...existing,...body};const status=p.status||'Draft';
  if(!['Draft','Scheduled','Pending'].includes(status))sendError(400,'Use Draft, Scheduled or Pending with PublishNow intent.');
  if(status==='Pending'&&body.publishIntent!=='PublishNow')sendError(400,'Missing publish intent.');
  const platforms=ids(p.platforms,'platform selection',workspace.accounts.map(a=>a.id),5);
  if(!platforms.length)sendError(400,'Select at least one platform.');
  if(status!=='Draft'&&platforms.some(id=>!workspace.accounts.find(a=>a.id===id)?.connected))sendError(400,'Connect all selected sandbox accounts first.');
  let scheduledAt=null;
  if(status==='Scheduled'){
    const at=new Date(p.scheduledAt);if(!p.scheduledAt||!Number.isFinite(at.getTime())||at<=new Date())sendError(400,'Choose a future date and time.');
    scheduledAt=at.toISOString();
  }
  if(p.media!==undefined&&!Array.isArray(p.media))sendError(400,'Invalid uploaded media.');const mediaIds=(p.media||[]).map(m=>m?.id);
  const media=ids(mediaIds,'uploaded media',workspace.media.map(m=>m.id),10).map(id=>getItem(workspace.media,id));
  return {id:existing?.id||randomUUID(),title:str(p.title,'Title',150)||str(p.caption,'Caption',5000,true).slice(0,45),caption:str(p.caption,'Caption',5000,true),platforms,status,scheduledAt,createdAt:existing?.createdAt||new Date().toISOString(),updatedAt:new Date().toISOString(),media,likes:0,comments:0,shares:0,views:0,sandbox:true};
}
export function buildCampaign(body,workspace,existing){
  const c={...existing,...body};
  const startDate=str(c.startDate,'Start date',10,true),endDate=str(c.endDate,'End date',10,true);
  const validDate=d=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;
  if(!validDate(startDate)||!validDate(endDate)||endDate<startDate)sendError(400,'Choose valid dates with end date on or after start date.');
  return {id:existing?.id||randomUUID(),name:str(c.name,'Campaign name',120,true),startDate,endDate,audience:str(c.audience,'Audience',500),platforms:ids(c.platforms||[],'platforms',workspace.accounts.map(a=>a.id),5),postIds:ids(c.postIds||[],'associated posts',workspace.posts.map(p=>p.id),500)};
}
export function recordEvent(workspace,post,outcome,reason){
  workspace.events.unshift({id:randomUUID(),postId:post.id,outcome,reason,at:new Date().toISOString(),sandbox:true});workspace.events=workspace.events.slice(0,500);
}
export function processDue(workspace,now=new Date()){
  let changed=false;
  for(const p of workspace.posts){
    if(p.status!=='Pending'&&!(p.status==='Scheduled'&&new Date(p.scheduledAt)<=now))continue;
    const connected=p.platforms.every(id=>workspace.accounts.find(a=>a.id===id)?.connected);
    p.status=connected?'Published':'Failed';p.processedAt=now.toISOString();
    // There are no real provider credentials in this project. A sandbox event is NOT a provider receipt.
    if(connected){p.publishedAt=now.toISOString();p.scheduledAt=p.scheduledAt||p.publishedAt;p.sandbox=true;delete p.error;}
    else p.error='A selected sandbox account is disconnected.';
    recordEvent(workspace,p,p.status,connected?'Sandbox publication simulated. No external post sent.':p.error);changed=true;
  }
  return changed;
}
export function analytics(workspace){
  // Clearly labelled illustrative historical analytics, filtered by current demo connections.
  const byPlatform=initialAnalytics.byPlatform.map(p=>workspace.accounts.find(a=>a.id===p.id)?.connected?{...p}:{id:p.id,followers:0,likes:0,comments:0,shares:0,views:0,engagement:0});
  const totals=Object.fromEntries(['followers','likes','comments','shares','views'].map(k=>[k,byPlatform.reduce((a,p)=>a+(p[k]||0),0)]));
  return {...totals,engagementRate:totals.views?Math.round((totals.likes+totals.comments+totals.shares)/totals.views*1000)/10:0,trend:initialAnalytics.trend,byPlatform,sandbox:true,timingSamples:getDemoTiming().filter(p=>workspace.accounts.find(a=>a.id===p.platform)?.connected)};
}
