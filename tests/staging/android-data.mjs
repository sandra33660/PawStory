import assert from 'node:assert/strict';
import {createClient} from '@supabase/supabase-js';
import {buildHealthPdf} from '../../utils/healthPdf.mjs';
import {writeFileSync,readFileSync,mkdirSync} from 'node:fs';
const url=process.env.API_URL,key=process.env.ANON_KEY;
assert.ok(['http://127.0.0.1:54321','http://localhost:54321'].includes(url)&&key,'Refuse non-local staging');
const dir=process.env.STAGING_EVIDENCE_DIR;assert.ok(dir);
mkdirSync(dir,{recursive:true});
const client=()=>createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
const password='PawStorySynthetic1234';
function ok(r,label){if(r.error)throw Error(label+': '+r.error.message);return r.data;}
async function account(alias,signup=false){
 const c=client(),email='android-'+alias+'@example.com';
 const user=ok(await (signup?c.auth.signUp({email,password}):c.auth.signInWithPassword({email,password})),'synthetic account').user;
 return {c,user};
}
const mode=process.argv[2];
if(mode==='seed'){
 for(const alias of ['a','b']){
  const admin=createClient(url,process.env.SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}}); 
  ok(await admin.auth.admin.createUser({email:'android-'+alias+'@example.com',password,email_confirm:true}),'create confirmed synthetic user');
  const {c,user}=await account(alias);
  ok(await c.from('animals').insert({user_id:user.id,name:'Animal staging '+alias.toUpperCase(),species:'Chien',weight:10}).select().single(),'seed animal');
 }
 const photo=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRhkAAAAASUVORK5CYII=','base64');
 writeFileSync(dir+'/PawStory-test-photo.png',photo);
 writeFileSync(dir+'/PawStory-test.pdf',buildHealthPdf({name:'Animal synthétique',species:'Chien'},[],[],[]));
 console.log('Seeded two local user accounts and synthetic media.');
}else{
 const {c,user}=await account('a');
 const animal=ok(await c.from('animals').select('*').eq('user_id',user.id).single(),'animal A');
 if(mode==='photo'){
  assert.ok(animal.photo_url&&animal.photo_url.startsWith(user.id+'/'),'Android photo metadata path');
  const bytes=Buffer.from(await ok(await c.storage.from('photos').download(animal.photo_url),'Android photo bytes').arrayBuffer());
  assert.ok(bytes.length>10,'Android photo nonempty');
  const {c:b}=await account('b');
  assert.ok((await b.storage.from('photos').createSignedUrl(animal.photo_url,60)).error,'Other account cannot sign Android uploaded photo');
  console.log('PASS actual Android photo stored, downloaded, isolated.');
 }else if(mode==='document'){
  const doc=ok(await c.from('health_documents').select('*').eq('animal_id',animal.id).eq('title','Doc Android CI').single(),'Android document metadata');
  const bytes=Buffer.from(await ok(await c.storage.from('health-documents').download(doc.storage_path),'Android PDF bytes').arrayBuffer());
  assert.ok(bytes.equals(readFileSync(dir+'/PawStory-test.pdf')),'Android document exact bytes');
  const {c:b}=await account('b');assert.ok((await b.storage.from('health-documents').download(doc.storage_path)).error,'cross-owner download denied');
  console.log('PASS Android document metadata and PDF bytes verified through Storage.');
 }else if(mode==='schedule'){
  const now=Date.now();
  for(const [title,delay] of [['Rappel CI premier plan',90_000],['Rappel CI hors connexion',180_000]]){
   ok(await c.from('health_reminders').insert({animal_id:animal.id,title,type:'Autre',due_date:new Date(now+delay).toISOString(),is_done:false}).select().single(),'seed actual notification');
  }
  console.log('Two synthetic reminders due in 90 and 180 seconds.');
 }else throw Error('Unknown staging test mode');
}
