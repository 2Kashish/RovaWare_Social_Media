/* @vitest-environment jsdom */
import React from 'react';
import {describe,it,expect,beforeEach,afterEach} from 'vitest';
import {render,screen,fireEvent,within,cleanup,waitFor} from '@testing-library/react';
import App from '../src/App.jsx';
import {getInsights,campaignSummary,rescheduleDate,dateKey,validateCampaign} from '../src/insights';
import {initialAnalytics,initialPosts} from '../src/store';
beforeEach(()=>localStorage.clear());afterEach(cleanup);
describe('signature features',()=>{
it('updates previews for multiple selected platforms and saves a draft',()=>{
render(<App/>);
fireEvent.click(screen.getByRole('button',{name:'Create post',exact:true}));
fireEvent.click(screen.getByRole('button',{name:'Facebook',exact:true}));
fireEvent.change(screen.getByLabelText('Caption'),{target:{value:'Preview sync test'}});
expect(within(screen.getByRole('region',{name:'Instagram preview'})).getByText(/Preview sync test/)).toBeTruthy();
expect(within(screen.getByRole('region',{name:'Facebook preview'})).getByText('Preview sync test')).toBeTruthy();
fireEvent.click(screen.getByRole('button',{name:'Save draft'}));
fireEvent.click(screen.getByRole('button',{name:'Content Studio',exact:true}));
expect(screen.getAllByText('Preview sync test',{exact:true}).length).toBeGreaterThan(0);
});
it('uses actual metric values in Copilot and opens an actionable draft',()=>{
 const insights=getInsights(initialAnalytics,initialPosts);
 expect(insights.find(i=>i.id==='top-channel').metric).toMatch(/%/);
 render(<App/>);fireEvent.click(screen.getByRole('button',{name:'Performance Copilot',exact:true}));fireEvent.click(screen.getByRole('button',{name:'Create follow-up draft'}));expect(screen.getByRole('dialog',{name:'Post composer'})).toBeTruthy();
});
it('creates campaign, links published post and displays measured summary',()=>{
 render(<App/>);fireEvent.click(screen.getByRole('button',{name:'Campaigns',exact:true}));fireEvent.click(screen.getByRole('button',{name:'New campaign'}));fireEvent.change(screen.getByLabelText('Campaign name'),{target:{value:'QA launch'}});fireEvent.change(screen.getByLabelText('Target audience'),{target:{value:'Small businesses'}});fireEvent.click(screen.getByRole('button',{name:'Instagram',exact:true}));fireEvent.click(screen.getByRole('checkbox',{name:/Build better digital experiences/}));fireEvent.click(screen.getByRole('button',{name:'Save campaign'}));const card=screen.getByRole('heading',{name:'QA launch'}).closest('article');expect(within(card).getByText('1/1 posts · 100%')).toBeTruthy();expect(within(card).getByText('9,240')).toBeTruthy();
});
it('calendar reschedule preserves local clock time, and week mode works',()=>{
 const original=new Date(2027,0,5,10,30);const newDate=new Date(2027,0,7);const changed=new Date(rescheduleDate(original.toISOString(),newDate));expect(dateKey(changed)).toEqual('2027-01-07');expect(changed.getHours()).toEqual(10);expect(changed.getMinutes()).toEqual(30);
 render(<App/>);fireEvent.click(screen.getByRole('button',{name:'Smart Calendar',exact:true}));fireEvent.click(screen.getByRole('button',{name:'Week',exact:true}));expect(screen.getByRole('button',{name:'Today',exact:true})).toBeTruthy();fireEvent.click(screen.getByRole('button',{name:'Next period'}));expect(screen.getAllByRole('group').filter(x=>/^\d{4}-\d{2}-\d{2}$/.test(x.getAttribute('aria-label')||'')).length).toEqual(7);
});
it('dragging a scheduled event updates date and persists it in demo storage',()=>{
 const now=new Date();const next=new Date(now.getFullYear(),now.getMonth(),now.getDate()+1,18,0);const target=new Date(next);target.setDate(target.getDate()+1);
 const sample={accounts:[],messages:[],analytics:{},campaigns:[],posts:[{id:'drag-1',title:'Drag test',caption:'Test',platforms:['instagram'],status:'Scheduled',scheduledAt:next.toISOString(),createdAt:now.toISOString(),media:[]}]};
 localStorage.setItem('rova-social-demo-v1',JSON.stringify(sample));render(<App/>);fireEvent.click(screen.getByRole('button',{name:'Smart Calendar',exact:true}));
 if(!screen.queryByRole('group',{name:dateKey(next)})){fireEvent.click(screen.getByRole('button',{name:'Next period'}))}
 if(!screen.queryByRole('group',{name:dateKey(target)})){fireEvent.click(screen.getByRole('button',{name:'Next period'}))}
 const source=within(screen.getByRole('group',{name:dateKey(next)})).getByRole('button',{name:'Drag test'});let value='';const dataTransfer={setData:(_k,v)=>value=v,getData:()=>value};fireEvent.dragStart(source,{dataTransfer});fireEvent.drop(screen.getByRole('group',{name:dateKey(target)}),{dataTransfer});
 const saved=JSON.parse(localStorage.getItem('rova-social-demo-v1')).posts[0];expect(dateKey(saved.scheduledAt)).toBe(dateKey(target));expect(new Date(saved.scheduledAt).getHours()).toBe(18);
});
it('validates campaigns and excludes scheduled posts from actual performance',()=>{expect(validateCampaign({name:'',platforms:[]})).toMatch(/name/);const summary=campaignSummary({name:'test',startDate:'2026-12-01',endDate:'2027-01-01',postIds:['p1','p2']},initialPosts);expect(summary.progress).toBe(50);expect(summary.metrics.views).toBe(9240)});
});
