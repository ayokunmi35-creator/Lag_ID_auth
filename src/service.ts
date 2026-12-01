import * as Crypto from 'expo-crypto';
import {allowedFields,ascii,fromHex,hex,hmac,offlineResponse,parseRequest} from './protocol';
import type {Profile,Session,Request} from './model';
export let BASE=(process.env.EXPO_PUBLIC_API_URL||'').replace(/\/$/,'');
export function setBackendOrigin(value:string){const v=value.trim().replace(/\/$/,'');const u=new URL(v);if(u.protocol!=='https:'||u.origin!==v||u.username||u.password)throw new Error('Enter an exact HTTPS backend origin, without a path.');BASE=v;return v;}
const host=process.env.EXPO_PUBLIC_AUTH_HOST;
export const scanId=(v:string)=>parseRequest(v,host);
const digest=async (bytes:Uint8Array)=>new Uint8Array(await Crypto.digest(Crypto.CryptoDigestAlgorithm.SHA256,new Uint8Array(bytes)));
async function call(path:string,token?:string,body?:unknown):Promise<unknown>{
  const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),12000);
  try{if(!BASE)throw new Error('Set EXPO_PUBLIC_API_URL in .env and restart Metro.');if(!/^https:\/\//i.test(BASE)&&!/^http:\/\/(127\.0\.0\.1|localhost|10\.0\.2\.2)(:\d+)?$/i.test(BASE))throw new Error('Use HTTPS or an ADB/emulator loopback address.');const r=await fetch(BASE+path,{method:body===undefined?'GET':'POST',headers:{Accept:'application/json',...(body!==undefined?{'Content-Type':'application/json'}:{}),...(token?{Authorization:'Bearer '+token}:{})},body:body===undefined?undefined:JSON.stringify(body),signal:controller.signal});
    if(!r.ok)throw new Error(`Backend request failed (${r.status}). Check your connection or request.`);return await r.json();
  }finally{clearTimeout(timeout)}
}
const object=(v:unknown):Record<string,unknown>=>{if(!v||typeof v!=='object'||Array.isArray(v))throw new Error('Invalid backend response.');return v as Record<string,unknown>};
function str(v:unknown,max=256):string {if(typeof v!=='string'||v.length>max)throw new Error('Invalid backend response.');return v;}
function profile(raw:unknown,id:string):Profile {const p=object(raw);const lag_id=str(p.lag_id,40);if(lag_id!==id||p.verification_status!==true)throw new Error('This sandbox LagID is not verified.');return {lag_id,first_name:str(p.first_name,80),middle_name:p.middle_name==null?null:str(p.middle_name,80),last_name:str(p.last_name,80),date_of_birth:str(p.date_of_birth,40),phone_number:str(p.phone_number,40),email:str(p.email,254),verification_status:true};}
// Only existing server-provisioned accounts can sign in. No registration endpoint.
export async function signIn(lagId:string,code:string):Promise<Session>{
  const id=lagId.trim().toUpperCase(), sign_in_code=code.trim().toLowerCase();
  if(!/^LAG[0-9]+$/.test(id)||id.length>40)throw new Error('Enter a valid LagID.');
  if(!/^[a-f0-9]{64}$/.test(sign_in_code))throw new Error('Enter the 64-character sign-in code issued by your backend.');
  const s=object(await call('/api/auth/sign-in',undefined,{lag_id:id,sign_in_code}));
  const on=str(s.online_key,64),off=str(s.offline_key,64);fromHex(on);fromHex(off);
  const token=str(s.token,512),device_id=str(s.device_id,80);
  if(!token||!device_id||on===off)throw new Error('Invalid device credentials.');
  return {profile:profile(s.profile,id),device_id,token,online_key:on,offline_key:off};
}
function request(raw:unknown,id:string):Request {const r=object(raw);if(r.id!==id||!['login','profile'].includes(String(r.scope))||!['PENDING','APPROVED','DENIED','COMPLETED','EXPIRED'].includes(String(r.status))||!Array.isArray(r.attributes)||r.attributes.some(x=>!allowedFields.includes(x as typeof allowedFields[number]))||(r.scope==='login'&&r.attributes.length!==0))throw new Error('Invalid or unsupported request.');const expires_at=str(r.expires_at,50);if(!Number.isFinite(Date.parse(expires_at)))throw new Error('Invalid request expiry.');return {id,reference:str(r.reference,80),client:str(r.client,100),purpose:str(r.purpose,180),scope:r.scope as Request['scope'],status:r.status as Request['status'],attributes:r.attributes as Request['attributes'],expires_at};}
export async function getRequest(id:string,s:Session):Promise<Request>{if(!/^[0-9a-f]{48}$/.test(id))throw new Error('Invalid request reference.');const raw=await call('/api/consent/requests/'+id,s.token);const r=request(raw,id);if(r.status!=='PENDING'||Date.parse(r.expires_at)<=Date.now())throw new Error('Request is expired or no longer pending.');return r;}
export async function decide(r:Request,s:Session,decision:'approve'|'deny'):Promise<Request>{const fresh=await getRequest(r.id,s);if(JSON.stringify([fresh.client,fresh.purpose,fresh.scope,fresh.attributes,fresh.expires_at,fresh.reference])!==JSON.stringify([r.client,r.purpose,r.scope,r.attributes,r.expires_at,r.reference]))throw new Error('Request details changed. Scan a new request before approving.');const status=decision==='approve'?'APPROVED':'DENIED';const n=object(await call('/api/consent/requests/'+r.id+'/challenge',s.token,{}));const nonce=str(n.nonce,64);if(!/^[0-9a-f]{64}$/.test(nonce))throw new Error('Invalid challenge.');const proof=hex(await hmac(fromHex(s.online_key),ascii(`LagIDAuth/approve/v1|${r.id}|${nonce}|${decision}`),digest));const out=request(await call('/api/consent/requests/'+r.id+'/decision',s.token,{decision,nonce,proof}),r.id);if(out.status!==status)throw new Error('Backend did not confirm the decision.');return out;}
export async function generateOffline(s:Session,challenge:string){return offlineResponse(s.offline_key,challenge,digest)}
export async function revoke(s:Session){await call('/api/auth/logout',s.token,{})}
