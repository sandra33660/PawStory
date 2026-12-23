import test from 'node:test';
import assert from 'node:assert/strict';
import {notificationPlan,reconcilePlan} from '../utils/reminderPlan.mjs';
import {classifyDocument,documentLimit,normalizeDocName,archivePatch,restorePatch,canScheduleCare,allowSurpriseMemory,groupTimeline,memoryBookHtml} from '../utils/lifeModel.mjs';
test('documents: MIME, file size and executable/invalid signatures rejected',()=>{
  const pdf=new Uint8Array([0x25,0x50,0x44,0x46,0x2d,0x31]);
  assert.deepEqual(classifyDocument(pdf,'application/pdf'),{mimeType:'application/pdf',extension:'pdf',size:6});
  assert.equal(classifyDocument(new Uint8Array([0xff,0xd8,0xff,0]),'application/octet-stream').mimeType,'image/jpeg');
  assert.throws(()=>classifyDocument(pdf,'image/png'),/correspond/);
  assert.throws(()=>classifyDocument(new Uint8Array([0x4d,0x5a]),'application/pdf'));
  assert.throws(()=>classifyDocument(new Uint8Array(documentLimit+1),'application/pdf'),/volumineux/);
  assert.equal(normalizeDocName('../../rapport.pdf','pdf'),'rapport.pdf');
  assert.ok(!normalizeDocName('x/y\\z\u0000.pdf','pdf').includes('/'));
});
test('archive, restore and ordinary pause never surface automatic memories for archived pets',()=>{
  const now=new Date('2026-01-01T10:00:00Z');
  const normal={id:'synthetic-animal',archived_at:null,care_paused:false,hide_memories:false};
  for(const mode of ['archive','memorial']){
    const archived={...normal,...archivePatch(mode,now)};
    assert.equal(canScheduleCare(archived),false);assert.equal(allowSurpriseMemory(archived),false);
    assert.equal(archived.archive_mode,mode);
    const restored={...archived,...restorePatch()};
    assert.equal(canScheduleCare(restored),false);assert.equal(allowSurpriseMemory(restored),false);
    assert.equal(canScheduleCare({...restored,care_paused:false}),true);
    assert.equal(allowSurpriseMemory({...restored,hide_memories:false}),true);
  }
  assert.throws(()=>archivePatch('unknown'));
});
test('timeline grouping is chronological and non-mutating',()=>{
  const input=[{id:'a',entry_date:'2025-12-01'},{id:'b',entry_date:'2026-01-03'},{id:'c',entry_date:'2026-01-02'}];
  assert.deepEqual(groupTimeline(input).map(g=>g.entries.map(e=>e.id)),[['b','c'],['a']]);
  assert.deepEqual(groupTimeline(input,true).map(g=>g.entries.map(e=>e.id)),[['a'],['c','b']]);
  assert.equal(input[0].id,'a');
});
test('memory book escapes markup, excludes private place by default and embeds JPEG only',()=>{
  const row={title:'<script>alert(1)</script>',content:'A & B',entry_date:'2026-01-01',event_kind:'Balade / aventure',location_label:'Lieu privé',images:['data:image/jpeg;base64,abc=','https://private.invalid/photo.jpg','data:image/png;base64,abc=']};
  const book=memoryBookHtml('Animal <A>',[row]);
  assert.ok(book.includes('&lt;script&gt;'));
  assert.ok(book.includes('A &amp; B'));
  assert.ok(book.includes('Animal &lt;A&gt;'));
  assert.ok(!book.includes('Lieu privé'));
  assert.ok(book.includes('data:image/jpeg;base64,abc='));
  assert.ok(!book.includes('private.invalid'));
  assert.ok(!book.includes('data:image/png'));
  assert.ok(memoryBookHtml('Animal A',[row],{includeLocation:true}).includes('Lieu privé'));
});

test('archive reconciliation cancels a single animal without removing the companion alerts',()=>{
 const now=new Date('2026-01-01T10:00:00Z');
 const animals=[{id:'a',care_paused:false},{id:'b',...archivePatch('memorial',now)}];
 const reminders=animals.map(a=>({id:'reminder-'+a.id,animal_id:a.id,title:'Soin',due_date:'2026-01-03T10:00:00Z'}));
 const old=notificationPlan(reminders,now).map((item,i)=>({identifier:String(i),content:{data:{userId:'synthetic',animal:item.animal,animalId:item.animalId,scheduleKey:item.key,label:item.title}}}));
 const allowed=new Set(animals.filter(canScheduleCare).map(a=>a.id));
 const next=notificationPlan(reminders.filter(r=>allowed.has(r.animal_id)),now);
 const diff=reconcilePlan(next,old,'synthetic');
 assert.ok(next.every(item=>item.animalId==='a'));
 assert.deepEqual(diff.cancel,old.filter(item=>item.content.data.animalId==='b').map(item=>item.identifier));
 assert.equal(diff.schedule.length,0);
});
