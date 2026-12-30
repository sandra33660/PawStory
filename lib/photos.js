import { decode } from 'base64-arraybuffer';
import * as FileSystem from 'expo-file-system/legacy';
import { Platform } from 'react-native';
import { supabase } from './supabase';
import {classifyPhoto,photoLimit} from '../utils/photoPolicy.mjs';
import {photoPath,safeUnreferencedPhotos} from '../utils/photoReferences.mjs';
import {boundedResponseBytes,checkFileLength} from '../utils/fileLimits.mjs';
export {photoPath};
export async function signedPhoto(value) {
  const path = photoPath(value);
  if (!path) return null;
  const { data, error } = await supabase.storage.from('photos').createSignedUrl(path, 3600);
  if (error) throw error;
  return data.signedUrl;
}
export async function signedPhotos(values = []) {
  return Promise.all(values.map(v=>signedPhoto(v).catch(()=>null)));
}
export async function uploadPhoto(uri,userId,mimeType) {
  let bytes;
  if (Platform.OS==='web'){
    bytes=await boundedResponseBytes(await fetch(uri),photoLimit);
  }else{
    const info=await FileSystem.getInfoAsync(uri);if(!info.exists||!Number.isFinite(info.size))throw Error('Impossible de vérifier la taille de la photo.');
    checkFileLength(info.size,photoLimit);
    bytes=new Uint8Array(decode(await FileSystem.readAsStringAsync(uri,{encoding:'base64'})));
  }
  const format=classifyPhoto(bytes,mimeType);
  const path=userId+'/'+Date.now()+'-'+Math.random().toString(36).slice(2)+'.'+format.extension;
  const { error } = await supabase.storage.from('photos').upload(path,bytes.buffer,{contentType:format.mimeType,cacheControl:'0',upsert:false});
  if (error) throw error;
  return path;
}
// Check references across all accessible owner rows, including archived pets.
// This prevents accidental deletion of a legacy photo shared by two records.
// A concurrent stale edit from another device cannot be made atomic here.
async function pagedRows(queryForPage){
 const result=[],pageSize=100;let total=null;
 for(let start=0;;start+=pageSize){
   const {data,error,count}=await queryForPage(start,start+pageSize-1);
   if(error)throw error;
   if(!Array.isArray(data)||!Number.isSafeInteger(count)||count<0||(total!=null&&total!==count))throw Error('Références des photos indisponibles ou modifiées.');
   total=count;result.push(...data);
   if(result.length===total)return result;
   if(data.length!==pageSize||result.length>total)throw Error('Vérification incomplète des références de photos.');
 }
}
export async function removePhotos(values,userId) {
  const {data:{user},error:authError}=await supabase.auth.getUser();
  if(authError||user?.id!==userId)throw Error('Session expirée : nettoyage non confirmé.');
  if(!values.length)return;
  const [animals,journal]=await Promise.all([
    pagedRows((from,to)=>supabase.from('animals').select('id,photo_url',{count:'exact'}).eq('user_id',userId).order('id').range(from,to)),
    pagedRows((from,to)=>supabase.from('journal_entries').select('id,photo_url,photo_paths,animals!inner(user_id)',{count:'exact'}).eq('animals.user_id',userId).order('id').range(from,to))
  ]);
  const paths=safeUnreferencedPhotos(values,userId,[...animals,...journal]);
  if(!paths.length)return;
  const {data:{user:current},error}=await supabase.auth.getUser();
  if(error||current?.id!==userId)throw Error('Session expirée : nettoyage non confirmé.');
  const removed=await supabase.storage.from('photos').remove(paths);
  if(removed.error)throw removed.error;
}
