import test from 'node:test';
import assert from 'node:assert/strict';
import {parseCoordinates,projectPins,mapSearchTerms,placeCategories,searchMapUrl,osmPlaceUrl,placePayload} from '../utils/placesModel.mjs';
import {guideData,emergencySources,dialablePhone,sourcesCheckedOn} from '../utils/vetGuide.mjs';
import {memoryPosterHtml} from '../utils/lifeModel.mjs';
test('optional coordinates accept local decimal syntax, rounded GPS, valid boundaries only',()=>{
 assert.deepEqual(parseCoordinates(null,''),{latitude:null,longitude:null});
 assert.deepEqual(parseCoordinates('28,12345','-12,98765',{precision:3}),{latitude:28.123,longitude:-12.988});
 assert.deepEqual(parseCoordinates('0','0'),{latitude:0,longitude:0});
 for(const [a,b] of [['','2'],['91','3'],['2','181'],['Infinity','2'],['0x0','1'],['12abc','2']])assert.throws(()=>parseCoordinates(a,b));
});
test('external maps use explicit escaped links and no API endpoint',()=>{
 const google=new URL(searchMapUrl('google','beach','Ville &test ? x'));
 assert.equal(google.hostname,'www.google.com');assert.equal(google.pathname,'/maps/search/');assert.equal(google.searchParams.get('api'),'1');assert.equal(google.searchParams.get('query'),'plage chiens autorisés Ville &test ? x');
 const osm=new URL(searchMapUrl('osm','park','Ville fictive'));assert.equal(osm.hostname,'www.openstreetmap.org');assert.equal(osm.searchParams.get('query'),'Ville fictive');
 assert.throws(()=>searchMapUrl('nominatim','park','Ville'));assert.throws(()=>searchMapUrl('google','park',''));
 const marker=new URL(osmPlaceUrl({latitude:28.1,longitude:-12.2,location_label:'Ne pas transmettre ce titre'}));
 assert.equal(marker.searchParams.get('mlat'),'28.1');assert.equal(marker.searchParams.get('mlon'),'-12.2');assert.ok(!marker.href.includes('transmettre'));
 assert.equal(new URL(osmPlaceUrl({name:'Lieu fictif',locality:'Zone fictive'})).searchParams.get('query'),'Lieu fictif Zone fictive');
});
test('schematic points are bounded, optional and wrap the date line',()=>{
 const result=projectPins([{id:'x',latitude:0,longitude:179},{id:'y',latitude:1,longitude:-179},{id:'z',latitude:null,longitude:null},{id:'bad',latitude:92,longitude:0}]);
 assert.equal(result.length,2);assert.ok(result.every(p=>p.x>=0&&p.x<=100&&p.y>=0&&p.y<=100));assert.ok(result[0].x<result[1].x);
 assert.deepEqual(projectPins([{id:1,latitude:0,longitude:0}]).map(p=>[p.x,p.y]),[[50,50]]);
});
test('saved places need a user check and preserve uncertainty without making a claim',()=>{
 const base={name:'Lieu fictif',locality:'Zone fictive',category:'park',acceptance:'unknown',notes:'',favorite:true};
 const unknown=placePayload({...base,verified_on:'2020-01-01',method:'Sur place'},'2026-01-01');
 assert.equal(unknown.verified_on,null);assert.equal(unknown.method,null);
 assert.throws(()=>placePayload({...base,acceptance:'allowed'},'2026-01-01'));
 assert.throws(()=>placePayload({...base,acceptance:'allowed',method:'Sur place',verified_on:'2025-02-31'},'2026-01-01'));
 assert.throws(()=>placePayload({...base,acceptance:'conditional',method:'Sur place',verified_on:'2025-02-28'},'2026-01-01'));
 const valid=placePayload({...base,acceptance:'conditional',method:'Sur place',verified_on:'2025-02-28',notes:'Conditions à reconfirmer'},'2026-01-01');
 assert.equal(valid.acceptance,'conditional');assert.equal(valid.verified_on,'2025-02-28');assert.equal(valid.notes,'Conditions à reconfirmer');
});
test('guide references published HTTPS sources, contacts are explicit and dialing is constrained',()=>{
 assert.equal(sourcesCheckedOn,'2026-12-22');
 assert.ok(Object.keys(guideData).length>=6);
 for(const guide of Object.values(guideData)){assert.ok(guide.tranches.length);assert.ok(guide.sources.length);assert.ok(guide.sources.every(x=>new URL(x.url).protocol==='https:'));}
 assert.equal(dialablePhone('01 23 45 67 89'),'0123456789');
 assert.equal(dialablePhone('tel:+330123456789'),null);
 assert.equal(dialablePhone('*123#'),null);
 assert.equal(dialablePhone('+33 1 23 45 67 89'),'+33123456789');
 for(const p of emergencySources.poisons){assert.equal(dialablePhone(p.phone),p.phone);assert.equal(new URL(p.url).protocol,'https:');assert.ok(p.hours);}
});
test('print poster embeds chosen jpeg, escapes captions, never includes location/notes and bounds count',()=>{
 const synthetic={id:'x',title:'<animal>',entry_date:'2026-01-01',location_label:'PRIVATE-PLACE-FIXTURE',latitude:28.1,longitude:-12.2,content:'PRIVATE-NOTE-FIXTURE',images:['data:image/jpeg;base64,abc=']};
 const html=memoryPosterHtml('Animal & A',[synthetic],{theme:'nature'});
 assert.ok(html.includes('Animal &amp; A'));assert.ok(html.includes('&lt;animal&gt;'));assert.ok(html.includes('data:image/jpeg;base64,abc='));
 assert.ok(!html.includes('PRIVATE-PLACE-FIXTURE'));assert.ok(!html.includes('PRIVATE-NOTE-FIXTURE'));assert.ok(!html.includes('28.1'));
 assert.ok(!memoryPosterHtml('Animal A',[synthetic],{includeCaptions:false}).includes('&lt;animal&gt;'));
 assert.throws(()=>memoryPosterHtml('Animal A',[{...synthetic,images:Array(10).fill(synthetic.images[0])}]));
 assert.throws(()=>memoryPosterHtml('Animal A',[{...synthetic,images:['https://example.invalid/x'] }]));
});

