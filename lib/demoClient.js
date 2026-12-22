import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system/legacy';
import { encode } from 'base64-arraybuffer';
import { createDemoDb,DEMO_USER } from './demoStore.mjs';
const storeKey='pawstory-beta-local-v1';
const db=createDemoDb({read:()=>AsyncStorage.getItem(storeKey),write:value=>AsyncStorage.setItem(storeKey,value)});
const root=()=>FileSystem.documentDirectory+'pawstory-demo-files/';
const fail=e=>({data:null,error:e instanceof Error?e:new Error(String(e))});
function safePath(bucket,path){
 if(!['photos','health-documents'].includes(bucket)||typeof path!=='string')throw Error('Fichier local invalide.');
 const parts=path.split('/');
 if(parts.length<2||parts[0]!==DEMO_USER.id||parts.some(part=>!part||part==='.'||part==='..'||!/^[A-Za-z0-9._-]+$/.test(part)))throw Error('Chemin local invalide.');
 return root()+bucket+'/'+parts.join('/');
}
function storageBucket(bucket){return {
 async upload(path,data,{upsert=false}={}){
   try{
     const uri=safePath(bucket,path),folder=uri.slice(0,uri.lastIndexOf('/')+1);
     if(!(await FileSystem.getInfoAsync(folder)).exists)await FileSystem.makeDirectoryAsync(folder,{intermediates:true});
     if(!upsert&&(await FileSystem.getInfoAsync(uri)).exists)throw Error('Ce fichier existe déjà.');
     const bytes=data instanceof ArrayBuffer?data:data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength);
     await FileSystem.writeAsStringAsync(uri,encode(bytes),{encoding:FileSystem.EncodingType.Base64});return {data:{path},error:null};
   }catch(e){return fail(e);}
 },
 async createSignedUrl(path){try{const uri=safePath(bucket,path);if(!(await FileSystem.getInfoAsync(uri)).exists)throw Error('Photo ou document local absent.');return {data:{signedUrl:uri},error:null};}catch(e){return fail(e);}},
 async remove(paths){try{for(const path of paths)await FileSystem.deleteAsync(safePath(bucket,path),{idempotent:true});return {data:paths,error:null};}catch(e){return fail(e);}}
};}
export async function resetDemo(){
 try{await FileSystem.deleteAsync(root(),{idempotent:true});await AsyncStorage.removeItem('paw-selected-'+DEMO_USER.id);return await db.reset();}catch(e){return fail(e);}
}
export const demoClient={
 from:db.from,rpc:db.rpc,storage:{from:storageBucket},
 auth:{getUser:async()=>({data:{user:DEMO_USER},error:null}),getSession:async()=>({data:{session:{user:DEMO_USER}},error:null}),startAutoRefresh(){},stopAutoRefresh(){},onAuthStateChange(){return {data:{subscription:{unsubscribe(){}}}};},signOut:async()=>({error:null})},
 functions:{invoke:async name=>name==='delete-account'?resetDemo():fail('Fonction non disponible hors ligne.')},
};
