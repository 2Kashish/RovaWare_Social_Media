/* @vitest-environment jsdom */
import React from 'react';
import {describe,it,expect,beforeEach,afterEach} from 'vitest';
import {render,screen,fireEvent,within,cleanup,waitFor} from '@testing-library/react';
import App from '../src/App.jsx';
beforeEach(()=>localStorage.clear());afterEach(cleanup);
describe('frontend demo workflows',()=>{
it('creates a draft, edits, schedules, opens calendar, deletes',async()=>{
render(<App/>);
fireEvent.click(screen.getByRole('button',{name:'Create post',exact:true}));
fireEvent.change(screen.getByLabelText(/Post title/),{target:{value:'QA test post'}});
fireEvent.change(screen.getByLabelText('Caption'),{target:{value:'A test caption'}});
fireEvent.click(screen.getByRole('button',{name:'Save draft'}));
fireEvent.click(screen.getByRole('button',{name:'Content Studio',exact:true}));
expect(screen.getByText('QA test post').textContent).toBe('QA test post');
let row=screen.getByText('QA test post').closest('tr');fireEvent.click(within(row).getByTitle('Edit post'));
fireEvent.change(screen.getByLabelText('Caption'),{target:{value:'Updated caption'}});
const future=new Date(Date.now()+86400000*10);const local=new Date(future.getTime()-future.getTimezoneOffset()*60000).toISOString().slice(0,16);
fireEvent.change(screen.getByLabelText('Schedule date and time'),{target:{value:local}});
fireEvent.click(screen.getByRole('button',{name:'Schedule',exact:true}));
await waitFor(()=>expect(screen.getByText('Updated caption').textContent).toBe('Updated caption'));
row=screen.getByText('QA test post').closest('tr');expect(within(row).getByText('Scheduled').textContent).toBe('Scheduled');
fireEvent.click(screen.getByRole('button',{name:'Smart Calendar',exact:true}));expect(screen.getAllByText('QA test post').length).toBeGreaterThan(0);
fireEvent.click(screen.getByRole('button',{name:'Content Studio',exact:true}));
fireEvent.click(within(screen.getByText('QA test post').closest('tr')).getByTitle('Delete post'));
fireEvent.click(within(screen.getByRole('dialog')).getByRole('button',{name:'Delete post'}));
expect(screen.queryByText('QA test post')).toBeNull();
});
it('reads and replies, connects account, and shows analytics',()=>{
render(<App/>);
fireEvent.click(screen.getByRole('button',{name:/^Inbox/}));
fireEvent.click(screen.getByRole('button',{name:/Aditi Sharma/}));
fireEvent.change(screen.getByPlaceholderText('Write a reply…'),{target:{value:'Thank you!'}});
fireEvent.click(screen.getByRole('button',{name:'Reply',exact:true}));
expect(screen.getByText('Thank you!').textContent).toContain('Thank you!');
fireEvent.click(screen.getByRole('button',{name:'Accounts',exact:true}));
fireEvent.click(screen.getAllByRole('button',{name:'Connect account'})[0]);
expect(screen.getAllByRole('button',{name:'Disconnect',exact:true}).length).toBe(4);
fireEvent.click(screen.getByRole('button',{name:'Performance Copilot',exact:true}));
expect(screen.getByText('Performance by platform')).toBeTruthy();
});
});