test('hotel, boarding, restaurants and vacation rentals retain distinct explicit search intent',()=>{
 const locality='Saint-Émilion & zone ? #';
 const expected={
  hotel:'hôtel pour voyageurs acceptant les animaux de compagnie',
  boarding:'pension pour animaux garde chiens chats hôtel animalier',
  restaurant:'restaurant acceptant les animaux de compagnie',
  rental:'location de vacances pour voyageurs acceptant les animaux de compagnie'
 };
 for(const [key,term] of Object.entries(expected)){
  assert.equal(mapSearchTerms(key,locality),term+' '+locality);
  const url=new URL(searchMapUrl('google',key,locality));
  assert.equal(url.origin,'https://www.google.com');
  assert.equal(url.pathname,'/maps/search/');
  assert.equal(url.searchParams.get('query'),term+' '+locality);
  assert.equal([...url.searchParams.keys()].length,2);
  assert.equal(new URL(searchMapUrl('osm',key,locality)).searchParams.get('query'),locality);
 }
 assert.equal(placeCategories.filter(x=>x.key==='hotel').length,1);
 assert.equal(placeCategories.filter(x=>x.key==='boarding').length,1);
 assert.notEqual(expected.hotel,expected.boarding);
 const old={name:'Ancien hôtel',locality:'Zone fictive',category:'hotel',acceptance:'unknown',favorite:true};
 assert.equal(placePayload(old).category,'hotel');
 assert.equal(placePayload(old).favorite,true);
 assert.equal(placePayload({...old,category:'boarding'}).category,'boarding');
 assert.equal(placePayload({...old,category:'boarding'}).favorite,true);
 assert.throws(()=>placePayload({...old,category:'invalid'}));
});
