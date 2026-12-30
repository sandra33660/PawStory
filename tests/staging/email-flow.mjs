import assert from 'node:assert/strict';
import {createClient} from '@supabase/supabase-js';
const url=process.env.API_URL,key=process.env.ANON_KEY,mail='http://127.0.0.1:54324';
assert.ok(['http://127.0.0.1:54321','http://localhost:54321'].includes(url)&&key);
const state=new Map(),storage={getItem:async k=>state.get(k)??null,setItem:async(k,v)=>state.set(k,v),removeItem:async k=>state.delete(k)};
const client=()=>createClient(url,key,{auth:{flowType:'pkce',persistSession:true,storage,autoRefreshToken:false,detectSessionInUrl:false}});
const c=client(),email='email-flow-synthetic@example.com',password='PawStory-initial-2026!',newPassword='PawStory-reset-2026!';
const ok=(r,l)=>{if(r.error)throw Error(l+': '+r.error.message);return r.data;};
async function capturedLink(seen){
 for(let attempt=0;attempt<30;attempt++){
  const resp=await fetch(mail+'/api/v1/messages');assert.ok(resp.ok);
  const body=await resp.json();
  for(const m of body.messages||[]){
   if(seen.has(m.ID)||!m.To?.some(t=>t.Address===email))continue;
   seen.add(m.ID);
   const detail=await (await fetch(mail+'/api/v1/message/'+encodeURIComponent(m.ID))).json();
   const html=detail.HTML||detail.Text||'';
   const match=html.match(/https?:\/\/[^"'\s<>]+\/auth\/v1\/verify\?[^"'\s<>]+/);
   if(match){
    const link=new URL(match[0].replaceAll('&amp;','&'));
    assert.ok(['127.0.0.1','localhost'].includes(link.hostname)&&link.port==='54321','Reject non-local confirmation link');
    return link.href;
   }
  }
  await new Promise(r=>setTimeout(r,500));
 }
 throw Error('Synthetic local email link not captured');
}
async function linkCode(link,route){
 const res=await fetch(link,{redirect:'manual'}),location=res.headers.get('location');
 assert.ok(location&&res.status>=300&&res.status<400,'Auth verify redirects');
 const target=new URL(location),expected=new URL(route);
 assert.equal(target.protocol,expected.protocol);assert.equal(target.hostname,expected.hostname);assert.equal(target.pathname,expected.pathname);
 const code=target.searchParams.get('code');assert.ok(code,'PKCE auth code required');
 assert.ok(!target.hash.includes('access_token'),'No bearer token in callback URL');
 return code;
}
const seen=new Set(),confirm='pawstory://auth/confirm',recovery='pawstory://auth/recovery';
const signup=ok(await c.auth.signUp({email,password,options:{emailRedirectTo:confirm}}),'signup with confirmation');
assert.equal(signup.session,null);
console.log('PASS unconfirmed signup has no session');
const code=await linkCode(await capturedLink(seen),confirm);
const fresh=client();
const first=ok(await fresh.auth.exchangeCodeForSession(code),'confirm PKCE exchange');
assert.equal(first.session.user.email,email);
console.log('PASS real Mailpit confirmation link -> PKCE code -> session, no token in URL');
assert.ok((await fresh.auth.exchangeCodeForSession(code)).error,'confirmation code one-time use');
console.log('PASS confirmation code replay refused');
await fresh.auth.signOut({scope:'local'});
await new Promise(r=>setTimeout(r,2000));
ok(await fresh.auth.resetPasswordForEmail(email,{redirectTo:recovery}),'request recovery');
const resetCode=await linkCode(await capturedLink(seen),recovery);
const resetClient=client();
const session=ok(await resetClient.auth.exchangeCodeForSession(resetCode),'recovery PKCE exchange');
assert.equal(session.session.user.email,email);
ok(await resetClient.auth.updateUser({password:newPassword}),'update password');
await resetClient.auth.signOut({scope:'local'});
assert.ok((await resetClient.auth.signInWithPassword({email,password})).error,'old password rejected');
ok(await resetClient.auth.signInWithPassword({email,password:newPassword}),'new password login');
console.log('PASS real Mailpit recovery link -> PKCE -> password changed; old password refused, new works');
