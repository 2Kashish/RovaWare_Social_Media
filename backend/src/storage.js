import { MongoClient } from 'mongodb';
import { mkdir, readFile, writeFile, rename, readdir, unlink } from 'node:fs/promises';
import { join } from 'node:path';
import { createHash, randomUUID } from 'node:crypto';

const key = id => createHash('sha256').update(id).digest('hex');
export async function openStorage({mongoUri, dbName='rovaware', dataDir}){
  if(mongoUri){
    const client = new MongoClient(mongoUri, {serverSelectionTimeoutMS:8000});
    await client.connect();
    const db = client.db(dbName);
    const users=db.collection('workspaces'), sessions=db.collection('sessions'), media=db.collection('media');
    await sessions.createIndex({expiresAt:1},{expireAfterSeconds:0});
    return {mode:'mongodb',
      async getUser(id){return users.findOne({_id:id})},
      async createUser(user){try{await users.insertOne(user);return true}catch(e){if(e.code===11000)return false;throw e}},
      async putUser(user){await users.replaceOne({_id:user._id},user)},
      async listUsers(){return users.find({}).toArray()},
      async putSession(s){await sessions.insertOne({...s,expiresAt:new Date(s.expiresAt)})},
      async getSession(id){return sessions.findOne({_id:id,expiresAt:{$gt:new Date()}})},
      async deleteSession(id){await sessions.deleteOne({_id:id})},
      async putMedia(m){await media.insertOne({...m,buffer:Buffer.from(m.buffer)})},
      async getMedia(id,owner){const m=await media.findOne({_id:id,owner});return m?{...m,buffer:Buffer.from(Buffer.isBuffer(m.buffer)?m.buffer:m.buffer.value())}:null},
      async close(){await client.close()}
    };
  }
  // Local persistent development fallback. Each record has its own atomic file.
  for(const dir of ['users','sessions','media'])await mkdir(join(dataDir,dir),{recursive:true,mode:0o700});
  const file=(kind,id)=>join(dataDir,kind,key(id)+'.json');
  const read=async(kind,id)=>{try{return JSON.parse(await readFile(file(kind,id),'utf8'))}catch(e){if(e.code==='ENOENT')return null;throw e}};
  const write=async(kind,id,value)=>{const dest=file(kind,id),tmp=dest+'.'+randomUUID()+'.tmp';await writeFile(tmp,JSON.stringify(value),{mode:0o600});await rename(tmp,dest)};
  return {mode:'local-file',
    getUser:id=>read('users',id),
    async createUser(user){if(await read('users',user._id))return false;await write('users',user._id,user);return true},
    putUser:user=>write('users',user._id,user),
    async listUsers(){return Promise.all((await readdir(join(dataDir,'users'))).filter(x=>x.endsWith('.json')).map(async x=>JSON.parse(await readFile(join(dataDir,'users',x),'utf8'))))},
    putSession:s=>write('sessions',s._id,s),
    async getSession(id){const s=await read('sessions',id);if(s&&new Date(s.expiresAt)>new Date())return s;if(s)await this.deleteSession(id);return null},
    async deleteSession(id){await unlink(file('sessions',id)).catch(e=>{if(e.code!=='ENOENT')throw e})},
    putMedia:m=>write('media',m._id,{...m,buffer:Buffer.from(m.buffer).toString('base64')}),
    async getMedia(id,owner){const m=await read('media',id);return m?.owner===owner?{...m,buffer:Buffer.from(m.buffer,'base64')}:null},
    async close(){}
  };
}
