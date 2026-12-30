import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const src=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('A successful animal insert closes the editor before refresh; a reload failure does not offer reinsert',()=>{
 const animal=src('screens/AnimalProfile.js');
 assert.match(animal,/if\(result\.error\)throw result\.error;\s*cancel\(\);\s*try\{await refresh\(result\.data\.id\);\}catch/);
 assert.match(animal,/Fiche enregistrée, actualisation non confirmée/);
});
test('Location disclosure states phone precision, three-decimal rounding and optional manual alternative',()=>{
 for(const p of ['components/CoordinateField.js','screens/Places.js','screens/PrivacyPolicy.js']){
  const content=src(p);
  assert.match(content,/position précise/);
  assert.match(content,/trois décimales/);
  assert.match(content,/manuellement/);
 }
 assert.match(src('components/CoordinateField.js'),/sans autoriser la localisation/);
});
test('No non-existent veterinary assistant or unsupported hosting address; show CNIL rights',()=>{
 const legal=src('screens/LegalNotice.js'),policy=src('screens/PrivacyPolicy.js');
 assert.doesNotMatch(legal,/assistant santé|970 Toa Payoh/);
 assert.match(legal,/ne réalise pas de diagnostic/);
 assert.match(policy,/https:\/\/www.cnil.fr\//);
 assert.match(policy,/vous pouvez adresser une réclamation à la CNIL/i);
});
test('Private import guidance avoids human health information and unnecessary third-party data',()=>{
 assert.match(src('components/HealthDocuments.js'),/pas de données de santé humaines/);
 assert.match(src('screens/Journal.js'),/métadonnées de localisation/);
 assert.match(src('screens/AnimalProfile.js'),/informations sensibles/);
});
