import assert from 'node:assert/strict';
import {createClient} from '@supabase/supabase-js';
import {buildHealthPdf} from '../../utils/healthPdf.mjs';
import {classifyDocument} from '../../utils/lifeModel.mjs';
import {writeFileSync,mkdirSync} from 'node:fs';

const url=process.env.API_URL,anon=process.env.ANON_KEY,service=process.env.SERVICE_ROLE_KEY;
assert.ok(url&&anon&&service,'Local service configuration must be supplied');
assert.ok(['http://127.0.0.1:54321','http://localhost:54321'].includes(url),'Refuse non-local API URL');
const client=(key=anon,storage=undefined)=>createClient(url,key,{auth:{persistSession:!!storage,storage,autoRefreshToken:false,detectSessionInUrl:false}});
const admin=client(service),publicClient=client();
function ok(result,label){if(result.error)throw Error(label+': '+result.error.message);return result.data;}
const check=(condition,label)=>{assert.ok(condition,label);console.log('PASS '+label);};
const rejected=(r,label)=>check(!!r.error,label);
const absent=(r,label)=>check(!!r.error||!r.data||r.data.length===0,label);
const password='PawStory-synthetic-2026!Test';
const users=[];
for(const alias of ['a','b']){
 const c=client(),email='pawstory-ci-'+alias+'@example.com';
 const signup=ok(await c.auth.signUp({email,password}),'signup '+alias);
 assert.ok(signup.user&&signup.session,'Synthetic local signup/session');
 await c.auth.signOut();
 const signed=ok(await c.auth.signInWithPassword({email,password}),'signin '+alias);
 const {user}=ok(await c.auth.getUser(),'getUser '+alias);
 check(user.id===signed.user.id,'real Auth signup/login/getUser '+alias);
 users.push({c,email,id:user.id});
}
const [a,b]=users;
// Check real Supabase client session serialization/recovery across client instances.
let sessionState=new Map();
const storage={getItem:async k=>sessionState.get(k)??null,setItem:async(k,v)=>sessionState.set(k,v),removeItem:async k=>sessionState.delete(k)};
const first=client(anon,storage);
ok(await first.auth.signInWithPassword({email:a.email,password}),'persisted client sign in');
const second=client(anon,storage);
const recovered=ok(await second.auth.getSession(),'restore session');
check(recovered.session?.user.id===a.id,'real SDK session restored from storage');
ok(await second.auth.refreshSession(),'refresh session');
check(ok(await second.auth.getUser(),'confirm restored user').user.id===a.id,'real refresh token/session');
await first.auth.signOut({scope:'local'});

for(const u of users){
 u.animal=ok(await u.c.from('animals').insert({user_id:u.id,name:'Animal CI '+u.email[12],species:'Chien',nickname:'Exemple',breed:'Fictif',weight:10}).select().single(),'insert animal');
 u.journal=ok(await u.c.from('journal_entries').insert({animal_id:u.animal.id,title:'Souvenir synthétique',entry_date:'2026-01-01',content:'Fixture',emoji:'🐾'}).select().single(),'insert journal');
 u.reminder=ok(await u.c.from('health_reminders').insert({animal_id:u.animal.id,title:'Rappel fictif',type:'Autre',due_date:new Date(Date.now()+3600000).toISOString(),repeat_every_days:1}).select().single(),'insert reminder');
 u.place=ok(await u.c.from('pet_places').insert({user_id:u.id,name:'Pension fictive',locality:'Zone fictive',category:'boarding'}).select().single(),'insert place');
 check(ok(await u.c.from('weight_entries').select('*').eq('animal_id',u.animal.id),'weight trigger').length===1,'weight trigger through REST');
}
for(const table of ['animals','journal_entries','health_reminders','pet_places']){
 const foreign=await a.c.from(table).select('*').eq('id',table==='animals'?b.animal.id:table==='journal_entries'?b.journal.id:table==='health_reminders'?b.reminder.id:b.place.id);
 absent(foreign,'cross account SELECT forbidden '+table);
}
absent(await publicClient.from('animals').select('*'),'anonymous row read forbidden');
rejected(await a.c.from('animals').insert({user_id:b.id,name:'Cross'}).select(),'cross owner insert forbidden');
absent(await a.c.from('animals').update({name:'Cross'}).eq('id',b.animal.id).select(),'cross owner update forbidden');
absent(await a.c.from('animals').delete().eq('id',b.animal.id).select(),'cross owner delete forbidden');
rejected(await a.c.from('journal_entries').insert({animal_id:b.animal.id,title:'Cross'}).select(),'cross animal journal insert denied');
rejected(await a.c.rpc('record_animal_weight',{p_animal_id:b.animal.id,p_weight:11}),'cross animal RPC denied');
ok(await a.c.rpc('record_animal_weight',{p_animal_id:a.animal.id,p_weight:11}),'owner weight RPC');
const r=a.reminder,next=new Date(Date.now()+86400000+3600000).toISOString();
ok(await a.c.rpc('complete_health_reminder',{p_reminder_id:r.id,p_due_date:r.due_date,p_next_due:next}),'complete repeated reminder');
rejected(await a.c.rpc('complete_health_reminder',{p_reminder_id:r.id,p_due_date:r.due_date,p_next_due:next}),'duplicate completion rejected');
check(ok(await a.c.from('health_events').select('*').eq('animal_id',a.animal.id),'health history').length===1,'one historical event only');

