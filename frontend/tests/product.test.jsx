/* @vitest-environment jsdom */
import React from 'react';
import {it,expect,beforeEach,afterEach} from 'vitest';
import {render,screen,fireEvent,cleanup,within,waitFor} from '@testing-library/react';
import App from '../src/App.jsx';
import {qualityScore,scheduleAlerts,filterPerformance,notificationItems} from '../src/productLogic';
import {createCampaignPDF} from '../src/report';
import {initialCampaigns,initialPosts} from '../src/store';
beforeEach(()=>localStorage.clear());afterEach(()=>{cleanup();delete document.documentElement.dataset.theme});
it('calculates content score without inventing results and updates the score in Composer',()=>{
 const p={caption:'Discover our service today! #RovaWare',platforms:['instagram'],media:[{type:'image/png'}]};expect(qualityScore(p).score).toBe(100);
 render(<App/>);fireEvent.click(screen.getByRole('button',{name:'Create post',exact:true}));fireEvent.change(screen.getByLabelText('Caption'),{target:{value:'Discover our service today! #RovaWare'}});expect(screen.getByText('Content Quality Score')).toBeTruthy();expect(screen.getByText('75',{exact:true})).toBeTruthy();
});
it('saves brand preferences, applies reusable hashtags and opens editable template',()=>{
 render(<App/>);fireEvent.click(screen.getByRole('button',{name:'Settings',exact:true}));fireEvent.change(screen.getByLabelText('Default hashtags'),{target:{value:'#QA #Social'}});fireEvent.click(screen.getByRole('button',{name:'Save Brand Kit'}));expect(JSON.parse(localStorage.getItem('rova-toolkit-v1')).brand.hashtags).toBe('#QA #Social');
 fireEvent.click(screen.getByRole('button',{name:'Templates',exact:true}));fireEvent.click(screen.getAllByRole('button',{name:'Use template'})[0]);expect(screen.getByLabelText('Caption').value).toContain('[product]');fireEvent.click(within(screen.getByRole('dialog')).getByRole('button',{name:'Brand Kit'}));fireEvent.click(screen.getByRole('button',{name:'Apply brand hashtags'}));expect(screen.getByLabelText('Caption').value).toContain('#QA #Social');
});
it('uploads media and reuses it in a post',async()=>{
 const {container}=render(<App/>);fireEvent.click(screen.getByRole('button',{name:'Media Library',exact:true}));const file=new File(['example'],'qa.png',{type:'image/png'});fireEvent.change(container.querySelector('input[type=file]'),{target:{files:[file]}});await screen.findByText('qa.png',{exact:true});fireEvent.click(screen.getByRole('button',{name:'Use in post'}));expect(screen.getAllByAltText('qa.png').length).toBeGreaterThan(0);
});
it('moves a draft through review and persists approval',()=>{
 render(<App/>);fireEvent.click(screen.getByRole('button',{name:'Approval Workflow'}));fireEvent.click(screen.getByRole('button',{name:'Submit for review'}));expect(screen.getByRole('button',{name:'Approve',exact:true})).toBeTruthy();fireEvent.click(screen.getByRole('button',{name:'Approve',exact:true}));expect(screen.getByRole('button',{name:'Schedule approved post'})).toBeTruthy();expect(JSON.parse(localStorage.getItem('rova-toolkit-v1')).reviews.p3.status).toBe('Approved');
});
it('detects overlapping schedules, opens in-app notifications and respects date filters',()=>{
 const t=new Date(Date.now()+60000*60*24).toISOString();const posts=[{id:'a',title:'A',status:'Scheduled',platforms:['x'],scheduledAt:t},{id:'b',title:'B',status:'Scheduled',platforms:['x'],scheduledAt:t}];expect(scheduleAlerts(posts).some(a=>a.kind==='Scheduling conflict')).toBe(true);
 expect(filterPerformance(initialPosts,{from:'2099-01-01'})).toHaveLength(0);
 render(<App/>);fireEvent.click(screen.getByRole('button',{name:'Open notifications'}));expect(screen.getByText('Notification Center',{selector:'h1'})).toBeTruthy();fireEvent.click(screen.getByRole('button',{name:'Mark all read'}));expect(JSON.parse(localStorage.getItem('rova-toolkit-v1')).dismissed.length).toBeGreaterThan(0);
});
it('generates an actual PDF from campaign records',()=>{const pdf=createCampaignPDF(initialCampaigns[0],initialPosts);const bytes=new Uint8Array(pdf.output('arraybuffer'));expect(new TextDecoder().decode(bytes.slice(0,5))).toBe('%PDF-');expect(bytes.length).toBeGreaterThan(1000)});
