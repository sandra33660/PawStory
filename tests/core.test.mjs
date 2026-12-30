import test from 'node:test';
import assert from 'node:assert/strict';
import { addCalendarDays,normalizeRepeat,nextDue,notificationPlan,reconcilePlan,notificationContent } from '../utils/reminderPlan.mjs';
import { buildHealthPdf } from '../utils/healthPdf.mjs';
const date=(day,hour=9)=>new Date(2026,11,day,hour);
const sample={id:'a',title:'Vaccin',due_date:date(24).toISOString(),repeat_every_days:7,is_done:false};
test('recurrence preserves local time and validates repeat',()=>{
  assert.equal(normalizeRepeat('7'),7);assert.equal(normalizeRepeat(''),null);
  for(const invalid of ['0','-1','1.5','no','3651'])assert.throws(()=>normalizeRepeat(invalid));
  assert.equal(new Date(nextDue(sample.due_date,7,date(28))).getTime(),date(31).getTime());
  const crossing=new Date(2026,2,28,9);assert.equal(addCalendarDays(crossing,2).getHours(),9);
});
test('queue prioritises earliest and cancels done reminders by omission',()=>{
  const now=date(22);
  const plan=notificationPlan([sample,{...sample,id:'b',is_done:true}],now,5);
  assert.equal(plan.length,5);assert.ok(plan.every(x=>x.reminderId==='a'&&x.date>now));
  assert.equal(plan[0].kind,'before');assert.equal(plan[0].date.getTime(),date(23).getTime());
  assert.equal(plan[1].kind,'due');assert.equal(plan[1].date.getTime(),date(24).getTime());
  assert.equal(plan[3].date.getTime(),date(31).getTime());
  assert.equal(new Set(plan.map(x=>x.key)).size,plan.length);
});
test('daily repeats avoid duplicate eve/day reminders and one-off reminders expire',()=>{
  const now=date(25);
  const daily=notificationPlan([{...sample,repeat_every_days:1}],now,3);
  assert.equal(daily.length,3);assert.ok(daily.every(x=>x.kind==='due'));
  assert.equal(daily[0].date.getTime(),date(26).getTime());
  assert.deepEqual(notificationPlan([{...sample,repeat_every_days:null}],now),[]);
});
test('PDF is multi-page, contains escaped data and valid cross-reference offsets',()=>{
  const pdf=buildHealthPdf({name:'Exemple (chien)'},[],Array.from({length:100},()=>({completed_at:date(22),type:'Vaccin',title:'Test'})),[]);
  assert.ok(pdf.startsWith('%PDF-1.4'));assert.match(pdf,/\/Count [3-9]/);
  assert.ok(pdf.includes('Exemple \\(chien\\)'));
  const xref=Number(pdf.match(/startxref\n(\d+)/)[1]);assert.equal(pdf.slice(xref,xref+4),'xref');
  const offsets=pdf.slice(xref).split('\n').slice(3).filter(l=>/^\d{10} 00000 n/.test(l));
  offsets.forEach((l,i)=>assert.equal(pdf.slice(Number(l.slice(0,10)),Number(l.slice(0,10))+String(i+1).length+6),(i+1)+' 0 obj'));
});
test('reconciliation cancels deleted reminders, duplicates and obsolete personal-data payloads',()=>{
  const planned=notificationPlan([sample],date(22),3);
  const old=(identifier,p,data={})=>{const content=notificationContent(p,'owner');return {identifier,content:{...content,data:{...content.data,...data}}};};
  const result=reconcilePlan(planned,[old('keep',planned[0]),old('duplicate',planned[0]),old('title-change',planned[1],{label:'old'}),old('deleted',{...planned[2],key:'deleted'}),old('another-account',planned[2],{userId:'other'})],'owner');
  assert.deepEqual(result.cancel,['duplicate','title-change','deleted','another-account']);
  assert.deepEqual(result.schedule.map(x=>x.key),planned.slice(1).map(x=>x.key));
});
test('paused care is identified as paused, not actionable, in exported health PDF',()=>{
 const pdf=buildHealthPdf({name:'Animal A',care_paused:true},[{title:'Soin',type:'Autre',is_done:false,due_date:date(30)}],[],[]);
 assert.ok(pdf.includes('En pause'));assert.ok(!pdf.includes('A faire'));
});
