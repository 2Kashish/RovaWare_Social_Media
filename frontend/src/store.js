export const platforms = [
  {id:'instagram',name:'Instagram',mark:'◎',color:'#e45195',handle:'@rovaware'},
  {id:'facebook',name:'Facebook',mark:'f',color:'#2877ed',handle:'RovaWare Technologies'},
  {id:'x',name:'X (Twitter)',mark:'𝕏',color:'#171923',handle:'@rovaware'},
  {id:'youtube',name:'YouTube',mark:'▶',color:'#ed3649',handle:'RovaWare Technologies'},
  {id:'whatsapp',name:'WhatsApp',mark:'◉',color:'#17b67b',handle:'+91 •••• 1280'},
];
export const initialAccounts=platforms.map((p,i)=>({...p,connected:i<3,followers:[12480,8650,3150,0,0][i]}));
const day=(offset)=>{let d=new Date();d.setDate(d.getDate()+offset);d.setHours(10,30,0,0);return d.toISOString()};
export const initialPosts=[
{id:'p1',title:'Build better digital experiences',caption:'Great ideas deserve great execution. Explore what we can build together at RovaWare. #Innovation #Technology',platforms:['instagram','facebook'],status:'Published',scheduledAt:day(-2),createdAt:day(-3),media:[],likes:426,comments:38,shares:21,views:9240},
{id:'p2',title:'Meet the team behind the tech',caption:'Behind every great product is a team that cares. A quick look at our creative process.',platforms:['instagram','x'],status:'Scheduled',scheduledAt:day(1),createdAt:day(-1),media:[],likes:0,comments:0,shares:0,views:0},
{id:'p3',title:'Your guide to smarter automation',caption:'Less repetitive work, more meaningful results. What would you automate first?',platforms:['facebook','x'],status:'Draft',scheduledAt:null,createdAt:day(-1),media:[],likes:0,comments:0,shares:0,views:0},
{id:'p4',title:'New year, new possibilities',caption:'Let’s turn ambitious plans into reality. Stay tuned for exciting updates!',platforms:['instagram','facebook'],status:'Scheduled',scheduledAt:day(3),createdAt:day(-1),media:[],likes:0,comments:0,shares:0,views:0}
];
export const initialMessages=[
{id:'m1',name:'Aditi Sharma',platform:'instagram',type:'Message',body:'Hi! Could you share more details about your app development services?',receivedAt:day(0),unread:true,replies:[]},
{id:'m2',name:'Dev Studio',platform:'facebook',type:'Comment',body:'Love the new website design! Great work.',receivedAt:day(0),unread:true,replies:[]},
{id:'m3',name:'Rahul Mehta',platform:'x',type:'Message',body:'Do you work with early-stage startups?',receivedAt:day(-1),unread:false,replies:[]}
];
export const initialAnalytics={followers:24280,likes:8612,comments:1246,shares:830,views:128400,engagementRate:4.8,trend:[38,46,41,56,51,68,63,77,70,92,82,100],byPlatform:[{id:'instagram',engagement:64,followers:12480,views:72400,likes:4980,comments:730,shares:430},{id:'facebook',engagement:47,followers:8650,views:39100,likes:2652,comments:320,shares:290},{id:'x',engagement:23,followers:3150,views:16900,likes:980,comments:196,shares:110},{id:'youtube',engagement:0,followers:0,views:0,likes:0,comments:0,shares:0},{id:'whatsapp',engagement:0,followers:0,views:0,likes:0,comments:0,shares:0}]};
export const initialCampaigns=[
 {id:'c1',name:'New Product Launch',startDate:new Date(Date.now()-864e5*2).toISOString().slice(0,10),endDate:new Date(Date.now()+864e5*8).toISOString().slice(0,10),audience:'Small business owners and startup teams',platforms:['instagram','facebook','x'],postIds:['p1','p2']},
 {id:'c2',name:'Brand Awareness',startDate:new Date().toISOString().slice(0,10),endDate:new Date(Date.now()+864e5*14).toISOString().slice(0,10),audience:'Technology enthusiasts and potential customers',platforms:['instagram','facebook'],postIds:['p3','p4']}
];
export const postStatuses=['Draft','Scheduled','Published'];
export const getPlatform=id=>platforms.find(p=>p.id===id)||{id,name:id,mark:'?',color:'#727b90'};
export function validatePost(p, action, now=new Date()){
  if(!p.caption?.trim())return 'Add a caption before saving.';
  if(!p.platforms?.length)return 'Select at least one account.';
  if(action==='Scheduled' && (!p.scheduledAt || Number.isNaN(new Date(p.scheduledAt).getTime()) || new Date(p.scheduledAt)<=now))return 'Choose a future date and time.';
  return '';
}
export function formatNumber(n){return Intl.NumberFormat('en',{notation:n>=10000?'compact':'standard',maximumFractionDigits:1}).format(n||0)}
export function dateLabel(iso){return iso?new Date(iso).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}):'Not scheduled'}
export function localDateTime(iso){if(!iso)return '';const d=new Date(iso);return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16)}
export const DEMO_KEY='rova-social-demo-v1';
export function readDemo(){
  try {const s=JSON.parse(localStorage.getItem(DEMO_KEY));if(s?.posts&&s?.accounts&&s?.messages)return {...s,campaigns:s.campaigns??initialCampaigns};}catch{}
  return {accounts:initialAccounts,posts:initialPosts,messages:initialMessages,analytics:initialAnalytics,campaigns:initialCampaigns};
}
export function saveDemo(state){localStorage.setItem(DEMO_KEY,JSON.stringify(state))}
