import {dateKey,engagementRate,campaignSummary} from './insights';
import {getPlatform} from './store';
import {emptyTeam} from './advancedLogic';
export const TOOLKIT_KEY='rova-toolkit-v1';
export const defaultToolkit={brand:{name:'RovaWare Technologies',tone:'Professional',primary:'#6553dc',secondary:'#17b67b',hashtags:'#RovaWare #Innovation',logo:null},media:[],reviews:{},dismissed:[],team:emptyTeam,roi:{}};
export function readToolkit(){try{const t=JSON.parse(localStorage.getItem(TOOLKIT_KEY));return t?{...defaultToolkit,...t,brand:{...defaultToolkit.brand,...t.brand}}:defaultToolkit}catch{return defaultToolkit}}
export function saveToolkit(t){localStorage.setItem(TOOLKIT_KEY,JSON.stringify(t))}
export const templates=[
 {id:'launch',title:'New product launch',category:'Product',caption:'Introducing [product]! Built to help [audience] achieve [benefit]. Discover what is possible today.',cta:'Explore the launch'},
 {id:'festival',title:'Festival greeting',category:'Community',caption:'Wishing our community a joyful [festival]. May this season bring new possibilities, connection and growth.',cta:'Share your wishes'},
 {id:'announcement',title:'Brand announcement',category:'Company',caption:'We have exciting news! [announcement]. Thank you for being part of our journey.',cta:'Learn more'},
 {id:'discount',title:'Limited-time promotion',category:'Sales',caption:'Make the most of [offer] until [date]. Find the right solution for your business before the offer ends.',cta:'Discover the offer'},
 {id:'feedback',title:'Audience conversation',category:'Engagement',caption:'We want to hear from you. What is your biggest challenge with [topic]? Share your thoughts in the comments.',cta:'Tell us in the comments'}
];
export function qualityScore(p){
 const caption=(p.caption||'').trim(),platforms=p.platforms||[],media=p.media||[];
 const needsVideo=platforms.includes('youtube'),needsVisual=platforms.includes('instagram');
 const hasMedia=media.length>0;const mediaOk=needsVideo?media.some(m=>m.type?.startsWith('video/')):needsVisual?hasMedia:true;
 const checks=[
 {name:'Clear caption',ok:caption.length>=20,weight:20,tip:'Add at least a short, meaningful caption.'},
 {name:'Channel selected',ok:platforms.length>0,weight:15,tip:'Choose at least one connected channel.'},
 {name:'Media readiness',ok:mediaOk,weight:25,tip:needsVideo?'Add a video for YouTube.':needsVisual?'Add an image or video for Instagram.':'Check that your media matches the intended post.'},
 {name:'Call to action',ok:/\b(discover|explore|learn|visit|try|shop|contact|comment|share|tell|join|read|watch|book|sign up|click|check|download)\b|\?/i.test(caption),weight:20,tip:'Invite the audience to take a clear next step.'},
 {name:'Hashtag strategy',ok:/#[\p{L}\p{N}_]+/u.test(caption)||platforms.length>0&&platforms.every(id=>id==='whatsapp'),weight:10,tip:'Consider relevant hashtags for discovery; skip if they do not suit your channel.'},
 {name:'No unfinished placeholders',ok:!!caption&&!/\[[^\]]+\]/.test(caption),weight:10,tip:'Replace all bracketed template placeholders before publishing.'}
 ];return {score:checks.reduce((a,c)=>a+(c.ok?c.weight:0),0),checks};
}
export function scheduleAlerts(posts,now=new Date()){
 const scheduled=posts.filter(p=>p.status==='Scheduled'&&new Date(p.scheduledAt)>now).sort((a,b)=>new Date(a.scheduledAt)-new Date(b.scheduledAt));
 const alerts=[];
 for(let i=0;i<scheduled.length;i++){const p=scheduled[i];for(let j=i+1;j<scheduled.length;j++){const q=scheduled[j];const mins=(new Date(q.scheduledAt)-new Date(p.scheduledAt))/60000;if(mins>=60)break;const shared=(p.platforms||[]).filter(id=>(q.platforms||[]).includes(id));if(shared.length)alerts.push({id:'overlap-'+p.id+'-'+q.id,kind:'Scheduling conflict',title:p.title+' • '+q.title,detail:'Within '+Math.round(mins)+' minutes on '+shared.map(id=>getPlatform(id).name).join(', ')+'. Consider separating them.',page:'Calendar',postId:p.id});}}
 const covered=new Set(scheduled.filter(p=>new Date(p.scheduledAt)<new Date(now.getTime()+7*864e5)).map(p=>dateKey(p.scheduledAt))).size;
 if(covered<3)alerts.push({id:'coverage-'+dateKey(now),kind:'Planning gap',title:'Only '+covered+' publishing days in the next seven days',detail:'Review your calendar for gaps. There is no universal best time to post.',page:'Calendar'});
 return alerts;
}
export function notificationItems({posts,messages,campaigns,reviews},now=new Date()){
 const soon=new Date(now.getTime()+24*3600000);
 return [
 ...messages.filter(m=>m.unread).map(m=>({id:'msg-'+m.id,kind:'Inbox',title:'Unread '+m.type.toLowerCase()+' from '+m.name,detail:m.body,page:'Inbox',messageId:m.id})),
 ...posts.filter(p=>p.status==='Scheduled'&&new Date(p.scheduledAt)>now&&new Date(p.scheduledAt)<=soon).map(p=>({id:'due-'+p.id,kind:'Scheduled',title:p.title,detail:'Due in the next 24 hours.',page:'Calendar',postId:p.id})),
 ...posts.filter(p=>p.status==='Failed').map(p=>({id:'failed-'+p.id,kind:'Publishing failed',title:p.title,detail:'Inspect backend status and retry only after checking the cause.',page:'Posts',postId:p.id})),
 ...campaigns.filter(c=>c.endDate>=dateKey(now)&&c.endDate<=dateKey(new Date(now.getTime()+3*864e5))).map(c=>({id:'campaign-'+c.id,kind:'Campaign deadline',title:c.name,detail:'Campaign ends '+c.endDate,page:'Campaigns'})),
 ...Object.entries(reviews).filter(([,r])=>r.status==='Pending Approval').flatMap(([id])=>{const p=posts.find(x=>x.id===id);return p?[{id:'review-'+id,kind:'Approval',title:p.title,detail:'Draft is waiting for review.',page:'Approvals'}]:[]}),
 ...scheduleAlerts(posts,now)
 ];
}
export function filterPerformance(posts,{from='',to='',platform='all',sort='views'}={}){
 const filtered=posts.filter(p=>p.status==='Published'&&p.scheduledAt&&(platform==='all'||p.platforms.includes(platform))&&(!from||dateKey(p.scheduledAt)>=from)&&(!to||dateKey(p.scheduledAt)<=to));
 return filtered.sort((a,b)=>sort==='engagement'?(engagementRate(b)||0)-(engagementRate(a)||0):(Number(b[sort])||0)-(Number(a[sort])||0))
}
export function updateReview(reviews,id,status,note=''){return {...reviews,[id]:{status,note,updatedAt:new Date().toISOString()}}}
export function appendBrand(caption,hashtags){const tags=(hashtags||'').split(/\s+/).filter(Boolean).filter(t=>!caption.includes(t));return [caption.trim(),tags.join(' ')].filter(Boolean).join('\n\n')}
