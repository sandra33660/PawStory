import assert from 'node:assert/strict';
import {createClient} from '@supabase/supabase-js';
const url=process.env.API_URL,key=process.env.ANON_KEY;
assert.ok(['http://127.0.0.1:54321','http://localhost:54321'].includes(url)&&key);
const c=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
const ok=(r,l)=>{if(r.error)throw Error(l+': '+r.error.message);return r.data;};
const {user}=ok(await c.auth.signInWithPassword({email:'pawstory-ci-b@example.com',password:'PawStory-synthetic-2026!Test'}),'restore owner login');
const a=ok(await c.from('animals').select('*').eq('user_id',user.id).single(),'restored animal');
const d=ok(await c.from('health_documents').select('*').eq('animal_id',a.id).single(),'restored document');
assert.equal(ok(await c.from('journal_entries').select('*').eq('animal_id',a.id),'journal').length,1);
assert.equal(ok(await c.from('health_reminders').select('*').eq('animal_id',a.id),'reminders').length,1);
assert.equal(ok(await c.from('weight_entries').select('*').eq('animal_id',a.id),'weight history').length,1);
assert.equal(ok(await c.from('pet_places').select('*').eq('user_id',user.id),'place').length,1);
console.log('PASS synthetic public PostgreSQL dump restored owner animal, journal, reminders, weight, places, document metadata.');
for(const [bucket,path,type] of [['photos',a.photo_url,'image/png'],['health-documents',d.storage_path,'application/pdf']]){
 const s=c.storage.from(bucket);
 const bytes=Buffer.from(await ok(await s.download(path),'backup media').arrayBuffer());
 ok(await s.remove([path]),'simulate lost synthetic media');
 assert.ok((await s.download(path)).error,'synthetic file should be unavailable');
 ok(await s.upload(path,bytes,{contentType:type,upsert:false}),'restore media');
 const restored=Buffer.from(await ok(await s.download(path),'restored media bytes').arrayBuffer());
 assert.ok(restored.equals(bytes));
 console.log('PASS separate synthetic Storage object restored exact bytes '+bucket);
}
console.log('Synthetic DB + separate file recovery passed; no production backup retention/configuration tested.');
