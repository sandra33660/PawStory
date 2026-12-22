import * as Location from 'expo-location';
import { parseCoordinates } from './placesModel.mjs';
export async function captureApproximatePoint(){
 // This function is called only from an explicit tap. No tracking/background API.
 const permission=await Location.requestForegroundPermissionsAsync();
 if(permission.status!=='granted')throw Error('Position non autorisée. Vous pouvez saisir un lieu manuellement.');
 if(!(await Location.hasServicesEnabledAsync()))throw Error('La localisation est désactivée. Saisissez plutôt un lieu manuellement.');
 let timer;
 try{
   const result=await Promise.race([Location.getCurrentPositionAsync({accuracy:Location.Accuracy.Balanced}),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Position indisponible après 20 secondes. Saisissez un lieu manuellement.')),20000);})]);
   return parseCoordinates(result.coords.latitude,result.coords.longitude,{precision:3});
 }finally{clearTimeout(timer);}
}
