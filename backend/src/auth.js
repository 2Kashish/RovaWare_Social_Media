import { randomBytes, scrypt as scryptCb, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';
const scrypt=promisify(scryptCb);
export const hashToken=t=>createHash('sha256').update(t).digest('hex');
export async function hashPassword(password){
  const salt=randomBytes(16).toString('hex');
  return salt+':'+(await scrypt(password,salt,64)).toString('hex');
}
export async function verifyPassword(password,stored){
  if(!stored)return false;
  const [salt,expected]=stored.split(':');
  const actual=await scrypt(password,salt,64);
  return timingSafeEqual(actual,Buffer.from(expected,'hex'));
}
export const makeToken=()=>randomBytes(32).toString('hex');
export const cookieName='rova_session';
export function readToken(req){
  const token=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(cookieName+'='))?.slice(cookieName.length+1);
  return /^[a-f0-9]{64}$/.test(token||'')?token:null;
}
