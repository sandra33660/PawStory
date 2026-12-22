import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import { buildHealthPdf } from './healthPdf.mjs';
export async function exportHealth(animal,reminders,events,weights) {
  const pdf=buildHealthPdf(animal,reminders,events,weights);
  if (Platform.OS==='web') {
    const url=URL.createObjectURL(new Blob([pdf],{type:'application/pdf'}));
    const a=document.createElement('a');a.href=url;a.download='pawstory-carnet.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);return;
  }
  if (!(await Sharing.isAvailableAsync())) throw new Error('Partage non disponible sur cet appareil.');
  const uri=FileSystem.cacheDirectory+'pawstory-carnet-'+Date.now()+'.pdf';
  await FileSystem.writeAsStringAsync(uri,pdf,{encoding:FileSystem.EncodingType.UTF8});
  try { await Sharing.shareAsync(uri,{mimeType:'application/pdf',UTI:'com.adobe.pdf',dialogTitle:'Carnet santé PawStory'}); }
  finally { await FileSystem.deleteAsync(uri,{idempotent:true}).catch(()=>{}); }
}
