import {getPlatform,formatNumber} from './store';
export function engagementRate(item){const views=Number(item?.views)||0;return views>0?100*((Number(item.likes)||0)+(Number(item.comments)||0)+(Number(item.shares)||0))/views:null}
export function getInsights(analytics,posts,now=new Date()){
 const scored=(analytics?.byPlatform||[]).map(p=>({...p,rate:engagementRate(p)})).filter(p=>p.rate!==null).sort((a,b)=>b.rate-a.rate);
 const result=[];
 if(scored.length){const best=scored[0];result.push({id:'top-channel',kind:'Opportunity',title:'Build on '+getPlatform(best.id).name,metric:best.rate.toFixed(1)+'%',detail:'Interactions per 100 views, the highest measured among your channels. Try a follow-up post that uses a similar content format.',action:'Create follow-up draft',page:'Posts',platform:best.id});}
 if(scored.length>1){const weak=scored.at(-1);result.push({id:'weak-channel',kind:'Experiment',title:'Test a stronger call to action on '+getPlatform(weak.id).name,metric:weak.rate.toFixed(1)+'%',detail:'Lowest measured interactions per 100 views. Try a question or clear next step and compare the next posts.',action:'Draft an experiment',page:'Posts',platform:weak.id});}
 const published=posts.filter(p=>p.status==='Published'&&Number(p.views)>0).sort((a,b)=>engagementRate(b)-engagementRate(a));
 if(published.length){const top=published[0];result.push({id:'top-post',kind:'Reuse',title:'Repurpose “'+(top.title||top.caption.slice(0,40))+'”',metric:formatNumber(top.views)+' views',detail:'Highest measured interaction rate among published posts ('+engagementRate(top).toFixed(1)+'%). Adapt the idea for another format.',action:'Make a follow-up',page:'Posts',post:top});}
 const future=posts.filter(p=>p.status==='Scheduled'&&new Date(p.scheduledAt)>now&&new Date(p.scheduledAt)<new Date(now.getTime()+7*864e5));
 const distinct=new Set(future.map(p=>new Date(p.scheduledAt).toDateString())).size;
 result.push({id:'schedule',kind:'Planning',title:distinct<3?'Fill gaps in the next 7 days':'Keep the publishing plan balanced',metric:distinct+'/7 days',detail:future.length+' upcoming post'+(future.length===1?'':'s')+' across '+distinct+' day'+(distinct===1?'':'s')+'. Review the gaps and choose a time based on your own audience data.',action:'Open Smart Calendar',page:'Calendar'});
 if(!scored.length)result.unshift({id:'no-data',kind:'Data needed',title:'Connect and measure your first campaign',metric:'No view data',detail:'Recommendations need measured performance. Publish an authorized test post and retrieve analytics once available.',action:'Manage accounts',page:'Accounts'});
 return result;
}
export function dateKey(d){const x=new Date(d);return [x.getFullYear(),String(x.getMonth()+1).padStart(2,'0'),String(x.getDate()).padStart(2,'0')].join('-')}
export function rescheduleDate(original,target){let date=new Date(original);const next=new Date(target);if(Number.isNaN(date.getTime())||Number.isNaN(next.getTime()))return null;next.setHours(date.getHours(),date.getMinutes(),0,0);return next.toISOString()}
export function campaignSummary(c,posts,now=new Date()){
 const linked=posts.filter(p=>(c.postIds||[]).includes(p.id));const published=linked.filter(p=>p.status==='Published');const scheduled=linked.filter(p=>p.status==='Scheduled');const metrics=['likes','comments','shares','views'].reduce((a,k)=>({...a,[k]:published.reduce((sum,p)=>sum+(Number(p[k])||0),0)}),{});
 const today=dateKey(now);const status=today<c.startDate?'Upcoming':today>c.endDate?'Ended':'Active';let progress=linked.length?Math.round(100*published.length/linked.length):0;
 return {linked,published,scheduled,metrics,progress,status};
}
export function validateCampaign(c){if(!c.name?.trim())return 'Enter a campaign name.';if(!c.startDate||!c.endDate||c.endDate<c.startDate)return 'Choose a valid start and end date.';if(!c.platforms?.length)return 'Choose at least one platform.';return ''}
