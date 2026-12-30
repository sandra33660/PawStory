import test from 'node:test';
import assert from 'node:assert/strict';
import config from '../lib/supabaseConfig.cjs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const appConfig=require('../app.config.js');
const anon='a.'+Buffer.from(JSON.stringify({role:'anon',name:'test-é'})).toString('base64url')+'.b';
const service='a.'+Buffer.from(JSON.stringify({role:'service_role'})).toString('base64url')+'.b';
test('exact canonical HTTPS and explicit local staging are accepted only in the intended environment',()=>{
  const {PAWSTORY_PROD_ORIGIN:prod,validSupabaseOrigin:ok}=config;
  assert.ok(ok(prod,{production:true}));
  for(const url of ['https://other.supabase.co','http://10.0.2.2:54321','http://127.0.0.1:54321','http://localhost:54321']){
    assert.ok(ok(url));assert.equal(ok(url,{production:true}),false);
  }
  for(const url of ['https://localhost/a.supabase.co','https://prod.supabase.co.evil.example','https://attacker@prod.supabase.co','https://prod.supabase.co:443','https://prod.supabase.co/a.supabase.co','https://prod.supabase.co?x=.supabase.co','https://prod.supabase.co#x.supabase.co','https://prod.supabase.co\n','https://prod.supabase.co/','https://-prod.supabase.co','http://10.0.2.2:1234','http://192.168.1.1:54321'])assert.equal(ok(url),false,url);
});
test('only public keys and anon JWT role; no service key or malformed config',()=>{
  assert.equal(config.publicSupabaseKey(anon),true);
  assert.equal(config.publicSupabaseKey('sb_publishable_synthetic'),true);
  for(const key of [service,'sb_secret_synthetic','sb_publishable_\nx','sb_publishable_',null,'a.invalid.b',' a.invalid.b','a..b'])assert.equal(config.publicSupabaseKey(key),false);
  assert.equal(config.checkSupabaseConfig(undefined,undefined),'missing');
  assert.equal(config.checkSupabaseConfig('http://10.0.2.2:54321',anon),null);
  assert.equal(config.checkSupabaseConfig('http://10.0.2.2:54321',service),'invalid');
});
test('build-time rejects secrets even for non-Play; empty config yields offline candidate',()=>{
  const keys=['EXPO_PUBLIC_SUPABASE_URL','EXPO_PUBLIC_SUPABASE_ANON_KEY','PAWSTORY_PLAY_BUILD','EAS_BUILD_PROFILE','EXPO_PUBLIC_PAWSTORY_PLAY_BUILD'];
  const old=Object.fromEntries(keys.map(k=>[k,process.env[k]]));
  try{
    keys.forEach(k=>delete process.env[k]); const stub={android:{package:'test'}};
    assert.equal(appConfig({config:stub}),stub);
    process.env.EXPO_PUBLIC_SUPABASE_URL='http://10.0.2.2:54321';
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY=service;
    assert.throws(()=>appConfig({config:stub}),/non autorisée/);
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY=anon;
    assert.equal(appConfig({config:stub}),stub);
  }finally{for(const k of keys){if(old[k]===undefined)delete process.env[k];else process.env[k]=old[k];}}
});
