import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {bodyFaces,headingFaces,requiredFaces,getTypeface} from '../constants/typography.mjs';
test('every weight uses an exact static font face, not system or synthesized weight',()=>{
 assert.equal(getTypeface({}),bodyFaces.regular);
 for(const [w,face] of [['normal',bodyFaces.regular],['400',bodyFaces.regular],['500',bodyFaces.medium],['600',bodyFaces.semibold],['700',bodyFaces.bold],['bold',bodyFaces.bold]])assert.equal(getTypeface({fontWeight:w}),face);
 assert.equal(getTypeface({fontFamily:'serif'}),bodyFaces.regular);
 assert.equal(getTypeface({fontFamily:'Lora-Regular',fontWeight:'400'}),headingFaces.regular);
 assert.equal(getTypeface({fontFamily:'Lora-Regular',fontWeight:'700'}),headingFaces.semibold);
});
test('all bundled fonts have their expected immutable Git blob identity and are configured natively',()=>{
 const expected={"Inter-Regular":"9a53a64e570218c116ccc5712bd9df613411622e","Inter-Medium":"e3e4daa43ef1641877304d6d0257c789acfde291","Inter-SemiBold":"61f1cc63163ed02c95699a556e1ac73fe87516e3","Inter-Bold":"ae2c2d4368cd43af31c8bc80eb3fb4c61dfdd408","Lora-Regular":"dc751db00dc171fc19737d9da800d7a583bb2c6d","Lora-SemiBold":"f5d5fd3cfd38ac6d0ac5b5848536d3b7cebeb88a"};
 const config=JSON.parse(readFileSync('app.json','utf8')).expo.plugins.find(p=>Array.isArray(p)&&p[0]==='expo-font')[1];
 for(const face of requiredFaces){
   const file='assets/fonts/'+face+'.ttf',data=readFileSync(file);
   assert.ok(config.fonts.includes('./'+file),face+' not configured in native plugin');
   assert.equal(createHash('sha1').update('blob '+data.length+'\0').update(data).digest('hex'),expected[face],face+' font bytes changed');
 }
 for(const family of ['inter','lora'])assert.match(readFileSync('assets/fonts/'+family+'-OFL.txt','utf8'),/SIL Open Font License/);
});
test('all app-owned text and inputs use the explicit typography components',()=>{
 const files=['App.js',...['screens','components','lib'].flatMap(dir=>readdirSync(dir).filter(n=>n.endsWith('.js')).map(n=>join(dir,n)))];
 const allowed=new Set(['components/Typography.js','components/FontGate.js']);
 for(const path of files){
   if(allowed.has(path))continue;
   const source=readFileSync(path,'utf8');
   for(const m of source.matchAll(/import\s*\{([^}]+)\}\s*from\s*['"]react-native['"]/g))assert.doesNotMatch(m[1],/\bText(?:Input)?\b/,path+' imports unthemed native text');
   assert.doesNotMatch(source,/from\s*['"]react-native-paper['"]/,path+' introduces unthemed Paper UI');
 }
});
