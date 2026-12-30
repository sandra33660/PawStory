import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system/legacy';
import { manipulateAsync,SaveFormat } from 'expo-image-manipulator';
import { Platform } from 'react-native';
import { signedPhoto } from '../lib/photos';
import { memoryBookHtml,memoryPosterHtml } from './lifeModel.mjs';
export const maximumBookEntries=20,maximumBookPhotos=40,maximumPosterPhotos=9;
const maximumEncodedBytes=20*1024*1024;
async function exportPhotoPdf(animal,entries,{includeLocation=false,poster=false,theme='cream',includeCaptions=true}={}){
 if(!entries.length||entries.length>maximumBookEntries)throw Error('Sélectionnez entre 1 et 20 souvenirs.');
 const count=entries.reduce((sum,e)=>sum+(e.photos?.length||0),0);
 if(poster&&(!count||count>maximumPosterPhotos))throw Error('Choisissez entre 1 et 9 photos pour une affiche.');
 if(!poster&&count>maximumBookPhotos)throw Error('Limitez votre sélection à 40 photos par livre.');
 if(Platform.OS==='web')throw Error('Export photo disponible depuis l’application mobile.');
 if(!(await Sharing.isAvailableAsync()))throw Error('Partage non disponible sur cet appareil.');
 let encoded=0;
 const assembled=[];
 for(const entry of [...entries].sort((a,b)=>String(a.entry_date||'').localeCompare(String(b.entry_date||'')))){
   const images=[];
   for(const photo of entry.photos||[]){
     const url=await signedPhoto(photo.path);
     if(!url)throw Error('Une photo du livre est indisponible. Réessayez.');
     const source=FileSystem.cacheDirectory+'paw-book-source-'+Date.now()+'-'+Math.random().toString(36).slice(2);
     let resized=null;
     try{
       const dl=await FileSystem.downloadAsync(url,source);
       if(dl.status<200||dl.status>=300)throw Error('Une photo du livre est indisponible.');
       const img=await manipulateAsync(dl.uri,[{resize:{width:1000}}],{compress:0.72,format:SaveFormat.JPEG,base64:true});
       resized=img.uri; if(!img.base64)throw Error('Impossible de convertir une photo.');
       encoded+=img.base64.length;if(encoded>maximumEncodedBytes)throw Error('Livre trop volumineux : réduisez la sélection.');
       images.push('data:image/jpeg;base64,'+img.base64);
     }finally{
       await FileSystem.deleteAsync(source,{idempotent:true}).catch(()=>{});
       if(resized&&resized!==source)await FileSystem.deleteAsync(resized,{idempotent:true}).catch(()=>{});
     }
   }
   assembled.push({...entry,images});
 }
 const {uri}=await Print.printToFileAsync({html:poster?memoryPosterHtml(animal.name,assembled,{theme,includeCaptions}):memoryBookHtml(animal.name,assembled,{includeLocation}),width:595,height:842});
 try{await Sharing.shareAsync(uri,{mimeType:'application/pdf',UTI:'com.adobe.pdf',dialogTitle:poster?'Affiche souvenir PawStory':'Livre des souvenirs PawStory'});}
 finally{await FileSystem.deleteAsync(uri,{idempotent:true}).catch(()=>{});}
}

export const exportMemoryBook=(animal,entries,includeLocation=false)=>exportPhotoPdf(animal,entries,{includeLocation});
export const exportMemoryPoster=(animal,entries,theme='cream',includeCaptions=true)=>exportPhotoPdf(animal,entries,{poster:true,theme,includeCaptions});
