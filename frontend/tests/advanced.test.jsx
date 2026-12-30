/* @vitest-environment jsdom */
import React from 'react';
import {it,expect,beforeEach,afterEach} from 'vitest';
import {render,screen,fireEvent,cleanup,within} from '@testing-library/react';
import App from '../src/App.jsx';
import {generateCaptionOptions,normalizeTiming,nextTiming,calculateROI} from '../src/advancedLogic';
beforeEach(()=>localStorage.clear());afterEach(()=>{cleanup();delete document.documentElement.dataset.theme});
it('generates template-based caption options and inserts a selected caption',()=>{
 expect(generateCaptionOptions({topic:'Launch',tone:'Friendly',goal:'Engagement'})).toHaveLength(3);
 render(<App/>);fireEvent.click(screen.getByRole('button',{name:'Create post',exact:true}));fireEvent.click(screen.getByRole('button',{name:/Caption Assistant/}));fireEvent.change(screen.getByLabelText('Caption topic'),{target:{value:'New dashboard'}});fireEvent.click(screen.getByRole('button',{name:'Generate captions'}));expect(screen.getAllByRole('button',{name:'Use caption'})).toHaveLength(3);fireEvent.click(screen.getAllByRole('button',{name:'Use caption'})[0]);expect(screen.getByLabelText('Caption').value).toContain('New dashboard');
});
it('calculates weighted timing rates and pre-fills a future schedule',()=>{
 const d=new Date(2026,11,29,10,0);const b=normalizeTiming([{publishedAt:d,views:100,likes:10},{publishedAt:d,views:300,likes:15}]);expect(b[0].rate).toBe(6.25);expect(b[0].count).toBe(2);expect(nextTiming(d.getDay(),d.getHours(),d).getTime()).toBeGreaterThan(d.getTime());
 render(<App/>);fireEvent.click(screen.getByRole('button',{name:'Smart Calendar',exact:true}));expect(screen.getByRole('heading',{name:'Best Time to Post'})).toBeTruthy();fireEvent.click(screen.getAllByRole('button',{name:'Use this time'})[0]);expect(new Date(screen.getByLabelText('Schedule date and time').value).getTime()).toBeGreaterThan(Date.now());
});
it('creates a simulated teammate invitation and changes role locally',()=>{
 render(<App/>);fireEvent.click(screen.getByRole('button',{name:'Team Workspace',exact:true}));fireEvent.change(screen.getByLabelText('Member name'),{target:{value:'Test Reviewer'}});fireEvent.change(screen.getByLabelText('Member email'),{target:{value:'reviewer@example.com'}});fireEvent.change(screen.getByLabelText('Member role'),{target:{value:'Reviewer'}});fireEvent.click(screen.getByRole('button',{name:'Add demo invitation'}));expect(screen.getByText('reviewer@example.com')).toBeTruthy();fireEvent.change(screen.getByLabelText('Change role for Test Reviewer'),{target:{value:'Manager'}});const state=JSON.parse(localStorage.getItem('rova-toolkit-v1'));expect(state.team.members[1].role).toBe('Manager');expect(state.team.audit.length).toBe(2);
});
it('calculates ROI safely and saves campaign financial inputs',()=>{
 expect(calculateROI({spend:100,revenue:180,conversions:4},{likes:10,comments:5,shares:5}).roi).toBe(80);
 expect(calculateROI({spend:0,revenue:100}).roi).toBeNull();
 render(<App/>);fireEvent.click(screen.getByRole('button',{name:'Campaigns',exact:true}));const card=screen.getByRole('heading',{name:'New Product Launch'}).closest('article');fireEvent.click(within(card).getByRole('button',{name:'Edit financials'}));fireEvent.change(within(card).getByLabelText('Actual spend'),{target:{value:'1000'}});fireEvent.change(within(card).getByLabelText('Attributed revenue'),{target:{value:'1500'}});fireEvent.change(within(card).getByLabelText('Conversions'),{target:{value:'10'}});fireEvent.click(within(card).getByRole('button',{name:'Save financials'}));expect(within(card).getByText('50.0%')).toBeTruthy();expect(JSON.parse(localStorage.getItem('rova-toolkit-v1')).roi.c1.spend).toBe('1000');
});
