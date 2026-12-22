import React,{useEffect,useState} from 'react';
import {View,Text,ScrollView,TextInput,TouchableOpacity,Image,ActivityIndicator,Platform} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as ImagePicker from 'expo-image-picker';
import {supabase} from '../lib/supabase';
import {useAnimals} from '../lib/AnimalContext';
import {uploadPhoto,removePhotos} from '../lib/photos';
import {formatDateFR,toSupabaseDate,localDate} from '../utils/dateUtils';
import globalStyles from '../styles/global';
import {colors} from '../constants/colors';

const empty=()=>({name:'',nickname:'',species:'Chien',breed:'',birthdate:null,weight:'',vet_name:'',vet_phone:'',pathologies:''});
const fields=[['Nom *','name'],['Surnom','nickname'],['Espèce *','species'],['Race','breed'],['Poids (kg)','weight'],['Vétérinaire','vet_name'],['Téléphone véto','vet_phone'],['Pathologies','pathologies']];
const currentAge=(v)=>{if(!v)return '';const b=localDate(v),now=new Date();let months=(now.getFullYear()-b.getFullYear())*12+now.getMonth()-b.getMonth();if(now.getDate()<b.getDate())months--;return months<12?Math.max(0,months)+' mois':Math.floor(months/12)+' ans';};
export default function AnimalProfile({onGuide,onJournal,forceCreate,onCreateDone}) {
  const {animal,animals,userId,refresh,loading}=useAnimals();
  const [form,setForm]=useState(null),[creating,setCreating]=useState(false),[picker,setPicker]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
  useEffect(()=>{setForm(null);setCreating(false);setError('');},[animal?.id]);
  useEffect(()=>{if(forceCreate){setForm(empty());setCreating(true);}},[forceCreate]);
  const startAdd=()=>{setCreating(true);setForm(empty());setError('');};
  const cancel=()=>{setForm(null);setCreating(false);onCreateDone?.();};
  const save=async()=>{
    if(busy)return;setBusy(true);setError('');
    try{
      if(!form.name.trim()||!form.species.trim())throw new Error('Le nom et l’espèce sont obligatoires.');
      const w=form.weight.trim()===''?null:Number(form.weight.replace(',','.'));
      if(w!==null&&(!Number.isFinite(w)||w<=0))throw new Error('Le poids doit être positif.');
      const {id,photo_url,photo_display,user_id,...rest}=form;
      const payload={};for(const [,key] of fields)payload[key]=key==='weight'?w:String(rest[key]||'').trim();
      payload.birthdate=form.birthdate||null;
      const result=creating?await supabase.from('animals').insert({...payload,user_id:userId}).select().single():await supabase.from('animals').update(payload).eq('id',animal.id).eq('user_id',userId).select().single();
      if(result.error)throw result.error;
      await refresh(result.data.id);cancel();
    }catch(e){setError(e.message);}finally{setBusy(false);}
  };
  const changePhoto=async()=>{
    if(!animal||busy)return;
    const permission=await ImagePicker.requestMediaLibraryPermissionsAsync();
    if(permission.status!=='granted'){setError('Autorisez l’accès aux photos pour continuer.');return;}
    const pick=await ImagePicker.launchImageLibraryAsync({mediaTypes:['images'],allowsEditing:true,aspect:[1,1],quality:0.7});
    if(pick.canceled)return;setBusy(true);setError('');
    let path=null,committed=false;
    try{
      path=await uploadPhoto(pick.assets[0].uri,userId,pick.assets[0].mimeType);
      const {error}=await supabase.from('animals').update({photo_url:path}).eq('id',animal.id).eq('user_id',userId).select().single();
      if(error)throw error;committed=true;
      await refresh(animal.id);
      if(animal.photo_url)await removePhotos([animal.photo_url]).catch(()=>setError('Photo changée, ancienne photo non supprimée.'));
    }catch(e){if(path&&!committed)await removePhotos([path]).catch(()=>{});setError(e.message);}finally{setBusy(false);}
  };
  const button=(label,fn)=> <TouchableOpacity disabled={busy} onPress={fn} style={[globalStyles.btn,{backgroundColor:colors.primary,marginTop:10}]}><Text style={globalStyles.btnText}>{label}</Text></TouchableOpacity>;
  if(loading)return <View style={globalStyles.center}><ActivityIndicator/></View>;
  return <ScrollView style={{backgroundColor:colors.background}} contentContainerStyle={{padding:20,paddingBottom:40}}>
    {error?<Text accessibilityRole="alert" style={{color:colors.urgent,marginBottom:8}}>{error}</Text>:null}
    {form?<><Text style={globalStyles.title}>{creating?'Ajouter un compagnon':'Modifier la fiche'}</Text>
      {fields.map(([label,key])=><View key={key} style={{marginBottom:10}}><Text style={globalStyles.infoLabel}>{label}</Text><TextInput style={globalStyles.input} value={String(form[key]??'')} onChangeText={v=>setForm(f=>({...f,[key]:v}))} keyboardType={key==='weight'?'decimal-pad':'default'}/></View>)}
      <Text style={globalStyles.infoLabel}>Date de naissance</Text>
      {Platform.OS==='web'?<TextInput style={globalStyles.input} value={form.birthdate||''} placeholder="AAAA-MM-JJ" onChangeText={birthdate=>setForm(f=>({...f,birthdate}))}/>:<>
       <TouchableOpacity style={globalStyles.input} onPress={()=>setPicker(true)}><Text>{form.birthdate?formatDateFR(form.birthdate):'Choisir la date'}</Text></TouchableOpacity>
       {picker?<DateTimePicker value={localDate(form.birthdate)} mode="date" maximumDate={new Date()} onChange={(event,date)=>{setPicker(false);if(date&&event.type!=='dismissed')setForm(f=>({...f,birthdate:toSupabaseDate(date)}));}}/>:null}</>}
      {button('💾 Enregistrer',save)}<TouchableOpacity onPress={cancel} style={{padding:16}}><Text>Annuler</Text></TouchableOpacity>
    </>:!animal?<><Text style={globalStyles.title}>Aucun compagnon</Text>{button('+ Ajouter un animal',startAdd)}</>:<>
      <TouchableOpacity onPress={changePhoto} style={{alignSelf:'center'}} disabled={busy}>
        {animal.photo_display?<Image source={{uri:animal.photo_display}} style={{width:110,height:110,borderRadius:24}}/>:<Text style={{fontSize:64}}>🐾</Text>}
        <Text style={{color:colors.primary,textAlign:'center'}}>Modifier la photo</Text>
      </TouchableOpacity>
      <Text style={[globalStyles.title,{textAlign:'center',marginTop:8}]}>{animal.name}</Text><Text style={{textAlign:'center',marginBottom:16}}>{animal.species} · {currentAge(animal.birthdate)}</Text>
      {fields.filter(([,k])=>animal[k]!=null&&animal[k]!=='').map(([label,key])=><View key={key} style={globalStyles.infoCard}><View><Text style={globalStyles.infoLabel}>{label}</Text><Text style={globalStyles.infoValue}>{animal[key]}{key==='weight'?' kg':''}</Text></View></View>)}
      {animal.birthdate?<View style={globalStyles.infoCard}><Text>Date de naissance : {formatDateFR(animal.birthdate)}</Text></View>:null}
      {button('📖 Voir le journal et l’album',onJournal)}
      {button('Modifier la fiche',()=>{setForm({...empty(),...animal,weight:animal.weight?.toString()||''});setCreating(false);})}
      {button('+ Ajouter un autre animal',startAdd)}{button('📚 Guide de soins',onGuide)}
    </>}
  </ScrollView>;
}
