import assert from 'node:assert/strict';
import {deflateSync} from 'node:zlib';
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
 // A real 256x256 RGB PNG, generated from synthetic pixels. Each chunk has a CRC32.
 const width=256,height=256;
 const crc32=bytes=>{let crc=0xffffffff;for(const byte of bytes){crc^=byte;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}return (crc^0xffffffff)>>>0;};
 const chunk=(type,bytes)=>{const label=Buffer.from(type),len=Buffer.alloc(4),crc=Buffer.alloc(4);len.writeUInt32BE(bytes.length);crc.writeUInt32BE(crc32(Buffer.concat([label,bytes])));return Buffer.concat([len,label,bytes,crc]);};
 const ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(width,0);ihdr.writeUInt32BE(height,4);ihdr[8]=8;ihdr[9]=2;
 const pixels=Buffer.alloc((width*3+1)*height);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){const i=y*(width*3+1)+1+x*3;pixels[i]=x;pixels[i+1]=y;pixels[i+2]=120;}
 const photo=Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ihdr),chunk('IDAT',deflateSync(pixels)),chunk('IEND',Buffer.alloc(0))]);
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
 }else if(mode==='photo-shared-seed'){
  assert.ok(animal.photo_url&&animal.photo_url.startsWith(user.id+'/'));
  ok(await c.from('journal_entries').insert({animal_id:animal.id,title:'Synthetic shared photo',photo_url:animal.photo_url,photo_paths:[animal.photo_url]}).select().single(),'seed another reference');
 }else if(mode==='photo-shared-check'){
  const journal=ok(await c.from('journal_entries').select('*').eq('animal_id',animal.id).eq('title','Synthetic shared photo').single(),'shared reference');
  assert.notEqual(animal.photo_url,journal.photo_url,'profile has new distinct object');
  assert.ok((await c.storage.from('photos').download(animal.photo_url)).data,'new photo available');
  assert.ok((await c.storage.from('photos').download(journal.photo_url)).data,'shared old journal photo preserved');
  const {c:b}=await account('b');
  assert.ok((await b.storage.from('photos').createSignedUrl(journal.photo_url,60)).error,'old reference remains private');
  console.log('PASS photo replacement preserved separate journal reference and private access.');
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
