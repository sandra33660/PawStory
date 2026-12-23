export const placeCategories=[
 {key:'park',label:'Parcs / promenades',search:'parc chiens',hint:'Vérifiez les zones, la laisse et les horaires.'},
 {key:'beach',label:'Plages',search:'plage chiens autorisés',hint:'Les règles peuvent varier selon la saison, l’heure et la commune.'},
 {key:'hotel',label:'Hôtels acceptant les animaux',search:'hôtel pour voyageurs acceptant les animaux de compagnie',hint:'Hébergement pour vous et votre animal, pas une pension animale. Demandez les restrictions et les frais.'},
 {key:'boarding',label:'Pensions / garde d’animaux',search:'pension pour animaux garde chiens chats hôtel animalier',hint:'Hébergement ou garde de votre animal (pension canine ou féline, garderie). Vérifiez les espèces, les places et les conditions.'},
 {key:'restaurant',label:'Restaurants acceptant les animaux',search:'restaurant acceptant les animaux de compagnie',hint:'Confirmez l’accès en salle ou en terrasse, l’espèce et les conditions.'},
 {key:'rental',label:'Locations de vacances acceptant les animaux',search:'location de vacances pour voyageurs acceptant les animaux de compagnie',hint:'Gîte, appartement ou maison de vacances pour vous et votre animal. Vérifiez l’annonce, le contrat et les frais.'},
 {key:'other',label:'Autres lieux',search:'',hint:'Contactez le lieu et vérifiez les conditions pour votre animal.'},
];
export const acceptanceOptions=[{key:'unknown',label:'À vérifier'},{key:'allowed',label:'Accepté selon ma vérification'},{key:'conditional',label:'Sous conditions'},{key:'refused',label:'Non accepté'}];
export const verificationMethods=['Sur place','Téléphone / message','Site officiel du lieu','Règlement municipal'];
const clean=v=>String(v??'').trim();
export function parseCoordinates(lat,lon,{precision=4}={}){
 const a=clean(lat),b=clean(lon);
 if(!a&&!b)return {latitude:null,longitude:null};
 if(!a||!b)throw Error('Indiquez les deux coordonnées ou laissez-les vides.');
 const pattern=/^[+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)$/;
 if(!pattern.test(a)||!pattern.test(b))throw Error('Coordonnées invalides.');
 const latitude=Number(a.replace(',','.')),longitude=Number(b.replace(',','.'));
 if(!Number.isFinite(latitude)||!Number.isFinite(longitude)||latitude< -90||latitude>90||longitude< -180||longitude>180)throw Error('Latitude ou longitude hors limites.');
 const round=x=>Number(x.toFixed(precision));
 return {latitude:round(latitude),longitude:round(longitude)};
}
export function normalizeMapTerm(value){
 const t=clean(value);if(!t||t.length>160)throw Error('Saisissez une ville ou un lieu (160 caractères maximum).');return t;
}
export const radiusChoices=Object.freeze([5,10,25,50,100]);
export const defaultRadiusKm=10;
export function validateRadiusKm(radius){
 const value=Number(radius);if(!radiusChoices.includes(value))throw Error('Rayon invalide.');return value;
}
function validCenter(point){
 if(!point)throw Error('Choisissez un centre de recherche.');
 const c=parseCoordinates(point.latitude,point.longitude);if(c.latitude===null)throw Error('Choisissez un centre de recherche.');return c;
}
export function mapSearchTerms(category,locality,{radiusKm=null,center=null}={}){
 const p=center?validCenter(center):null;
 const loc=p?`${p.latitude}, ${p.longitude}`:normalizeMapTerm(locality);
 const cat=placeCategories.find(c=>c.key===category);
 if(!cat)throw Error('Catégorie inconnue.');
 if(radiusKm!=null){const r=validateRadiusKm(radiusKm);return [cat.search||'lieux',`dans un rayon de ${r} km autour de`,loc].join(' ');}
 return [cat.search,loc].filter(Boolean).join(' ');
}
export function searchMapUrl(provider,category,locality,options={}){
 const terms=mapSearchTerms(category,locality,options);
 if(provider==='google')return 'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(terms);
 if(provider==='osm')return options.center?osmAreaUrl(options.center,options.radiusKm??defaultRadiusKm):'https://www.openstreetmap.org/search?query='+encodeURIComponent(normalizeMapTerm(locality));
 throw Error('Cartographie inconnue.');
}
// Maps URLs have no strict radius parameter; OSM's viewport depends on
// screen dimensions and latitude. Approximate a useful map scale only.
export function osmAreaUrl(center,radiusKm){
 const p=validCenter(center),r=validateRadiusKm(radiusKm);
 const lat=Math.max(-85.0511,Math.min(85.0511,p.latitude));
 const latScale=Math.max(0.01,Math.cos(lat*Math.PI/180));
 const zoom=Math.max(2,Math.min(15,Math.floor(Math.log2(40075*latScale/(2*r)))));
 return 'https://www.openstreetmap.org/?mlat='+lat+'&mlon='+p.longitude+'#map='+zoom+'/'+lat+'/'+p.longitude;
}
const earthRadiusKm=6371.0088;
export function haversineKm(from,to){
 const a=validCenter(from),b=validCenter(to),rad=Math.PI/180;
 const dLat=(b.latitude-a.latitude)*rad,dLon=(b.longitude-a.longitude)*rad;
 const h=Math.sin(dLat/2)**2+Math.cos(a.latitude*rad)*Math.cos(b.latitude*rad)*Math.sin(dLon/2)**2;
 return 2*earthRadiusKm*Math.asin(Math.sqrt(Math.max(0,Math.min(1,h))));
}
// Local-only filtering, no geocoding or data mutation. Unknown coordinates
// remain discoverable as a separate group; they are never treated as nearby.
export function splitPlacesByRadius(rows,center,radiusKm){
 const p=validCenter(center),r=validateRadiusKm(radiusKm);
 const within=[],unknown=[];let outsideCount=0;
 for(const row of rows){
   let distanceKm;
   try{distanceKm=haversineKm(p,row);}catch{unknown.push(row);continue;}
   if(distanceKm<=r+1e-9)within.push({...row,distanceKm});else outsideCount++;
 }
 within.sort((a,b)=>a.distanceKm-b.distanceKm);
 return {within,unknown,outsideCount};
}
export function osmPlaceUrl(row){
 const c=parseCoordinates(row.latitude,row.longitude);
 if(c.latitude!==null){
   const a=c.latitude.toString(),b=c.longitude.toString();
   return 'https://www.openstreetmap.org/?mlat='+a+'&mlon='+b+'#map=15/'+a+'/'+b;
 }
 const t=normalizeMapTerm(row.location_label||[row.name,row.locality].filter(Boolean).join(' ').slice(0,160));
 return 'https://www.openstreetmap.org/search?query='+encodeURIComponent(t);
}
export function isValidDay(value){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
 const d=new Date(value+'T12:00:00Z');return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===value;
}
export function placePayload(input,today=new Date().toISOString().slice(0,10)){
 const name=clean(input.name),locality=clean(input.locality),notes=clean(input.notes);
 if(!name||name.length>120)throw Error('Indiquez un nom de 1 à 120 caractères.');
 if(locality.length>160||notes.length>1000)throw Error('Lieu ou notes trop longs.');
 const coords=parseCoordinates(input.latitude,input.longitude);
 if(!locality&&coords.latitude===null)throw Error('Indiquez une localité ou un repère.');
 if(!placeCategories.some(c=>c.key===input.category))throw Error('Catégorie invalide.');
 if(!acceptanceOptions.some(o=>o.key===input.acceptance))throw Error('Statut invalide.');
 const verified=input.acceptance!=='unknown';
 if(verified&&(!verificationMethods.includes(input.method)||!isValidDay(input.verified_on)||input.verified_on>today))throw Error('Ajoutez la date et la source de votre vérification.');
 if(input.acceptance==='conditional'&&!notes)throw Error('Précisez les conditions dans vos notes.');
 return {name,locality:locality||null,notes:notes||null,category:input.category,acceptance:input.acceptance,
   verified_on:verified?input.verified_on:null,method:verified?input.method:null,favorite:!!input.favorite,...coords};
}
// A private schematic, not a street map and not an itinerary. Wrap the dateline for compact pins.
export function projectPins(rows){
 const valid=[];
 for(const row of rows){
   try{const c=parseCoordinates(row.latitude,row.longitude);if(c.latitude!==null)valid.push({...row,...c});}catch{/* skip malformed older points */}
 }
 if(!valid.length)return [];
 const raw=valid.map(p=>p.longitude),wrap=Math.max(...raw)-Math.min(...raw)>180;
 const points=valid.map(r=>({...r,plotLon:wrap&&r.longitude<0?r.longitude+360:r.longitude}));
 const loX=Math.min(...points.map(p=>p.plotLon)),hiX=Math.max(...points.map(p=>p.plotLon));
 const loY=Math.min(...points.map(p=>p.latitude)),hiY=Math.max(...points.map(p=>p.latitude));
 return points.map(p=>({...p,x:hiX===loX?50:9+(p.plotLon-loX)/(hiX-loX)*82,y:hiY===loY?50:91-(p.latitude-loY)/(hiY-loY)*82}));
}
