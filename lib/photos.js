import { decode } from 'base64-arraybuffer';
import * as FileSystem from 'expo-file-system/legacy';
import { Platform } from 'react-native';
import { supabase } from './supabase';
import {classifyPhoto,photoLimit} from '../utils/photoPolicy.mjs';
export function photoPath(value) {
  if (!value) return null;
  if (!/^https?:\/\//i.test(value)) return value;
  const match = value.match(/\/storage\/v1\/object\/(?:public|sign|authenticated)\/photos\/([^?]+)/);
  if (!match) return null;
  try { return decodeURIComponent(match[1]); } catch { return null; }
}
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
    const response=await fetch(uri);if(!response.ok)throw Error('Impossible de lire la photo.');
    const declared=Number(response.headers.get('content-length'));if(declared>photoLimit)throw Error('Photo trop volumineuse (10 Mo maximum).');
    bytes=new Uint8Array(await response.arrayBuffer());
  }else{
    const info=await FileSystem.getInfoAsync(uri);if(info.exists&&info.size>photoLimit)throw Error('Photo trop volumineuse (10 Mo maximum).');
    bytes=new Uint8Array(decode(await FileSystem.readAsStringAsync(uri,{encoding:'base64'})));
  }
  const format=classifyPhoto(bytes,mimeType);
  const path=userId+'/'+Date.now()+'-'+Math.random().toString(36).slice(2)+'.'+format.extension;
  const { error } = await supabase.storage.from('photos').upload(path,bytes.buffer,{contentType:format.mimeType,upsert:false});
  if (error) throw error;
  return path;
}
export async function removePhotos(values) {
  const paths = [...new Set(values.map(photoPath).filter(Boolean))];
  if (!paths.length) return;
  const { error } = await supabase.storage.from('photos').remove(paths);
  if (error) throw error;
}
