import test from 'node:test';
import assert from 'node:assert/strict';
import { colors } from '../constants/colors.js';
function luminance(hex) {
  const values=hex.slice(1).match(/.{2}/g).map(x=>parseInt(x,16)/255).map(v=>v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4);
  return values[0]*0.2126+values[1]*0.7152+values[2]*0.0722;
}
function ratio(a,b){const l=[luminance(a),luminance(b)].sort((x,y)=>y-x);return (l[0]+0.05)/(l[1]+0.05);}
test('Carnet palette provides WCAG AA contrast for the intended text pairs',()=>{
  for(const [a,b] of Object.entries({textDark:'background',textMedium:'card',textLight:'background',textDisabled:'card',primary:'primaryLight',urgent:'urgentLight'})) {
    assert.ok(ratio(colors[a],colors[b])>=4.5,a+' on '+b);
  }
  for(const b of ['primary','health','journal','urgent'])assert.ok(ratio('#FFFFFF',colors[b])>=4.5,'white on '+b);
});
