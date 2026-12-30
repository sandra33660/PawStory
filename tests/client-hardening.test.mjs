import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {photoPath,photoPaths,safeUnreferencedPhotos} from '../utils/photoReferences.mjs';
import {boundedResponseBytes,checkFileLength} from '../utils/fileLimits.mjs';
import {notificationContent} from '../utils/reminderPlan.mjs';
import {createSecureSessionStorage} from '../lib/secureSessionStorage.mjs';
test('do not delete a legacy photo still used elsewhere or an out-of-owner path',()=>{
 const path='owner/shared.png',legacy='https://example.test/storage/v1/object/public/photos/owner/shared.png';
 assert.deepEqual(photoPaths({photo_url:legacy,photo_paths:['owner/another.png']}),[path,'owner/another.png']);
 assert.deepEqual(safeUnreferencedPhotos([path,'owner/alone.png','other/private.png','owner/../private.png'],'owner',[{photo_url:legacy}]),['owner/alone.png']);
 for(const bad of ['../other/file','owner/../file','owner/','/owner/file','owner\\foo','https://bad.test/not-storage/file','https://test/storage/v1/object/public/photos/owner/%2e%2e/file'])assert.equal(photoPath(bad),null);
});
test('bounded upload streams reject overflow without accumulating the whole file',async()=>{
 let pulls=0,canceled=false;
 const response={ok:true,headers:{get:()=>null},body:{getReader:()=>({read:async()=>{pulls++;return {done:false,value:Uint8Array.of(1,2,3)};},cancel:async()=>{canceled=true;},releaseLock:()=>{}})}};
 await assert.rejects(boundedResponseBytes(response,5),/volumineux/);
 assert.equal(pulls,2);assert.equal(canceled,true);
 const good=new Response(Uint8Array.of(7,8,9));
 assert.deepEqual(await boundedResponseBytes(good,3),Uint8Array.of(7,8,9));
 assert.throws(()=>checkFileLength(11,10));
});
test('system notification exposes neither animal name nor care title',()=>{
 const data=notificationContent({kind:'due',reminderId:'a',key:'schedule',animalId:'b',title:'Private treatment',animal:'Secret pet'},'owner');
 assert.ok(!JSON.stringify(data).includes('Private treatment'));
 assert.ok(!JSON.stringify(data).includes('Secret pet'));
 assert.equal(data.data.privacyVersion,3);
});
test('interrupted logout blocks legacy token resurrection across restart',async()=>{
 const mem=()=>{const map=new Map();return {map,getItem:async k=>map.get(k)??null,setItem:async(k,v)=>map.set(k,v),removeItem:async k=>map.delete(k)};};
 const secure=mem(),legacy=mem(),s=createSecureSessionStorage(secure,legacy);
 await s.setItem('test','new session');legacy.map.set('test','old plaintext');
 const remove=legacy.removeItem;legacy.removeItem=async()=>{throw Error('cleanup failed');};
 await assert.rejects(s.removeItem('test'),/cleanup failed/);
 assert.equal(await createSecureSessionStorage(secure,legacy).getItem('test'),null);
 legacy.removeItem=remove;
 assert.equal(await createSecureSessionStorage(secure,legacy).getItem('test'),null);
 assert.equal(legacy.map.has('test'),false);
});
test('PawStory uses image-only picker with no broad gallery/camera/audio permissions',()=>{
 const config=JSON.parse(readFileSync(new URL('../app.json',import.meta.url),'utf8')).expo;
 for(const p of ['READ_MEDIA_IMAGES','READ_MEDIA_VIDEO','READ_EXTERNAL_STORAGE','CAMERA','RECORD_AUDIO'])assert.ok(config.android.blockedPermissions.includes('android.permission.'+p));
 for(const p of ['AnimalProfile.js','Journal.js']){
  const src=readFileSync(new URL('../screens/'+p,import.meta.url),'utf8');
  assert.match(src,/launchImageLibraryAsync/);assert.doesNotMatch(src,/requestMediaLibraryPermissionsAsync/);
 }
});
