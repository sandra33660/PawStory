import React,{useEffect,useRef,useState} from 'react';
import LineIcon, { Emblem, iconFor, symbolLabels } from '../components/LineIcon';
import { View, ScrollView, TouchableOpacity, Image, ActivityIndicator, Platform, Alert, Linking } from 'react-native';
import { Text, TextInput } from '../components/Typography';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as ImagePicker from 'expo-image-picker';
import {supabase} from '../lib/supabase';
import {useAnimals} from '../lib/AnimalContext';
import {archivePatch,restorePatch} from '../utils/lifeModel.mjs';
import {pauseAnimalNotifications,syncHealthNotifications} from '../utils/notifications';
import {uploadPhoto,removePhotos} from '../lib/photos';
import {formatDateFR,toSupabaseDate,localDate} from '../utils/dateUtils';
import globalStyles from '../styles/global';
import {colors} from '../constants/colors';

const empty=()=>({name:'',nickname:'',species:'Chien',breed:'',birthdate:null,weight:'',vet_name:'',vet_phone:'',pathologies:''});
const fields=[['Nom *','name'],['Surnom','nickname'],['Espèce *','species'],['Race','breed'],['Poids (kg)','weight'],['Vétérinaire','vet_name'],['Téléphone véto','vet_phone'],['Pathologies','pathologies']];
const currentAge=(v)=>{if(!v)return '';const b=localDate(v),now=new Date();let months=(now.getFullYear()-b.getFullYear())*12+now.getMonth()-b.getMonth();if(now.getDate()<b.getDate())months--;return months<12?Math.max(0,months)+' mois':Math.floor(months/12)+' ans';};
export default function AnimalProfile({onGuide,onJournal,forceCreate,onCreateDone}) {
  const {animal,animals,userId,refresh,loading}=useAnimals();
  const inFlight=useRef(false),mounted=useRef(true);
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;};},[]);
  const [form,setForm]=useState(null),[creating,setCreating]=useState(false),[picker,setPicker]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
  useEffect(()=>{setForm(null);setCreating(false);setError('');},[animal?.id]);
  useEffect(()=>{if(forceCreate){setForm(empty());setCreating(true);}},[forceCreate]);
  const startAdd=()=>{setCreating(true);setForm(empty());setError('');};
  const cancel=()=>{setForm(null);setCreating(false);onCreateDone?.();};
  const save=async()=>{
    if(inFlight.current)return;inFlight.current=true;setBusy(true);setError('');
    try{
      if(!form.name.trim()||!form.species.trim())throw new Error('Le nom et l’espèce sont obligatoires.');
      const w=form.weight.trim()===''?null:Number(form.weight.replace(',','.'));
      if(w!==null&&(!Number.isFinite(w)||w<=0||w>=10000))throw new Error('Indiquez un poids positif inférieur à 10 000 kg.');
      const {id,photo_url,photo_display,user_id,...rest}=form;
      const payload={};for(const [,key] of fields)payload[key]=key==='weight'?w:String(rest[key]||'').trim();
      if(form.birthdate&&(!/^\d{4}-\d{2}-\d{2}$/.test(form.birthdate)||toSupabaseDate(localDate(form.birthdate))!==form.birthdate||form.birthdate>toSupabaseDate(new Date())))throw Error('Choisissez une date de naissance valide, passée ou aujourd’hui.');
      payload.birthdate=form.birthdate||null;
      const result=creating?await supabase.from('animals').insert({...payload,user_id:userId}).select().single():await supabase.from('animals').update(payload).eq('id',animal.id).eq('user_id',userId).select().single();
      if(result.error)throw result.error;
      cancel();
      try{await refresh(result.data.id);}catch{setError('Fiche enregistrée, actualisation non confirmée. Réessayez le chargement.');}
    }catch(e){setError(e.message);}finally{inFlight.current=false;setBusy(false);}
  };
  const changePhoto=async()=>{
    if(!animal||inFlight.current)return;inFlight.current=true;setBusy(true);setError('');
    let path=null,mutationStarted=false;
    try{
      // Images only: the system picker grants access to the chosen file.
      const pick=await ImagePicker.launchImageLibraryAsync({mediaTypes:['images'],allowsEditing:true,aspect:[1,1],quality:0.7});
      if(pick.canceled||!mounted.current)return;
      path=await uploadPhoto(pick.assets[0].uri,userId,pick.assets[0].mimeType);
      if(!mounted.current){await removePhotos([path],userId).catch(()=>{});return;}
      mutationStarted=true;
      const {error}=await supabase.from('animals').update({photo_url:path}).eq('id',animal.id).eq('user_id',userId).select().single();
      if(error)throw error;
      await refresh(animal.id);
      if(animal.photo_url)await removePhotos([animal.photo_url],userId).catch(()=>setError('Photo changée, ancienne photo non supprimée.'));
    }catch(e){
      // A transport failure can conceal a successful update. Never compensate
      // by deleting the file once a row mutation may have reached the server.
      if(path&&!mutationStarted)await removePhotos([path],userId).catch(()=>{});
      setError(mutationStarted?'Modification de photo non confirmée. Actualisez la fiche avant de réessayer.':e.message);
    }finally{inFlight.current=false;setBusy(false);}
  };
  const changePreferences=async(patch)=>{
    if(!animal||inFlight.current)return;inFlight.current=true;setBusy(true);setError('');
    let updated=false, cancellationError=null;
    try{
      let reminderIds=[];
      if(patch.care_paused){
        const result=await supabase.from('health_reminders').select('id').eq('animal_id',animal.id);
        if(result.error)throw result.error;
        reminderIds=result.data.map(r=>r.id);
      }
      const result=await supabase.from('animals').update(patch).eq('id',animal.id).eq('user_id',userId).select().single();
      if(result.error)throw result.error;
      updated=true;
      if(patch.care_paused)await pauseAnimalNotifications(animal.id,reminderIds).catch(e=>{cancellationError=e;});
      await refresh(animal.id);
      if('care_paused' in patch){
        try{await syncHealthNotifications(userId);cancellationError=null;}catch(e){cancellationError=e;}
      }
      if(cancellationError)setError('Préférence enregistrée, mais les notifications de cet appareil n’ont pas pu être vérifiées. Ouvrez à nouveau l’app dès que possible.');
    }catch(e){setError(updated?'Préférence enregistrée, actualisation non confirmée. '+e.message:e.message);}finally{setBusy(false);}
  };
  const confirmArchive=()=>Alert.alert('Choisir un espace privé','Votre journal, vos photos et vos documents seront conservés. Les rappels et souvenirs automatiques seront désactivés pour cet animal.',[
    {text:'Annuler',style:'cancel'},
    {text:'Archiver le profil',onPress:()=>changePreferences(archivePatch('archive'))},
    {text:'Créer un espace souvenir',onPress:()=>changePreferences(archivePatch('memorial'))}
  ]);
  const resume=()=>Alert.alert('Réactiver les rappels ?', 'Les rappels non terminés seront à nouveau pris en compte. Vérifiez les anciennes échéances.',[
    {text:'Annuler',style:'cancel'},{text:'Réactiver',onPress:()=>changePreferences({care_paused:false})}
  ]);
  const vetCall=()=>{
    const number=String(animal?.vet_phone||'').trim();
    if(!/^[+\d][\d\s().-]{5,24}$/.test(number)){setError('Le numéro du vétérinaire n’est pas renseigné ou est invalide.');return;}
    Linking.openURL('tel:'+number.replace(/[^\d+]/g,'')).catch(()=>setError('Impossible d’ouvrir le téléphone.'));
  };
  const button=(label,fn)=> <TouchableOpacity disabled={busy} onPress={fn} style={[globalStyles.btn,{backgroundColor:colors.primary,marginTop:10}]}><Text style={globalStyles.btnText}>{label}</Text></TouchableOpacity>;
  if(loading)return <View style={globalStyles.center}><ActivityIndicator/></View>;
  return <ScrollView keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets={Platform.OS==='ios'} style={{backgroundColor:colors.background}} contentContainerStyle={{padding:20,paddingBottom:40}}>
    {error?<Text accessibilityRole="alert" style={{color:colors.urgent,marginBottom:8}}>{error}</Text>:null}
    {form?<><Text style={globalStyles.title}>{creating?'Ajouter un compagnon':'Modifier la fiche'}</Text>
      {fields.map(([label,key])=><View key={key} style={{marginBottom:10}}><Text style={globalStyles.infoLabel}>{label}</Text><TextInput accessibilityLabel={label} style={globalStyles.input} value={String(form[key]??'')} onChangeText={v=>setForm(f=>({...f,[key]:v}))} keyboardType={key==='weight'?'decimal-pad':'default'}/></View>)}
      <Text style={globalStyles.infoLabel}>Date de naissance</Text>
      {Platform.OS==='web'?<TextInput style={globalStyles.input} value={form.birthdate||''} placeholder="AAAA-MM-JJ" onChangeText={birthdate=>setForm(f=>({...f,birthdate}))}/>:<>
       <TouchableOpacity style={globalStyles.input} onPress={()=>setPicker(true)}><Text>{form.birthdate?formatDateFR(form.birthdate):'Choisir la date'}</Text></TouchableOpacity>
       {picker?<DateTimePicker value={localDate(form.birthdate)} mode="date" maximumDate={new Date()} onChange={(event,date)=>{setPicker(false);if(date&&event.type!=='dismissed')setForm(f=>({...f,birthdate:toSupabaseDate(date)}));}}/>:null}</>}
      {button('Enregistrer',save)}<TouchableOpacity onPress={cancel} style={{padding:16}}><Text>Annuler</Text></TouchableOpacity>
    </>:!animal?<><Text style={globalStyles.title}>Aucun compagnon</Text>{button('+ Ajouter un animal',startAdd)}</>:<>
      <TouchableOpacity onPress={changePhoto} style={{alignSelf:'center'}} disabled={busy}>
        {animal.photo_display?<Image source={{uri:animal.photo_display}} style={{width:110,height:110,borderRadius:55}}/>:<View style={[globalStyles.emblem,{width:110,height:110,borderRadius:55,marginBottom:8}]}><LineIcon name="paw" size={42}/></View>}
        <Text style={{color:colors.primary,textAlign:'center'}}>Modifier la photo</Text>
      </TouchableOpacity>
      <Text style={{color:colors.textMedium,fontSize:13,textAlign:'center',marginTop:8}}>Choisissez une photo de votre compagnon. Évitez les documents humains, les informations sensibles et les personnes sans leur accord.</Text>
      <Text style={[globalStyles.title,{textAlign:'center',marginTop:8}]}>{animal.name}</Text><Text style={{textAlign:'center',marginBottom:16}}>{animal.species}{animal.archived_at?' · Profil archivé':(' · '+currentAge(animal.birthdate))}</Text>
      {fields.filter(([,k])=>animal[k]!=null&&animal[k]!=='').map(([label,key])=><View key={key} style={globalStyles.infoCard}><View><Text style={globalStyles.infoLabel}>{label}</Text><Text style={globalStyles.infoValue}>{animal[key]}{key==='weight'?' kg':''}</Text></View></View>)}
      {animal.birthdate?<View style={globalStyles.infoCard}><Text>Date de naissance : {formatDateFR(animal.birthdate)}</Text></View>:null}
      {button('Voir le journal et l’album',onJournal)}
      {animal.vet_phone&&!animal.archived_at?button('Ouvrir le numéro du vétérinaire',vetCall):null}
      <View style={[globalStyles.card,{padding:16,marginTop:16}]}>
        <Text style={{fontWeight:'600',color:colors.textDark,marginBottom:8}}>Préférences de ce compagnon</Text>
        {animal.archived_at?<><Text style={{color:colors.textMedium,lineHeight:20}}>Ce profil est privé et en archive. Aucun rappel de soins, ni souvenir automatique. Le journal reste accessible quand vous le souhaitez.</Text>
          {button('Restaurer le profil (rappels en pause)',()=>changePreferences(restorePatch()))}</>:<>
          <Text style={{color:colors.textMedium,lineHeight:20}}>{animal.care_paused?'Rappels en pause.':'Rappels actifs.'} {animal.hide_memories?'Souvenirs automatiques masqués.':'Souvenirs automatiques affichés.'}</Text>
          {animal.care_paused?button('Réactiver les rappels',resume):button('Mettre les rappels en pause',()=>changePreferences({care_paused:true}))}
          {button(animal.hide_memories?'Afficher les souvenirs automatiques':'Masquer les souvenirs automatiques',()=>changePreferences({hide_memories:!animal.hide_memories}))}
          {button('Archiver / espace souvenir',confirmArchive)}
        </>}
      </View>
      {button('Modifier la fiche',()=>{setForm({...empty(),...animal,weight:animal.weight?.toString()||''});setCreating(false);})}
      {button('+ Ajouter un autre animal',startAdd)}{button('Guide de soins',onGuide)}
    </>}
  </ScrollView>;
}
