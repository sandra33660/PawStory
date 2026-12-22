import test from 'node:test';
import assert from 'node:assert/strict';
import {createDemoDb,DEMO_USER} from '../lib/demoStore.mjs';
function setup(){let raw=null;const options={read:async()=>raw,write:async v=>{raw=v;},clock:()=>new Date('2026-04-04T12:00:00Z')};return {db:createDemoDb(options),reload:()=>createDemoDb(options),corrupt:()=>{raw='invalid';}};}
test('local database seeds synthetic animals, persists edits across a fresh client and isolates journal filters',async()=>{
 const {db,reload}=setup();
 const animals=await db.from('animals').select('*').eq('user_id',DEMO_USER.id).order('id');
 assert.equal(animals.data.length,2);
 const a=await db.from('animals').insert({user_id:DEMO_USER.id,name:'Animal test',species:'Chat',weight:5}).select().single();
 assert.equal(a.error,null);
 const entry=await db.from('journal_entries').insert({animal_id:a.data.id,title:'Moment fictif',entry_date:'2026-04-04',photo_paths:[]}).select().single();
 assert.equal(entry.error,null);
 const second=reload();
 const data=await second.from('journal_entries').select('id,title').eq('animal_id',a.data.id);
 assert.deepEqual(data.data,[{id:entry.data.id,title:'Moment fictif'}]);
 const update=await second.from('journal_entries').update({title:'Modifié'}).eq('id',entry.data.id).select().single();
 assert.equal(update.data.title,'Modifié');
 assert.equal((await second.from('journal_entries').delete().eq('id',entry.data.id).select().single()).error,null);
 assert.equal((await second.from('journal_entries').select('*').eq('animal_id',a.data.id)).data.length,0);
});
test('care completion and weight history are stored locally; archive blocks demo completion',async()=>{
 const {db,reload}=setup();
 const r=(await db.from('health_reminders').select('*').eq('animal_id','demo-a')).data[0];
 assert.equal((await db.rpc('complete_health_reminder',{p_reminder_id:r.id,p_due_date:r.due_date,p_next_due:'2026-04-05T19:00:00Z'})).error,null);
 assert.equal((await db.from('health_events').select('*').eq('animal_id','demo-a')).data.length,1);
 assert.equal((await db.rpc('record_animal_weight',{p_animal_id:'demo-a',p_weight:13})).error,null);
 const second=reload();
 assert.equal((await second.from('animals').select('weight').eq('id','demo-a').single()).data.weight,13);
 assert.equal((await second.from('weight_entries').select('*').eq('animal_id','demo-a')).data.length,2);
 await second.from('animals').update({archived_at:'2026-04-04T12:00:00Z',care_paused:true,hide_memories:true}).eq('id','demo-a').select().single();
 assert.ok((await second.rpc('complete_health_reminder',{p_reminder_id:r.id,p_due_date:'2026-04-05T19:00:00Z',p_next_due:'2026-04-06T19:00:00Z'})).error);
});
test('documents and private place metadata, favorites and reset persist without a server',async()=>{
 const {db,reload}=setup();
 const place=(await db.from('pet_places').insert({user_id:DEMO_USER.id,name:'Lieu fictif de test',category:'park',locality:'Localité fictive'}).select().single()).data;
 assert.equal((await db.from('pet_places').update({favorite:false}).eq('id',place.id).select().single()).data.favorite,false);
 const doc=(await db.from('health_documents').insert({animal_id:'demo-a',title:'Document fictif',storage_path:'synthetic/example.pdf',mime_type:'application/pdf'}).select().single()).data;
 assert.equal((await reload().from('health_documents').select('*').eq('id',doc.id).single()).data.title,'Document fictif');
 const second=reload();assert.equal((await second.reset()).error,null);
 assert.equal((await second.from('health_documents').select('*')).data.length,0);
 assert.equal((await second.from('animals').select('*')).data.length,2);
 assert.equal((await second.from('pet_places').select('*').eq('id',place.id)).data.length,0);
});
test('reset is reversible even if stored demo JSON is corrupt',async()=>{
 const {reload,corrupt}=setup();corrupt();const db=reload();
 assert.ok((await db.from('animals').select('*')).error);
 assert.equal((await db.reset()).error,null);
 assert.equal((await db.from('animals').select('*')).data.length,2);
});
