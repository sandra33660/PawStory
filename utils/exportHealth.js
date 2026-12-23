import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import {withTemporaryFile} from './tempFile.mjs';
import { buildHealthPdf } from './healthPdf.mjs';
export async function exportHealth(animal,reminders,events,weights) {
  const pdf=buildHealthPdf(animal,reminders,events,weights);
  if (Platform.OS==='web') {
    const url=URL.createObjectURL(new Blob([pdf],{type:'application/pdf'}));
    const a=document.createElement('a');a.href=url;a.download='pawstory-carnet.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);return;
  }
  if (!(await Sharing.isAvailableAsync())) throw new Error('Partage non disponible sur cet appareil.');
  const uri=FileSystem.cacheDirectory+'pawstory-carnet-'+Date.now()+'.pdf';
  await withTemporaryFile(uri,path=>FileSystem.deleteAsync(path,{idempotent:true}),async path=>{
    await FileSystem.writeAsStringAsync(path,pdf,{encoding:FileSystem.EncodingType.UTF8});
    await Sharing.shareAsync(path,{mimeType:'application/pdf',UTI:'com.adobe.pdf',dialogTitle:'Carnet santé PawStory'});
  });
}
