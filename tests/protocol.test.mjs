import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash,createHmac} from 'node:crypto';
import {ascii,hex,hmac,fromHex,offlineResponse,parseRequest} from '../src/protocol.ts';
const digest=async bytes=>new Uint8Array(createHash('sha256').update(bytes).digest());
const key=Buffer.from('12345678901234567890123456789012');
const keyHex=key.toString('hex');
test('HMAC-SHA256 agrees with Node crypto',async()=>{
 const input='LagIDAuth/approve/v1|'+'a'.repeat(48)+'|'+'b'.repeat(64)+'|approve';
 assert.equal(hex(await hmac(fromHex(keyHex),ascii(input),digest)),createHmac('sha256',key).update(input).digest('hex'));
 const deny=input.replace(/approve$/,'deny');
 assert.notEqual(hex(await hmac(fromHex(keyHex),ascii(input),digest)),hex(await hmac(fromHex(keyHex),ascii(deny),digest)));
});
test('offline OCRA agrees with independent Node HMAC calculation',async()=>{
 for(const q of ['000000','000001','000123','482916','999999']){
  const challenge=Buffer.from(parseInt(q,10).toString(16).padEnd(256,'0'),'hex');
  const mac=createHmac('sha256',key).update(Buffer.concat([Buffer.from('OCRA-1:HOTP-SHA256-6:QN06\0'),challenge])).digest();
  const expected=String((mac.readUInt32BE(mac[31]&15)&0x7fffffff)%1000000).padStart(6,'0');
  assert.equal(await offlineResponse(keyHex,q,digest),expected);
 }
});
test('reject malformed keys and challenges',async()=>{
 for(const q of ['12345','1234567','ABCDEF','12 345','-12345'])await assert.rejects(offlineResponse(keyHex,q,digest));
 await assert.rejects(offlineResponse('00','123456',digest));
});
test('accept only the exact QR prefix and 48-character reference',()=>{
 const id='a'.repeat(48);
 assert.equal(parseRequest('lagidauth://approve?request='+id),id);
 assert.equal(parseRequest('https://example.invalid/approve?request='+id,'example.invalid'),id);
 for(const url of ['https://evil.invalid/approve?request='+id,'lagidauth://approve?request='+id+'&next=foo','lagidauth://approve?request=123','https://example.invalid.evil/approve?request='+id])assert.equal(parseRequest(url,'example.invalid'),null);
});
