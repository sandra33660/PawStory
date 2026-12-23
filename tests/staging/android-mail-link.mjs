import assert from 'node:assert/strict';import {createClient} from '@supabase/supabase-js';
const email=process.argv[2],mode=process.argv[3],url=process.env.API_URL,key=process.env.ANON_KEY;
assert.ok(['http://127.0.0.1:54321','http://localhost:54321'].includes(url)&&key&&email.endsWith('@example.com'));
if(mode==='check-password'){
 const c=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
 assert.ok((await c.auth.signInWithPassword({email,password:'PawStorySynthetic1234'})).error);
 assert.ok(!(await c.auth.signInWithPassword({email,password:'PawStoryResetSynthetic1234'})).error);
 console.log('PASS Android password update verified by actual auth endpoint');process.exit(0);
}
assert.ok(['confirm','recovery'].includes(mode));const local='http://127.0.0.1:54324';
for(let i=0;i<30;i++){
 const r=await(await fetch(local+'/api/v1/messages')).json();
 for(const m of r.messages||[]){
  if(!m.To?.some(t=>t.Address===email))continue;
  const d=await(await fetch(local+'/api/v1/message/'+encodeURIComponent(m.ID))).json();
  const match=(d.HTML||d.Text||'').match(/https?:\/\/[^"'\s<>]+\/auth\/v1\/verify\?[^"'\s<>]+/);
  if(!match)continue;
  const link=new URL(match[0].replaceAll('&amp;','&'));assert.ok(['127.0.0.1','localhost'].includes(link.hostname)&&link.port==='54321');
  const res=await fetch(link,{redirect:'manual'}),target=new URL(res.headers.get('location'));
  assert.equal(target.protocol,'pawstory:');assert.equal(target.hostname,'auth');assert.equal(target.pathname,'/'+mode);assert.ok(target.searchParams.get('code'));assert.ok(!target.hash.includes('access_token'));
  process.stdout.write(target.href);process.exit(0);
 }
 await new Promise(r=>setTimeout(r,500));
}
throw Error('Local email missing');
