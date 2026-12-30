import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openStorage} from '../src/storage.js';
import {createApp} from '../src/app.js';

test('authenticated API, persistent records, isolation, media, sandbox scheduler and restart',async t=>{
 const dir=await mkdtemp(join(tmpdir(),'rova-api-'));
 let storage,server,origin,tick;
 async function start(){
  storage=await openStorage({dataDir:dir,mongoUri:process.env.TEST_MONGODB_URI,dbName:'rovaware_test_'+Date.now()});
  const a=createApp({storage});tick=a.tick;server=a.app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));origin='http://127.0.0.1:'+server.address().port;
 }
 async function stop(){await new Promise(r=>server.close(r));await storage.close()}
 await start();t.after(async()=>{await stop();await rm(dir,{recursive:true,force:true})});
 async function req(path,{method='GET',body,cookie,status=200,headers={}}={}){
  const r=await fetch(origin+'/api'+path,{method,headers:{...headers,...(body&&! (body instanceof FormData)?{'Content-Type':'application/json'}:{}),...(cookie?{Cookie:cookie}:{})},body:body instanceof FormData?body:body?JSON.stringify(body):undefined});assert.equal(r.status,status,path+' '+method);
  return {res:r,value:status===204?null:await r.json()};
 }
 const health=await req('/health');assert.equal(health.value.data.socialMode,'sandbox');
 await req('/posts',{status:401});
 await req('/auth/register',{method:'POST',body:{name:'Test',email:'wrong',password:'abc'},status:400});
 const register=await req('/auth/register',{method:'POST',body:{name:'Kashish Test',email:'kashish@example.test',password:'Test-pass-2026'},status:201});
 const cookie=register.res.headers.get('set-cookie').split(';')[0];
 assert.match(register.res.headers.get('set-cookie'),/HttpOnly/);
 await req('/auth/login',{method:'POST',body:{email:'kashish@example.test',password:'badpassword'},status:401});
 await req('/auth/register',{method:'POST',body:{name:'Test',email:'kashish@example.test',password:'Test-pass-2026'},status:409});
 const accounts=(await req('/accounts',{cookie})).value.data;assert.equal(accounts.length,5);
 const draft={caption:'Integration draft',title:'Launch',platforms:['instagram','facebook'],media:[],status:'Draft'};
 const p=(await req('/posts',{cookie,method:'POST',body:draft,status:201})).value.data;assert.equal(p.caption,draft.caption);
 await req('/posts/'+p.id,{cookie,method:'PATCH',body:{caption:'Updated draft'}});
 const invalid=await req('/posts',{cookie,method:'POST',body:{...draft,status:'Scheduled',scheduledAt:'2020-01-01T00:00:00Z'},status:400});
 await req('/posts',{cookie,method:'POST',body:{...draft,status:'Published'},status:400});
 await req('/posts',{cookie,method:'POST',body:{...draft,media:[{id:'foreign'}]},status:400});
 await req('/campaigns',{cookie,method:'POST',body:{name:'Launch',startDate:'2026-12-30',endDate:'2027-01-08',audience:'Test',platforms:['instagram'],postIds:[p.id]},status:201});
 const reply=await req('/messages/m1/reply',{cookie,method:'POST',body:{text:'Thank you'},status:201});assert.equal(reply.value.data.sandbox,true);
 await req('/messages/m1/read',{cookie,method:'PATCH'});
 const analytics=await req('/analytics',{cookie});assert.equal(analytics.value.data.sandbox,true);assert.ok(analytics.value.data.timingSamples.length>0);
 const captions=await req('/captions/generate',{cookie,method:'POST',body:{topic:'Launch',tone:'Friendly',platform:'instagram'}});assert.equal(captions.value.data.length,3);
 await req('/toolkit',{cookie,method:'PUT',body:{brand:{name:'Test'}}});
 const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aH9sAAAAASUVORK5CYII=','base64');
 const form=new FormData();form.append('file',new Blob([png],{type:'image/png'}),'test.png');
 const media=(await req('/media',{cookie,method:'POST',body:form,status:201})).value.data;
 const file=await fetch(origin+media.url,{headers:{Cookie:cookie}});assert.equal(file.status,200);assert.deepEqual(Buffer.from(await file.arrayBuffer()),png);
 const otherReg=await req('/auth/register',{method:'POST',body:{name:'Other',email:'other@example.test',password:'Other-pass-2026'},status:201});const other=otherReg.res.headers.get('set-cookie').split(';')[0];
 const otherPosts=(await req('/posts',{cookie:other})).value.data;assert.ok(!otherPosts.some(x=>x.id===p.id));
 await req('/posts/'+p.id,{cookie:other,method:'DELETE',status:404});
 assert.equal((await fetch(origin+media.url,{headers:{Cookie:other}})).status,404);
 await req('/posts',{cookie,method:'POST',body:draft,headers:{Origin:'https://untrusted.example'},status:403});
 const future=new Date(Date.now()+900).toISOString();
 await req('/posts/'+p.id,{cookie,method:'PATCH',body:{status:'Scheduled',scheduledAt:future,media:[media]}});
 await new Promise(r=>setTimeout(r,1100));await tick();await tick();
 const post=(await req('/posts',{cookie})).value.data.find(x=>x.id===p.id);assert.equal(post.status,'Published');assert.equal(post.sandbox,true);assert.equal(post.caption,'Updated draft');
 const events=(await req('/publication-events',{cookie})).value.data.filter(e=>e.postId===p.id);assert.equal(events.length,1);assert.match(events[0].reason,/No external post sent/);
 const pending=(await req('/posts',{cookie,method:'POST',body:{...draft,status:'Pending',publishIntent:'PublishNow'},status:201})).value.data;
 await req('/accounts/instagram',{cookie,method:'DELETE',status:204});await tick();
 assert.equal((await req('/posts',{cookie})).value.data.find(x=>x.id===pending.id).status,'Failed');
 await req('/accounts/instagram/connect',{cookie,method:'POST'});
 if(!process.env.TEST_MONGODB_URI){await stop();await start()}
 const login=await req('/auth/login',{method:'POST',body:{email:'kashish@example.test',password:'Test-pass-2026'}});
 const fresh=login.res.headers.get('set-cookie').split(';')[0];
 assert.ok((await req('/posts',{cookie:fresh})).value.data.some(x=>x.id===p.id&&x.status==='Published'));
 assert.equal((await req('/toolkit',{cookie:fresh})).value.data.brand.name,'Test');
 await req('/posts/'+p.id,{cookie:fresh,method:'DELETE',status:204});
 assert.ok(!(await req('/campaigns',{cookie:fresh})).value.data.some(c=>c.postIds.includes(p.id)));
 await req('/auth/logout',{cookie:fresh,method:'POST'});await req('/posts',{cookie:fresh,status:401});
});
