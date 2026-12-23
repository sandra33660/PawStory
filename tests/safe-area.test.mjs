import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
test('one app frame uses measured safe area and resizes for keyboard',()=>{
 const app=readFileSync('App.js','utf8'),frame=readFileSync('components/AppFrame.js','utf8'),nav=readFileSync('components/BottomNav.js','utf8');
 assert.match(app,/<AppFrame>/);
 assert.doesNotMatch(app,/StatusBar\.currentHeight/);
 assert.match(frame,/SafeAreaProvider initialMetrics=\{initialWindowMetrics\}/);
 assert.match(frame,/\['top','left','right','bottom'\]/);
 assert.match(frame,/keyboardVisible\?\['top','left','right'\]/);
 assert.match(nav,/if\(keyboardVisible\)return null/);
 const config=JSON.parse(readFileSync('app.json','utf8')).expo;
 assert.equal(config.android.edgeToEdgeEnabled,true);
 assert.equal(config.android.softwareKeyboardLayoutMode,'resize');
});
test('input hints use app typeface, not native Samsung hint',()=>{
 const source=readFileSync('components/Typography.js','utf8');
 assert.match(source,/placeholder=""/);
 assert.match(source,/accessibilityLabel=\{accessibilityLabel\|\|placeholder\}/);
 assert.match(source,/pointerEvents="none"/);
 assert.match(source,/\{placeholder\}<\/Text>/);
 assert.match(source,/!current\?/);
});
