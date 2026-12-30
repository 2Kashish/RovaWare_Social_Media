// @vitest-environment jsdom
import React from 'react';
import {test,expect,vi} from 'vitest';
import {render,screen,waitFor,cleanup,configure} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

// Real HTTP API test from React's login screen and content composer.
// The cookie jar below models browser-managed cookies for Node fetch in jsdom.
test('React registers, saves a draft over HTTP, signs out and reloads it in a new session',async()=>{
 configure({asyncUtilTimeout:6000});
 const {openStorage}=await import('../../backend/src/storage.js');
 const {createApp}=await import('../../backend/src/app.js');
 const dir=await mkdtemp(join(tmpdir(),'rova-react-api-'));
 const storage=await openStorage({dataDir:dir});
 const {app}=createApp({storage});
 const server=app.listen(0,'127.0.0.1');
 await new Promise(r=>server.once('listening',r));
 const base='http://127.0.0.1:'+server.address().port+'/api';
 const native=globalThis.fetch;
 let cookie='';
 vi.stubEnv('VITE_API_BASE_URL',base);
 vi.stubGlobal('fetch',async(url,init)=>{
  const r=await native(url,{...init,headers:{...(init?.headers||{}),...(cookie?{Cookie:cookie}:{})}});
  const received=r.headers.get('set-cookie');if(received)cookie=received.split(';')[0];return r;
 });
 try{
  const {default:AuthGate}=await import('../src/AuthGate.jsx');
  const user=userEvent.setup();
  render(<AuthGate/>);
  await user.click(await screen.findByRole('button',{name:'New here? Create account'}));
  await user.type(screen.getByLabelText('Name'),'React Test');
  await user.type(screen.getByLabelText('Email'),'react@example.test');
  await user.type(screen.getByLabelText('Password'),'test-password-2026');
  await user.click(screen.getByRole('button',{name:'Create account',exact:true}));
  await screen.findByText('Connected backend · Social sandbox.');
  await screen.findByText('Build better digital experiences',{exact:true});
  await user.click(screen.getByRole('button',{name:'Create post',exact:true}));
  await user.type(screen.getByLabelText(/Post title/),'HTTP persisted draft');
  await user.type(screen.getByLabelText('Caption',{exact:true}),'React is wired to the backend.');
  await user.click(screen.getByRole('button',{name:'Save draft'}));
  await waitFor(()=>expect(screen.queryByRole('dialog',{name:'Post composer'})).toBeNull(),{timeout:6000});
  await user.click(screen.getByRole('button',{name:'Content Studio',exact:true}));
  await screen.findByText('HTTP persisted draft');
  await user.click(screen.getByRole('button',{name:'Sign out'}));
  await screen.findByRole('heading',{name:'Welcome back'});
  cookie='';cleanup();
  render(<AuthGate/>);
  await screen.findByRole('heading',{name:'Welcome back'});
  await user.type(screen.getByLabelText('Email'),'react@example.test');
  await user.type(screen.getByLabelText('Password'),'test-password-2026');
  await user.click(screen.getByRole('button',{name:'Sign in',exact:true}));
  await screen.findByText('Connected backend · Social sandbox.');
  await screen.findByText('Build better digital experiences',{exact:true});
  await user.click(screen.getByRole('button',{name:'Content Studio',exact:true}));
  await screen.findByText('HTTP persisted draft');
 }finally{
  cleanup();vi.unstubAllGlobals();vi.unstubAllEnvs();
  await new Promise(r=>server.close(r));await storage.close();await rm(dir,{recursive:true,force:true});
 }
},40000);
