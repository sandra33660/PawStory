import test from 'node:test';
import assert from 'node:assert/strict';
import {createSecureSessionStorage} from '../lib/secureSessionStorage.mjs';
import {parseAuthCallback} from '../lib/authLinks.mjs';
function memory(){
 const map=new Map();let rejectWrite=false;
 return {map,fail(){rejectWrite=true;},allow(){rejectWrite=false;},getItem:async k=>map.get(k)??null,setItem:async(k,v)=>{if(rejectWrite)throw Error('simulated secure write failure');if(Buffer.byteLength(v,'utf8')>2048)throw Error('too big');map.set(k,v);},removeItem:async k=>{map.delete(k);}};
}
test('secure storage migrates legacy session only after encrypted write, preserves Unicode and chunk limits',async()=>{
 const native=memory(),legacy=memory(),key='sb-example-auth-token',value='🔐É'.repeat(500)+'token';
 legacy.map.set(key,value);
 const s=createSecureSessionStorage(native,legacy);
 assert.equal(await s.getItem(key),value);
 assert.equal(legacy.map.has(key),false);
 assert.ok(native.map.size>2);
 assert.ok([...native.map.values()].every(v=>Buffer.byteLength(v,'utf8')<=1400));
 const reload=createSecureSessionStorage(native,legacy);
 assert.equal(await reload.getItem(key),value);
 await reload.removeItem(key);assert.equal(await reload.getItem(key),null);assert.equal(native.map.size,0);
});
test('failed encrypted migration does not return plaintext; failed refresh preserves previous secure session',async()=>{
 const native=memory(),legacy=memory(),key='sb-x-auth-token';
 legacy.map.set(key,'old synthetic token');native.fail();
 const s=createSecureSessionStorage(native,legacy);
 await assert.rejects(s.getItem(key),/secure write failure/);
 assert.equal(legacy.map.get(key),'old synthetic token');
 native.allow();assert.equal(await s.getItem(key),'old synthetic token');
 native.fail();await assert.rejects(s.setItem(key,'new token'),/secure write failure/);
 native.allow();assert.equal(await s.getItem(key),'old synthetic token');
});
test('malformed, incomplete secure manifests fail closed instead of restoring plaintext',async()=>{
 const native=memory(),legacy=memory(),key='session';const s=createSecureSessionStorage(native,legacy);
 await s.setItem(key,'synthetic token');
 const manifest=[...native.map.keys()].find(k=>k.endsWith('.manifest'));
 const chunk=[...native.map.keys()].find(k=>!k.endsWith('.manifest'));
 native.map.delete(chunk);legacy.map.set(key,'old plaintext');
 await assert.rejects(s.getItem(key),/incomplète/);
 native.map.set(manifest,'malformed');
 await assert.rejects(s.getItem(key),/illisible/);
 await s.removeItem(key);assert.equal(await s.getItem(key),null);
});
test('only exact PawStory PKCE callback routes accepted, no bearer token fragments or duplicate codes',()=>{
 assert.deepEqual(parseAuthCallback('pawstory://auth/confirm?code=abc-123'),{code:'abc-123',recovery:false});
 assert.deepEqual(parseAuthCallback('pawstory://auth/recovery?code=abc'),{code:'abc',recovery:true});
 for(const bad of ['https://auth/confirm?code=x','pawstory://evil/recovery?code=x','pawstory://auth/other?code=x','pawstory://user@auth/confirm?code=x','pawstory://auth:42/confirm?code=x'])assert.equal(parseAuthCallback(bad),null);
 for(const bad of ['pawstory://auth/confirm#access_token=secret','pawstory://auth/confirm?access_token=x&code=y','pawstory://auth/recovery?code=x&code=y','pawstory://auth/recovery?error=expired','pawstory://auth/recovery?code=%20'])assert.throws(()=>parseAuthCallback(bad));
});
