// Beta-only local database. No network, server, credentials or real user account.
export const DEMO_USER={id:'00000000-0000-4000-8000-000000000001',email:'demo@pawstory.invalid',created_at:'2026-01-01T00:00:00.000Z'};
const tables=['animals','journal_entries','health_reminders','health_events','weight_entries','health_documents','pet_places'];
const clone=value=>JSON.parse(JSON.stringify(value));
const calendar=date=>[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
const idFor=(state)=>'demo-'+(++state.sequence);
export function createDemoSeed(now=new Date()){
 const today=calendar(now),due=new Date(now);due.setHours(19,0,0,0);
 const next=new Date(now);next.setDate(next.getDate()+7);next.setHours(10,0,0,0);
 const previous=new Date(now);previous.setDate(previous.getDate()-2);
 const user_id=DEMO_USER.id,created_at=now.toISOString();
 const makeAnimal=(id,name,species,weight,birthdate)=>({id,user_id,name,species,weight,birthdate,created_at,breed:'',nickname:'',vet_name:'',vet_phone:'',pathologies:'',photo_url:null,care_paused:false,archived_at:null,archive_mode:null,hide_memories:false});
 return {version:1,sequence:20,
 animals:[makeAnimal('demo-a','Animal Démo A','Chien',12.4,'2022-01-01'),makeAnimal('demo-b','Animal Démo B','Chat',4.2,'2023-01-01')],
 journal_entries:[{id:'demo-memory-1',animal_id:'demo-a',entry_date:calendar(previous),title:'Balade de démonstration',content:'Souvenir entièrement fictif pour découvrir le journal.',event_kind:'Balade / aventure',emoji:'🌲',location_label:'Lieu fictif',latitude:null,longitude:null,photo_url:null,photo_paths:[],created_at},
 {id:'demo-memory-2',animal_id:'demo-b',entry_date:today,title:'Un moment de jeu (exemple)',content:'Vous pourrez créer vos propres exemples et essayer la mosaïque.',event_kind:'Souvenir',emoji:'🐾',location_label:null,latitude:null,longitude:null,photo_url:null,photo_paths:[],created_at}],
 health_reminders:[{id:'demo-care-1',animal_id:'demo-a',title:'Soin de démonstration (fictif)',type:'Autre',due_date:due.toISOString(),repeat_every_days:1,is_done:false,created_at},{id:'demo-care-2',animal_id:'demo-b',title:'Rendez-vous fictif',type:'Rdv véto',due_date:next.toISOString(),repeat_every_days:null,is_done:false,created_at}],
 health_events:[],weight_entries:[{id:'demo-weight-1',animal_id:'demo-a',weight:12.4,measured_at:created_at},{id:'demo-weight-2',animal_id:'demo-b',weight:4.2,measured_at:created_at}],
 health_documents:[],pet_places:[{id:'demo-place-1',user_id,name:'Lieu de démonstration (fictif)',locality:'Localité fictive',category:'park',acceptance:'unknown',notes:'Exemple uniquement, vérifier un vrai lieu avant de s’y rendre.',verified_on:null,method:null,favorite:true,latitude:null,longitude:null,created_at},
 {id:'demo-place-near',user_id,name:'Lieu démo proche (fictif)',locality:'Zone de démonstration',category:'park',acceptance:'unknown',notes:'Exemple de distance uniquement, pas un lieu réel.',verified_on:null,method:null,favorite:true,latitude:44.855,longitude:-0.579,created_at},
 {id:'demo-place-far',user_id,name:'Lieu démo éloigné (fictif)',locality:'Zone de démonstration',category:'hotel',acceptance:'unknown',notes:'Exemple de distance uniquement, pas un lieu réel.',verified_on:null,method:null,favorite:true,latitude:44.99,longitude:-0.579,created_at}]};
}
const errorResult=e=>({data:null,error:{message:e instanceof Error?e.message:String(e)}});
const success=data=>({data:clone(data),error:null});
export function createDemoDb({read,write,clock=()=>new Date()}){
 let state=null,queue=Promise.resolve();
 const serial=fn=>{const job=queue.catch(()=>{}).then(async()=>{
   if(!state){
     const existing=await read();
     if(!existing){state=createDemoSeed(clock());await write(JSON.stringify(state));}
     else{state=JSON.parse(existing);if(state.version!==1||tables.some(t=>!Array.isArray(state[t])))throw Error('Données locales incompatibles. Réinitialisez la démo.');}
   }
   return fn(state);
 });queue=job;return job;};
 const transaction=fn=>serial(async current=>{const copy=clone(current);const result=fn(copy);await write(JSON.stringify(copy));state=copy;return success(result);}).catch(errorResult);
 function trackWeight(s,a,weight){
   if(weight!=null&&Number.isFinite(Number(weight))&&Number(weight)>0)s.weight_entries.push({id:idFor(s),animal_id:a.id,weight:Number(weight),measured_at:clock().toISOString()});
 }
 function insertDefaults(s,table,row){
   const created_at=clock().toISOString(),id=idFor(s);
   if(table==='animals'){const a={id,created_at,user_id:DEMO_USER.id,name:'',breed:'',species:'',nickname:'',weight:null,birthdate:null,vet_name:'',vet_phone:'',pathologies:'',photo_url:null,care_paused:false,archived_at:null,archive_mode:null,hide_memories:false,...row,id};trackWeight(s,a,a.weight);return a;}
   if(table==='journal_entries')return {id,created_at,event_kind:'Souvenir',photo_url:null,photo_paths:[],latitude:null,longitude:null,location_label:null,...row,id};
   if(table==='health_reminders')return {id,created_at,is_done:false,repeat_every_days:null,...row,id};
   if(table==='pet_places')return {id,created_at,user_id:DEMO_USER.id,favorite:true,acceptance:'unknown',verified_on:null,method:null,...row,id};
   return {id,created_at,...row,id};
 }
 class Query {
   constructor(table){if(!tables.includes(table))throw Error('Table démo inconnue.');this.table=table;this.mode='select';this.columns='*';this.filters=[];this.orders=[];this.one=false;}
   select(columns='*'){this.columns=columns;return this;}
   eq(key,value){this.filters.push(row=>String(row[key])===String(value));return this;}
   in(key,values){const set=new Set(values.map(String));this.filters.push(row=>set.has(String(row[key])));return this;}
   order(key,{ascending=true,nullsFirst=false}={}){this.orders.push({key,ascending,nullsFirst});return this;}
   limit(n){this.max=n;return this;}
   single(){this.one=true;return this;}
   insert(row){this.mode='insert';this.payload=row;return this;}
   update(row){this.mode='update';this.payload=row;return this;}
   delete(){this.mode='delete';return this;}
   finish(rows){
     if(this.orders.length)rows=[...rows].sort((a,b)=>{
       for(const {key,ascending,nullsFirst} of this.orders){
         const x=a[key],y=b[key];if(x===y)continue;
         if(x==null)return nullsFirst?-1:1;if(y==null)return nullsFirst?1:-1;
         const n=typeof x==='number'&&typeof y==='number'?x-y:typeof x==='boolean'?Number(x)-Number(y):String(x).localeCompare(String(y));
         if(n)return ascending?n:-n;
       }return 0;
     });
     if(this.max!=null)rows=rows.slice(0,this.max);
     if(this.columns!=='*'){const columns=this.columns.split(',').map(s=>s.trim());rows=rows.map(row=>Object.fromEntries(columns.map(k=>[k,row[k]??null])));}
     if(this.one){if(rows.length!==1)throw Error('Élément local introuvable.');return rows[0];}return rows;
   }
   execute(){
     const q=this;
     if(q.mode==='select')return serial(s=>success(q.finish(s[q.table].filter(row=>q.filters.every(fn=>fn(row)))))).catch(errorResult);
     return transaction(s=>{
       let changed=[];
       if(q.mode==='insert'){
         changed=(Array.isArray(q.payload)?q.payload:[q.payload]).map(row=>insertDefaults(s,q.table,row));s[q.table].push(...changed);
       }else{
         const match=row=>q.filters.every(fn=>fn(row));
         if(q.mode==='delete'){
           changed=s[q.table].filter(match);s[q.table]=s[q.table].filter(row=>!match(row));
           if(q.table==='animals'){const ids=new Set(changed.map(a=>a.id));for(const t of tables.filter(t=>t!=='animals'&&t!=='pet_places'))s[t]=s[t].filter(row=>!ids.has(row.animal_id));}
         }else{
           s[q.table]=s[q.table].map(row=>{
             if(!match(row))return row;
             const result={...row,...q.payload,id:row.id};
             if(q.table==='animals'&&'weight' in q.payload&&row.weight!==result.weight)trackWeight(s,result,result.weight);
             changed.push(result);return result;
           });
         }
       }
       return q.finish(changed);
     });
   }
   then(ok,fail){if(!this.promise)this.promise=this.execute();return this.promise.then(ok,fail);}
 }
 async function rpc(name,args){
   return transaction(s=>{
     if(name==='record_animal_weight'){
       const a=s.animals.find(a=>a.id===args.p_animal_id);const weight=Number(args.p_weight);
       if(!a||!Number.isFinite(weight)||weight<=0||weight>=10000)throw Error('Poids invalide.');a.weight=weight;trackWeight(s,a,weight);return null;
     }
     if(name==='complete_health_reminder'){
       const r=s.health_reminders.find(r=>r.id===args.p_reminder_id);
       const a=s.animals.find(a=>a.id===r?.animal_id);
       if(!r||!a||a.archived_at||a.care_paused||r.is_done||(r.due_date||null)!==(args.p_due_date||null))throw Error('Rappel modifié ou en pause.');
       s.health_events.push({id:idFor(s),animal_id:r.animal_id,source_reminder_id:r.id,title:r.title,type:r.type,scheduled_for:r.due_date,completed_at:clock().toISOString()});
       if(args.p_next_due){r.due_date=args.p_next_due;r.is_done=false;}else r.is_done=true;
       return null;
     }
     throw Error('Action non disponible dans la démo.');
   });
 }
 async function reset(){const job=queue.catch(()=>{}).then(async()=>{const seed=createDemoSeed(clock());await write(JSON.stringify(seed));state=seed;return {data:{deleted:true},error:null};});queue=job;return job.catch(errorResult);}
 return {from:table=>new Query(table),rpc,reset};
}
