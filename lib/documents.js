import { decode } from 'base64-arraybuffer';
import * as FileSystem from 'expo-file-system/legacy';
import * as DocumentPicker from 'expo-document-picker';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import { supabase } from './supabase';
import {withTemporaryFile} from '../utils/tempFile.mjs';
import {boundedResponseBytes,checkFileLength} from '../utils/fileLimits.mjs';
import { classifyDocument,documentLimit,normalizeDocName } from '../utils/lifeModel.mjs';

const bucket=()=>supabase.storage.from('health-documents');
export async function chooseDocument(){
  const choice=await DocumentPicker.getDocumentAsync({type:['application/pdf','image/jpeg','image/png'],multiple:false,copyToCacheDirectory:true});
  if(choice.canceled)return null;
  const asset=choice.assets[0];
  try{checkFileLength(asset.size,documentLimit);}catch(e){await discardPickedDocument(asset);throw e;}
  return asset;
}
export async function storeDocument({asset,animalId,userId,title,kind,date}) {
  if(!asset||!animalId||!userId)throw new Error('Document ou animal absent.');
  let bytes;
  if(Platform.OS==='web'){
    bytes=await boundedResponseBytes(await fetch(asset.uri),documentLimit);
  }else{
    const info=await FileSystem.getInfoAsync(asset.uri);if(!info.exists||!Number.isFinite(info.size))throw Error('Impossible de vérifier la taille du document.');
    checkFileLength(info.size,documentLimit);
    bytes=new Uint8Array(decode(await FileSystem.readAsStringAsync(asset.uri,{encoding:'base64'})));
  }
  const format=classifyDocument(bytes,asset.mimeType);
  const filename=normalizeDocName(asset.name,format.extension);
  const path=userId+'/'+animalId+'/'+Date.now()+'-'+Math.random().toString(36).slice(2)+'.'+format.extension;
  const upload=await bucket().upload(path,bytes.buffer,{contentType:format.mimeType,cacheControl:'0',upsert:false});
  if(upload.error)throw upload.error;
  const result=await supabase.from('health_documents').insert({animal_id:animalId,title:title.trim(),kind,document_date:date||null,storage_path:path,file_name:filename,mime_type:format.mimeType,byte_size:format.size}).select().single();
  if(result.error){
    // A response lost after INSERT must not delete its attached file.
    // Keep the private upload and ask for a refresh instead.
    throw new Error('Enregistrement non confirmé. Actualisez la liste avant de réessayer ; le fichier privé a été conservé par précaution.');
  }
  return result.data;
}
export async function deleteDocument(doc,animalId){
  // Remove the object first. Repeating this operation is safe if removal succeeded but metadata deletion failed.
  const removed=await bucket().remove([doc.storage_path]);if(removed.error)throw removed.error;
  const result=await supabase.from('health_documents').delete().eq('id',doc.id).eq('animal_id',animalId).select().single();
  if(result.error)throw new Error('Fichier retiré; suppression de la fiche non confirmée. Réessayez.');
}
export async function exportDocument(doc){
  const {data,error}=await bucket().createSignedUrl(doc.storage_path,60);
  if(error)throw error;
  if(Platform.OS==='web'){
    const response=await fetch(data.signedUrl,{cache:'no-store'});
    const bytes=await boundedResponseBytes(response,documentLimit);
    const blob=new Blob([bytes],{type:doc.mime_type});const url=URL.createObjectURL(blob);const anchor=document.createElement('a');anchor.href=url;anchor.download=doc.file_name;anchor.click();setTimeout(()=>URL.revokeObjectURL(url),2000);return;
  }
  if(!(await Sharing.isAvailableAsync()))throw Error('Partage non disponible sur cet appareil.');
  const suffix=doc.mime_type==='application/pdf'?'pdf':doc.mime_type==='image/png'?'png':'jpg';
  // No user-supplied path segments. Never pass a signed URL to another app.
  const local=FileSystem.cacheDirectory+'paw-health-'+Date.now()+'.'+suffix;
  await withTemporaryFile(local,path=>FileSystem.deleteAsync(path,{idempotent:true}),async path=>{
    const result=await FileSystem.downloadAsync(data.signedUrl,path);
    if(result.status<200||result.status>=300)throw Error('Document indisponible.');
    await Sharing.shareAsync(path,{mimeType:doc.mime_type,dialogTitle:'Exporter le document choisi'});
  });
}

export async function discardPickedDocument(asset){
  if(Platform.OS==='web'||!asset?.uri||!FileSystem.cacheDirectory)return;
  // Only remove the app-owned copied import, never the user's original document.
  if(asset.uri.startsWith(FileSystem.cacheDirectory))await FileSystem.deleteAsync(asset.uri,{idempotent:true}).catch(()=>{});
}
