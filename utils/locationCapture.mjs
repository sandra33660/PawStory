import {parseCoordinates} from './placesModel.mjs';

// Dependency-injected for permission/timeout tests. Only call from explicit
// UI actions; one foreground request, no watcher, no backend.
export async function capturePointWithLocation(location,{timeoutMs=20000}={}){
 const permission=await location.requestForegroundPermissionsAsync();
 if(permission.status!=='granted')throw Error('Position non autorisée. Vous pouvez saisir un lieu manuellement.');
 if(!(await location.hasServicesEnabledAsync()))throw Error('La localisation est désactivée. Saisissez plutôt un lieu manuellement.');
 let timer;
 try{
   const result=await Promise.race([location.getCurrentPositionAsync({accuracy:location.Accuracy.Balanced}),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Position indisponible après 20 secondes. Saisissez un lieu manuellement.')),timeoutMs);})]);
   return parseCoordinates(result.coords.latitude,result.coords.longitude,{precision:3});
 }finally{clearTimeout(timer);}
}
