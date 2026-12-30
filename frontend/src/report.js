import {jsPDF} from 'jspdf';
import {campaignSummary,engagementRate} from './insights';
import {getPlatform} from './store';
import {calculateROI,money} from './advancedLogic';
function textSafe(s){return String(s??'').replace(/[\u0000-\u001f]/g,' ').replace(/[–—]/g,'-').replace(/[“”]/g,'"').replace(/[‘’]/g,"'")}
export function createCampaignPDF(c,posts,{demoMode=true,brandName='RovaWare Technologies',financials}={}){
 const pdf=new jsPDF(),s=campaignSummary(c,posts),W=210;let y=18;
 const line=(t,size=11,color=[39,48,70])=>{pdf.setFontSize(size);pdf.setTextColor(...color);const lines=pdf.splitTextToSize(textSafe(t),176);for(const l of lines){if(y>280){pdf.addPage();y=18}pdf.text(l,17,y);y+=size*.48+3}};
 pdf.setFillColor(34,35,62);pdf.rect(0,0,W,48,'F');pdf.setTextColor(255);pdf.setFontSize(12);pdf.text(textSafe(brandName).slice(0,72),17,15);pdf.setFontSize(22);pdf.text('Campaign performance report',17,28);pdf.setFontSize(10);pdf.text(demoMode?'DEMO DATA - Not real social performance':'Reported platform data',17,39);y=61;
 line(c.name,19);line(c.startDate+' to '+c.endDate+' | '+s.status);
 line('Audience: '+(c.audience||'Not specified'));line('Channels: '+c.platforms.map(id=>getPlatform(id).name).join(', '));y+=5;
 line('Publishing progress: '+s.published.length+'/'+s.linked.length+' ('+s.progress+'%)',14);pdf.setFillColor(232,230,245);pdf.roundedRect(17,y,176,5,2,2,'F');if(s.progress){pdf.setFillColor(101,83,220);pdf.roundedRect(17,y,176*s.progress/100,5,2,2,'F')}y+=14;
 line('Performance totals (published posts only)',14);line('Views: '+s.metrics.views+' | Likes: '+s.metrics.likes+' | Comments: '+s.metrics.comments+' | Shares: '+s.metrics.shares);y+=5;
 line('Associated posts',14);if(!s.linked.length)line('No associated posts.');for(const p of s.linked)line(p.status+' - '+(p.title||p.caption.slice(0,60))+' | Views: '+(p.views||0),10);
 if(financials){const r=calculateROI(financials,s.metrics);y+=5;line('Campaign ROI (manually entered financials)',14);line('Spend: '+(r.spend===null?'Not entered':financials.currency+' '+r.spend.toFixed(2))+' | Revenue: '+(r.revenue===null?'Not entered':financials.currency+' '+r.revenue.toFixed(2))+' | ROI: '+(r.roi===null?'Not available':r.roi.toFixed(1)+'%'));line('Conversions: '+(r.conversions??'Not entered')+' | Cost per engagement: '+(r.cpe===null?'Not available':financials.currency+' '+r.cpe.toFixed(2)));}y+=5;line('Suggested next steps',14);if(s.scheduled.length)line('Review and confirm the '+s.scheduled.length+' scheduled post(s).');if(s.published.length){const best=s.published.filter(p=>p.views>0).sort((a,b)=>engagementRate(b)-engagementRate(a))[0];if(best)line('Test a follow-up to '+best.title+' (interaction rate '+engagementRate(best).toFixed(1)+'%).');}else line('Publish and measure an authorized post before evaluating performance.');line('Metrics and suggestions are based on linked post records. No results are guaranteed.',9,[102,110,130]);return pdf;
}
export function downloadCampaignPDF(c,posts,options){createCampaignPDF(c,posts,options).save((c.name||'campaign').replace(/[^a-z0-9]+/gi,'-').toLowerCase()+'-report.pdf')}
