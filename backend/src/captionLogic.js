import {getPlatform} from './seed.js';
export const weekdayNames=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
export const roles=['Manager','Editor','Reviewer','Viewer'];
export const emptyTeam={name:'RovaWare Technologies',members:[{id:'owner',name:'Workspace owner',email:'',role:'Owner',status:'Active'}],audit:[]};
export function generateCaptionOptions({topic,audience='',tone='Professional',goal='Awareness',platform='all',hashtags=''}) {
 const subject=String(topic||'').trim();if(!subject)return [];
 const target=String(audience||'').trim();
 const cta={Awareness:'Discover more about it.',Engagement:'What do you think? Tell us in the comments.',Traffic:'Explore the details and learn more.',Promotion:'Contact us to learn more about the offer.'}[goal]||'Learn more.';
 const intros={Professional:['Introducing','A closer look at','Here is what to know about'],Friendly:['Let’s talk about','Meet','Have you heard about'],Bold:['Meet the next idea:','Make room for','Take a closer look:'],Playful:['Guess what? It’s time for','Let’s explore','Here’s something to check out:'],Informative:['What you should know about','A quick introduction to','Understanding']}[tone]||['Introducing','A closer look at','Here is what to know about'];
 const tail=target?' | For '+target+'.':'';
 return intros.map((intro,i)=>{
 const text=[intro+' '+subject+'.'+tail,cta,hashtags.trim()].filter(Boolean).join(platform==='x'?' ':'\n\n');
 return {style:['Direct','Conversational','Educational'][i],caption:text,platform:platform==='all'?'All selected channels':getPlatform(platform).name};
 });
}
export function normalizeTiming(samples,platform='all'){
 const buckets=new Map();for(const p of samples||[]){if(platform!=='all'&&!(p.platforms||[p.platform]).includes(platform))continue;
 const time=new Date(p.publishedAt||p.scheduledAt);const views=Number(p.views)||0;if(!Number.isFinite(time.getTime())||views<=0)continue;
 const day=time.getDay(),hour=time.getHours(),key=day+'-'+hour;const old=buckets.get(key)||{day,hour,views:0,interactions:0,count:0};old.views+=views;old.interactions+=(Number(p.likes)||0)+(Number(p.comments)||0)+(Number(p.shares)||0);old.count++;buckets.set(key,old);
 }return [...buckets.values()].map(b=>({...b,rate:100*b.interactions/b.views})).sort((a,b)=>b.rate-a.rate||b.count-a.count);
}
export function getDemoTiming(now=new Date()){
 const specs=[['instagram',2,10,7.6],['instagram',4,18,8.3],['facebook',1,12,5.5],['facebook',3,17,7.1],['x',2,9,5.8],['x',5,16,6.4],['instagram',0,15,3.6],['facebook',6,11,3.4],['x',3,12,4.6]];
 return specs.flatMap(([platform,day,hour,rate],i)=>Array.from({length:3},(_,j)=>{
  let d=new Date(now); d.setDate(d.getDate()-((d.getDay()-day+7)%7)-7*(j+1));d.setHours(hour,0,0,0);
  const views=800+150*i+90*j;return {id:'timing-'+i+'-'+j,platform,publishedAt:d.toISOString(),views,likes:Math.round(views*rate/100*.8),comments:Math.round(views*rate/100*.13),shares:Math.round(views*rate/100*.07)};
 }));
}
export function nextTiming(day,hour,now=new Date()){
 const d=new Date(now);d.setHours(hour,0,0,0);let delta=(day-d.getDay()+7)%7;d.setDate(d.getDate()+delta);if(d<=now)d.setDate(d.getDate()+7);return d;
}
export function calculateROI(data={},metrics={}){
 const val=k=>data[k]!==''&&data[k]!==null&&data[k]!==undefined&&Number.isFinite(Number(data[k]))&&Number(data[k])>=0?Number(data[k]):null;
 const cap=val('budget'),spend=val('spend'),revenue=val('revenue'),conversions=val('conversions');
 const interactions=(Number(metrics.likes)||0)+(Number(metrics.comments)||0)+(Number(metrics.shares)||0);
 return {budget:cap,spend,revenue,conversions,interactions,roi:spend>0&&revenue!==null?(revenue-spend)/spend*100:null,cpe:spend!==null&&interactions>0?spend/interactions:null,cpa:spend!==null&&conversions>0?spend/conversions:null,budgetUse:cap>0&&spend!==null?spend/cap*100:null};
}
export const blankROI={currency:'INR',budget:'',spend:'',revenue:'',conversions:''};
export function money(v,currency='INR'){if(v===null||v===undefined)return '—';try{return new Intl.NumberFormat('en-IN',{style:'currency',currency,maximumFractionDigits:2}).format(v)}catch{return currency+' '+Number(v).toFixed(2)}}
