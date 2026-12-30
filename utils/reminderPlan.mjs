// Pure calendar logic shared by native notifications and completion.
export function addCalendarDays(value, days) {
  const date = new Date(value);
  date.setDate(date.getDate() + days);
  return date;
}
export function normalizeRepeat(value) {
  if (value === '' || value == null) return null;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1 || n > 3650) throw new Error('Choisissez un nombre de jours entier entre 1 et 3650.');
  return n;
}
export function nextDue(date, repeat, now = new Date()) {
  const n = normalizeRepeat(repeat);
  if (!date || !n) return null;
  const start = new Date(date);
  if (!Number.isFinite(start.getTime())) return null;
  let next = addCalendarDays(start, n);
  // Calendar days (not fixed milliseconds): retain local clock across DST.
  const approximate = Math.floor((now - start) / 86400000 / n);
  if (approximate > 1) next = addCalendarDays(start, approximate * n);
  while (next <= now) next = addCalendarDays(next, n);
  return next.toISOString();
}
export function notificationPlan(reminders, now = new Date(), cap = 60) {
  const plan = [];
  for (const reminder of reminders) {
    if (!reminder.due_date || reminder.is_done) continue;
    const start = new Date(reminder.due_date);
    if (!Number.isFinite(start.getTime())) continue;
    let repeat = null;
    try { repeat = normalizeRepeat(reminder.repeat_every_days); } catch { /* malformed legacy recurrence: one shot only */ }
    let due = start;
    if (due <= now && repeat) due = new Date(nextDue(start, repeat, now));
    for (let i=0; i<(repeat ? cap : 1); i++) {
      if (due > now) {
        const times = repeat && repeat < 2 ? [[due, 'due']] : [[addCalendarDays(due,-1),'before'],[due,'due']];
        for (const [at, kind] of times) if (at > now) {
          plan.push({ key: reminder.id + ':' + at.toISOString() + ':' + kind, reminderId: String(reminder.id), date: at, kind, title: reminder.title, animal: reminder.animal_name || '', animalId: reminder.animal_id==null?null:String(reminder.animal_id) });
        }
      }
      if (!repeat) break;
      due = addCalendarDays(due, repeat);
    }
  }
  return plan.sort((a,b)=>a.date-b.date || a.key.localeCompare(b.key)).slice(0,cap);
}

export const notificationPrivacyVersion=3;
export function notificationContent(item,userId){
 return {
  title:item.kind==='before'?'PawStory · rappel demain':'PawStory · rappel santé',
  body:'Ouvrez PawStory pour consulter votre carnet.',
  sound:true,
  data:{privacyVersion:notificationPrivacyVersion,userId,reminderId:item.reminderId,scheduleKey:item.key,animalId:item.animalId}
 };
}
export function reconcilePlan(plan,existing,userId){
  const wanted=new Map(plan.map(item=>[item.key,item]));
  const kept=new Set(),cancel=[];
  for(const item of existing){
    const data=item.content.data||{},desired=wanted.get(data.scheduleKey);
    if(data.privacyVersion===notificationPrivacyVersion&&data.userId===userId&&desired&&(data.animalId||null)===desired.animalId&&item.content.body==='Ouvrez PawStory pour consulter votre carnet.'&&!('label' in data)&&!('animal' in data)&&!kept.has(data.scheduleKey))kept.add(data.scheduleKey);
    else cancel.push(item.identifier);
  }
  return {cancel,schedule:plan.filter(item=>!kept.has(item.key))};
}