const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRhkAAAAASUVORK5CYII=','base64');
const pdf=Buffer.from(buildHealthPdf({name:'Animal CI',species:'Chien',weight:10},[],[],[]),'utf8');
check(classifyDocument(new Uint8Array(pdf),'application/pdf').mimeType==='application/pdf','PDF fixture checked by app classifier');
const evidence=process.env.STAGING_EVIDENCE_DIR;
if(evidence){mkdirSync(evidence,{recursive:true});writeFileSync(evidence+'/synthetic-health.pdf',pdf);}
for(const u of users){
 u.photoPath=u.id+'/fixture.png';
 u.docPath=u.id+'/'+u.animal.id+'/fixture.pdf';
 ok(await u.c.storage.from('photos').upload(u.photoPath,png,{contentType:'image/png'}),'upload photo');
 ok(await u.c.from('animals').update({photo_url:u.photoPath}).eq('id',u.animal.id).select().single(),'photo metadata');
 ok(await u.c.storage.from('health-documents').upload(u.docPath,pdf,{contentType:'application/pdf'}),'upload PDF');
 u.doc=ok(await u.c.from('health_documents').insert({animal_id:u.animal.id,title:'Ordonnance fictive',kind:'Ordonnance',storage_path:u.docPath,file_name:'fixture.pdf',mime_type:'application/pdf',byte_size:pdf.length}).select().single(),'document metadata');
 for(const [bucket,path,bytes] of [['photos',u.photoPath,png],['health-documents',u.docPath,pdf]]){
  const download=ok(await u.c.storage.from(bucket).download(path),'owner HTTP download');
  check(Buffer.from(await download.arrayBuffer()).equals(bytes),'exact owner file bytes '+bucket);
  const {signedUrl}=ok(await u.c.storage.from(bucket).createSignedUrl(path,60),'signed URL');
  const response=await fetch(signedUrl);
  check(response.ok&&Buffer.from(await response.arrayBuffer()).equals(bytes),'signed URL HTTP exact bytes '+bucket);
  const publicUrl=u.c.storage.from(bucket).getPublicUrl(path).data.publicUrl;
  check(!(await fetch(publicUrl)).ok,'public URL blocked '+bucket);
 }
}
for(const [bucket,path,data,type] of [['photos',b.photoPath,png,'image/png'],['health-documents',b.docPath,pdf,'application/pdf']]){
 rejected(await a.c.storage.from(bucket).download(path),'cross-owner download denied '+bucket);
 rejected(await a.c.storage.from(bucket).createSignedUrl(path,60),'cross-owner signed URL denied '+bucket);
 rejected(await publicClient.storage.from(bucket).createSignedUrl(path,60),'anonymous signed URL denied '+bucket);
 rejected(await a.c.storage.from(bucket).upload(path.replace('fixture','cross'),data,{contentType:type}),'cross-owner upload denied '+bucket);
 await a.c.storage.from(bucket).remove([path]);
 check(!!ok(await b.c.storage.from(bucket).download(path),'B file after forbidden removal'),'foreign file preserved '+bucket);
}
rejected(await a.c.storage.from('health-documents').upload(a.id+'/'+b.animal.id+'/cross.pdf',pdf,{contentType:'application/pdf'}),'cross animal document object denied');
rejected(await a.c.storage.from('photos').upload(a.id+'/bad.txt',Buffer.from('not image'),{contentType:'text/plain'}),'invalid photo MIME denied');
rejected(await a.c.storage.from('photos').upload(a.id+'/oversize.png',Buffer.alloc(10*1024*1024+1),{contentType:'image/png'}),'oversize photo rejected');
rejected(await a.c.storage.from('health-documents').upload(a.id+'/'+a.animal.id+'/bad.txt',Buffer.from('not pdf'),{contentType:'text/plain'}),'invalid MIME denied');
rejected(await a.c.from('health_documents').insert({animal_id:a.animal.id,title:'Cross',kind:'Ordonnance',storage_path:b.docPath,file_name:'cross.pdf',mime_type:'application/pdf',byte_size:pdf.length}).select(),'wrong owner document path rejected');
absent(await a.c.from('health_documents').select('*').eq('id',b.doc.id),'cross document metadata denied');
rejected(await a.c.storage.from('photos').upload(a.id+'/nested/forbidden.png',png,{contentType:'image/png'}),'nested photo path denied');
const signedBefore=ok(await a.c.storage.from('photos').createSignedUrl(a.photoPath,60),'pre-deletion signed URL').signedUrl;
rejected(await a.c.rpc('delete_pawstory_data',{p_user_id:b.id}),'client cannot call privileged deletion RPC');
// Edge Function validates token; malicious body target B must not override caller A.
const unauth=await fetch(url+'/functions/v1/delete-account',{method:'POST',headers:{apikey:anon,'Content-Type':'application/json'},body:'{}'});
check(!unauth.ok,'Edge deletion rejects unauthenticated request');
const oldToken=ok(await a.c.auth.getSession(),'capture factual synthetic access token').session.access_token;
rejected(await a.c.rpc('begin_pawstory_deletion',{p_user_id:b.id}),'client cannot initiate privileged erasure fence');
ok(await admin.rpc('begin_pawstory_deletion',{p_user_id:a.id}),'initiate pending erasure');
ok(await admin.rpc('begin_pawstory_deletion',{p_user_id:a.id}),'retry pending erasure');
absent(await a.c.from('animals').select('id'),'pending account cannot read records');
rejected(await a.c.from('pet_places').insert({user_id:a.id,name:'New',locality:'Zone',category:'park'}),'pending account cannot recreate places');
rejected(await a.c.storage.from('photos').upload(a.id+'/new.png',png,{contentType:'image/png'}),'pending account cannot upload photos');
rejected(await a.c.rpc('record_animal_weight',{p_animal_id:a.animal.id,p_weight:12}),'pending account cannot write privileged weight');
check(ok(await b.c.from('animals').select('id').eq('id',b.animal.id).single(),'other owner while A pending').id===b.animal.id,'pending erasure isolates other owner');
const removed=ok(await a.c.functions.invoke('delete-account',{body:{p_user_id:b.id,user_id:b.id}}),'Edge function delete caller');
check(removed.deleted===true,'Edge deletion reports confirmed caller deletion');
check(!(await fetch(signedBefore)).ok,'previous signed URL unusable after deletion');
for(const [table,id] of [['animals',a.animal.id],['journal_entries',a.journal.id],['health_reminders',a.reminder.id],['pet_places',a.place.id],['health_documents',a.doc.id]])absent(await admin.from(table).select('*').eq('id',id),'deleted caller row '+table);
rejected(await client().auth.signInWithPassword({email:a.email,password}),'deleted caller cannot login');
// A previously issued token may still validate cryptographically; the database verifies
// actual account existence. Use the real stale token, not a forged token or refreshed session.
const staleHeaders={apikey:anon,Authorization:'Bearer '+oldToken,'Content-Type':'application/json'};
const stalePlace=await fetch(url+'/rest/v1/pet_places',{method:'POST',headers:staleHeaders,body:JSON.stringify({user_id:a.id,name:'Stale',locality:'Zone',category:'park'})});
check(!stalePlace.ok,'old token cannot create a place after erasure');
const stalePhoto=await fetch(url+'/storage/v1/object/photos/'+a.id+'/stale.png',{method:'POST',headers:{...staleHeaders,'Content-Type':'image/png'},body:png});
check(!stalePhoto.ok,'old token cannot upload a file after erasure');
check(ok(await b.c.auth.getUser(),'B after A deleted').user.id===b.id,'other account remains authenticated');
check(ok(await b.c.from('animals').select('*').eq('id',b.animal.id).single(),'B animal').id===b.animal.id,'other owner rows preserved');
for(const [bucket,path] of [['photos',b.photoPath],['health-documents',b.docPath]])check(!!ok(await b.c.storage.from(bucket).download(path),'B file after deletion'),'other owner file preserved '+bucket);
console.log('All isolated real Supabase HTTP/Auth/Storage/Edge checks passed; no production schema or user data tested.');
