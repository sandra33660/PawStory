import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import release from '../lib/playReleaseConfig.cjs';
const json=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const valid={PAWSTORY_PLAY_MAX_VERSION_CODE:'6',PAWSTORY_PLAY_VERSION_CODE:'7',PAWSTORY_PLAY_UPLOAD_CERT_VERIFIED:'1',EXPO_PUBLIC_SUPABASE_URL:'https://bkpfezreeqilupdnroac.supabase.co',EXPO_PUBLIC_SUPABASE_ANON_KEY:'sb_publishable_synthetic',EXPO_PUBLIC_SUPPORT_EMAIL:'support@example.test',EXPO_PUBLIC_PRIVACY_POLICY_URL:'https://sandra33660.github.io/pawstory-web/privacy.html',EXPO_PUBLIC_ACCOUNT_DELETION_URL:'https://sandra33660.github.io/pawstory-web/delete-account.html',PAWSTORY_PLAY_WEB_POLICY_VERIFIED:'1'};
test('identité de la fiche Play existante et AAB explicite',()=>{
  assert.equal(json('app.json').expo.android.package,release.PLAY_PACKAGE);
  assert.equal(json('eas.json').build.production.android.buildType,'app-bundle');
  assert.equal(json('eas.json').cli.appVersionSource,'local');
  assert.equal(json('eas.json').build.production.env.PAWSTORY_PLAY_BUILD,'1');
  assert.equal(json('eas.json').build.production.env.EXPO_PUBLIC_PAWSTORY_PLAY_BUILD,'1');
  assert.ok(json('app.json').expo.android.blockedPermissions.includes('android.permission.SYSTEM_ALERT_WINDOW'));
});
test('un code publié plus élevé est obligatoire, sans valeur devinée',()=>{
  assert.equal(release.checkedPlayVersion(valid),7);
  for(const url of ['https://other.supabase.co','http://10.0.2.2:54321','https://bkpfezreeqilupdnroac.supabase.co/x.supabase.co'])assert.throws(()=>release.checkedPlayVersion({...valid,EXPO_PUBLIC_SUPABASE_URL:url}),/Supabase/);
  assert.throws(()=>release.checkedPlayVersion({...valid,EXPO_PUBLIC_SUPABASE_ANON_KEY:'sb_secret_synthetic'}),/Supabase/);
  const serviceRole='x.'+Buffer.from(JSON.stringify({role:'service_role'})).toString('base64url')+'.x';
  assert.throws(()=>release.checkedPlayVersion({...valid,EXPO_PUBLIC_SUPABASE_ANON_KEY:serviceRole}),/Supabase/);
  for(const code of [undefined,'6','5','0','1.2','2e8','2100000001']) assert.throws(()=>release.checkedPlayVersion({...valid,PAWSTORY_PLAY_VERSION_CODE:code}),/Version Play/);
  assert.throws(()=>release.checkedPlayVersion({...valid,PAWSTORY_PLAY_MAX_VERSION_CODE:undefined}),/Version Play/);
});
test('la build Play ne peut pas ignorer les préconditions de validation humaine',()=>{
  for(const key of ['PAWSTORY_PLAY_UPLOAD_CERT_VERIFIED','EXPO_PUBLIC_SUPABASE_URL','EXPO_PUBLIC_SUPABASE_ANON_KEY','EXPO_PUBLIC_SUPPORT_EMAIL','EXPO_PUBLIC_PRIVACY_POLICY_URL','EXPO_PUBLIC_ACCOUNT_DELETION_URL','PAWSTORY_PLAY_WEB_POLICY_VERIFIED']) assert.throws(()=>release.checkedPlayVersion({...valid,[key]:undefined}));
});
