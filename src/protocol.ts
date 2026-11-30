// Pure protocol helpers. The digest implementation is supplied by the caller.
export type Digest = (input: Uint8Array) => Promise<Uint8Array>;
export function fromHex(value: string): Uint8Array {
  if (!/^[0-9a-f]{64}$/.test(value)) throw new Error('Invalid device credential.');
  return Uint8Array.from(value.match(/../g)!, x => parseInt(x,16));
}
export const hex = (b: Uint8Array) => Array.from(b, x=>x.toString(16).padStart(2,'0')).join('');
export const ascii = (s: string) => Uint8Array.from(s, c=>{const n=c.charCodeAt(0);if(n>127)throw new Error('Invalid protocol input');return n});
function join(a: Uint8Array,b: Uint8Array): Uint8Array { const out=new Uint8Array(a.length+b.length);out.set(a);out.set(b,a.length);return out; }
export async function hmac(key: Uint8Array,message: Uint8Array,digest: Digest): Promise<Uint8Array> {
  if(key.length>64)key=await digest(key);
  const inner=new Uint8Array(64).fill(0x36),outer=new Uint8Array(64).fill(0x5c);
  for(let i=0;i<key.length;i++){inner[i]^=key[i];outer[i]^=key[i]}
  return digest(join(outer,await digest(join(inner,message))));
}
export async function offlineResponse(key: string,question: string,digest: Digest): Promise<string> {
  if(!/^\d{6}$/.test(question))throw new Error('Enter exactly six digits.');
  // RFC 6287 OCRA-1:HOTP-SHA256-6:QN06, numeric question, padded to 128 bytes.
  const q=Number(question).toString(16).padEnd(256,'0');
  const input=join(ascii('OCRA-1:HOTP-SHA256-6:QN06\0'),Uint8Array.from(q.match(/../g)!,x=>parseInt(x,16)));
  const mac=await hmac(fromHex(key),input,digest),i=mac[mac.length-1]&15;
  const n=((mac[i]&127)<<24)|(mac[i+1]<<16)|(mac[i+2]<<8)|mac[i+3];
  return String(n%1000000).padStart(6,'0');
}
export function parseRequest(value:string,host?:string): string|null {
  const prefix='lagidauth://approve?request=';
  const trusted=host?'https://'+host+'/approve?request=':'';
  const id=value.startsWith(prefix)?value.slice(prefix.length):trusted&&value.startsWith(trusted)?value.slice(trusted.length):'';
  return /^[a-f0-9]{48}$/.test(id)?id:null;
}
export const allowedFields=['full_name','date_of_birth','phone_number','email'] as const;
export type Attribute = typeof allowedFields[number];
