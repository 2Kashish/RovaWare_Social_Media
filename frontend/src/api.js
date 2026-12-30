const BASE = (import.meta.env.VITE_API_BASE_URL ?? (import.meta.env.MODE==='test'?'':'/api')).replace(/\/$/,'');
export const demoMode = !BASE;
async function request(path,{method='GET',body,signal}={}){
  const form=body instanceof FormData;
  const response=await fetch(BASE+path,{method,credentials:'include',headers:body&&!form?{'Content-Type':'application/json'}:{},body:body?(form?body:JSON.stringify(body)):undefined,signal});
  const payload=await response.json().catch(()=>null);
  if(!response.ok)throw new Error(payload?.message||'Request failed ('+response.status+')');
  return payload?.data??payload;
}
export const api={
  session:()=>request('/auth/session'),
  login:body=>request('/auth/login',{method:'POST',body}),
  register:body=>request('/auth/register',{method:'POST',body}),
  logout:()=>request('/auth/logout',{method:'POST'}),
  toolkit:()=>request('/toolkit'),
  saveToolkit:body=>request('/toolkit',{method:'PUT',body}),
  load:async()=>{const [accounts,posts,messages,analytics]=await Promise.all([request('/accounts'),request('/posts'),request('/messages'),request('/analytics')]);let campaigns=[],campaignsAvailable=true;try{campaigns=await request('/campaigns')}catch{campaignsAvailable=false}return {accounts,posts,messages,analytics,campaigns,campaignsAvailable}},
  create:p=>request('/posts',{method:'POST',body:p}),
  update:(id,p)=>request('/posts/'+encodeURIComponent(id),{method:'PATCH',body:p}),
  remove:id=>request('/posts/'+encodeURIComponent(id),{method:'DELETE'}),
  connect:id=>request('/accounts/'+encodeURIComponent(id)+'/connect',{method:'POST'}),
  disconnect:id=>request('/accounts/'+encodeURIComponent(id),{method:'DELETE'}),
  reply:(id,text)=>request('/messages/'+encodeURIComponent(id)+'/reply',{method:'POST',body:{text}}),
  read:id=>request('/messages/'+encodeURIComponent(id)+'/read',{method:'PATCH'}),
  generateCaptions:p=>request('/captions/generate',{method:'POST',body:p}),
  createCampaign:c=>request('/campaigns',{method:'POST',body:c}),
  updateCampaign:(id,c)=>request('/campaigns/'+encodeURIComponent(id),{method:'PATCH',body:c}),
  deleteCampaign:id=>request('/campaigns/'+encodeURIComponent(id),{method:'DELETE'}),
  upload:async file=>{const form=new FormData();form.append('file',file);return request('/media',{method:'POST',body:form})},
};
