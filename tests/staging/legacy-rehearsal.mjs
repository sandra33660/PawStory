import assert from 'node:assert/strict';
import { createClient } from '@supabase/supabase-js';
import {readFileSync,writeFileSync} from 'node:fs';
const url=process.env.API_URL,key=process.env.ANON_KEY,fixture=process.env.LEGACY_FIXTURE;
assert.ok(['http://127.0.0.1:54321','http://localhost:54321'].includes(url)&&key&&fixture,'isolated local stack only');
const client=()=>createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
const ok=(r,l)=>{if(r.error)throw Error(l+': '+r.error.message);return r.data};
const pass='Fake-PawStory-ci-2026!Example';
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRhkAAAAASUVORK5CYII=','base64');
const login=async email=>{const c=client();ok(await c.auth.signInWithPassword({email,password:pass}),'legacy account login');return c;};
if(process.argv[2]==='seed'){
 const users=[];
 for(const suffix of ['a','b']){
  const email='legacy-'+suffix+'@example.com',c=client();
  const a=ok(await c.auth.signUp({email,password:pass}),'legacy signup');
  const id=a.user.id,p=id+'/legacy.png';
  ok(await c.storage.from('photos').upload(p,png,{contentType:'image/png'}),'v1 upload');
  const publicUrl=c.storage.from('photos').getPublicUrl(p).data.publicUrl;
  assert.ok((await fetch(publicUrl)).ok,'legacy public media reachable locally');
  const animal=ok(await c.from('animals').insert({user_id:id,name:'Fictif '+suffix,nickname:'Demo',color:'brun',weight:8,photo_url:publicUrl}).select().single(),'v1 animal');
  const journal=ok(await c.from('journal_entries').insert({animal_id:animal.id,title:'Souvenir fictif',photo_url:publicUrl}).select().single(),'v1 journal');
  const reminder=ok(await c.from('health_reminders').insert({animal_id:animal.id,title:'Rappel fictif',due_date:'2027-01-11',notification_id:'old-local-id'}).select().single(),'v1 reminder');
  users.push({email,id,p,animal,journal,reminder,publicUrl});
 }
 writeFileSync(fixture,JSON.stringify(users),{mode:0o600});
 console.log('PASS isolated v1 accounts, rows and actual Storage bytes seeded before migration.');
}else if(process.argv[2]==='verify'){
 const users=JSON.parse(readFileSync(fixture,'utf8'));
 const [a,b]=users;const ca=await login(a.email),cb=await login(b.email);
 for(const [u,c] of [[a,ca],[b,cb]]){
  const read=async(table,id)=>ok(await c.from(table).select('*').eq('id',id).single(),'preserved '+table);
  const animal=await read('animals',u.animal.id),journal=await read('journal_entries',u.journal.id),reminder=await read('health_reminders',u.reminder.id);
  for(const [now,before,fields] of [[animal,u.animal,['id','user_id','name','nickname','color','weight','photo_url','created_at']],[journal,u.journal,['id','animal_id','title','photo_url','entry_date','created_at']],[reminder,u.reminder,['id','animal_id','title','notification_id','is_done','created_at']]])for(const key of fields)assert.deepEqual(now[key],before[key],key+' preserved');
  assert.equal(reminder.due_date.slice(0,10),u.reminder.due_date);
  assert.deepEqual(journal.photo_paths,[]);
  const weights=ok(await c.from('weight_entries').select('*').eq('animal_id',animal.id),'initial history');
  assert.equal(weights.length,1);assert.equal(Number(weights[0].weight),8);
  assert.ok(!(await fetch(u.publicUrl)).ok,'old public URL now blocked');
  // Same path parsed from historical URL as in lib/photos.js; no row or file path rewritten.
  const path=decodeURIComponent(u.publicUrl.match(/\/storage\/v1\/object\/public\/photos\/([^?]+)/)[1]);
  assert.equal(path,u.p);
  const signed=ok(await c.storage.from('photos').createSignedUrl(path,60),'owner can sign existing file').signedUrl;
  const response=await fetch(signed);assert.ok(response.ok);assert.ok(Buffer.from(await response.arrayBuffer()).equals(png));
 }
 const cross=await ca.from('animals').select('id').eq('id',b.animal.id);
 assert.ok(cross.error||cross.data.length===0,'other account rows remain isolated');
 assert.ok((await ca.storage.from('photos').createSignedUrl(b.p,60)).error,'other account legacy file denied');
 assert.ok((await client().storage.from('photos').createSignedUrl(a.p,60)).error,'anonymous legacy file denied');
 console.log('PASS legacy row IDs/fields/dates/counts, login, signed photo byte equality and owner isolation after migration.');
}else throw new Error('seed or verify only');
