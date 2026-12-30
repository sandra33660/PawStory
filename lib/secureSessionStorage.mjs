// Supabase SDK storage adapter: encrypted native key/value backend injected by
// the app, no plaintext fallback. Small Unicode-safe chunks avoid native size limits.
const encKey=k=>'paw.'+[...String(k)].map(ch=>ch.codePointAt(0).toString(16)).join('_');
function chunks(value){
 const result=[];let current='',bytes=0;
 for(const ch of value){
  const n=ch.codePointAt(0),len=n<128?1:n<2048?2:n<65536?3:4;
  if(bytes+len>1400){result.push(current);current='';bytes=0;}
  current+=ch;bytes+=len;
 }
 if(current||!result.length)result.push(current);
 if(result.length>100)throw Error('Session trop volumineuse.');
 return result;
}
export function createSecureSessionStorage(secure,legacy){
 let queue=Promise.resolve(),sequence=0;
 const serial=fn=>{const job=queue.catch(()=>{}).then(fn);queue=job;return job;};
 const root=k=>encKey(k);
 const manifestKey=k=>root(k)+'.manifest';
 const chunkKey=(k,g,i)=>root(k)+'.'+g+'.'+i;
 const readManifest=async k=>{
  const raw=await secure.getItem(manifestKey(k));
  if(raw==null)return null;
  let m;try{m=JSON.parse(raw);}catch{throw Error('Session sécurisée illisible.');}
  if(m.v===2&&m.deleted===true)return m;
  if(m.v!==1||typeof m.g!=='string'||!/^[a-z0-9]+$/.test(m.g)||!Number.isInteger(m.n)||m.n<1||m.n>100)throw Error('Session sécurisée illisible.');
  return m;
 };
 const erase=async(k,m)=>{if(m?.v===1)for(let i=0;i<m.n;i++)await secure.removeItem(chunkKey(k,m.g,i)).catch(()=>{});};
 async function write(k,value){
  const old=await readManifest(k),parts=chunks(String(value)),g=Date.now().toString(36)+(++sequence).toString(36)+Math.random().toString(36).slice(2);
  const next={v:1,g,n:parts.length};
  try{
   for(let i=0;i<parts.length;i++)await secure.setItem(chunkKey(k,g,i),parts[i]);
   await secure.setItem(manifestKey(k),JSON.stringify(next));
  }catch(e){await erase(k,next);throw e;}
  await erase(k,old);
  await legacy?.removeItem(k);
 }
 return {
  getItem:k=>serial(async()=>{
   const m=await readManifest(k);
   if(m?.v===2){
    // Logout tombstone: never resurrect a legacy plaintext token after an interrupted cleanup.
    try{await legacy?.removeItem(k);await secure.removeItem(manifestKey(k));}catch{}
    return null;
   }
   if(m){
    let value='';
    for(let i=0;i<m.n;i++){const part=await secure.getItem(chunkKey(k,m.g,i));if(part==null)throw Error('Session sécurisée incomplète.');value+=part;}
    // Clean up any plaintext left by a previous interrupted migration.
    await legacy?.removeItem(k);
    return value;
   }
   const old=await legacy?.getItem(k);
   if(old==null)return null;
   // Migrate once only after the encrypted manifest is committed.
   await write(k,old);
   return old;
  }),
  setItem:(k,v)=>serial(()=>write(k,v)),
  removeItem:k=>serial(async()=>{
   let m;try{m=await readManifest(k);}catch{/* corrupted manifest cannot identify chunks */}
   await secure.setItem(manifestKey(k),JSON.stringify({v:2,deleted:true}));
   await erase(k,m);
   // If deletion fails the tombstone remains, and getItem still fails closed.
   await legacy?.removeItem(k);
   await secure.removeItem(manifestKey(k));
  })
 };
}
