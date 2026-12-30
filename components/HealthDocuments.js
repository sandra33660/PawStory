import React,{useEffect,useRef,useState} from 'react';
import { View, TouchableOpacity, ActivityIndicator, Alert, Platform } from 'react-native';
import { Text, TextInput } from './Typography';
import DateTimePicker from '@react-native-community/datetimepicker';
import {supabase} from '../lib/supabase';
import {chooseDocument,storeDocument,deleteDocument,exportDocument,discardPickedDocument} from '../lib/documents';
import {documentKinds} from '../utils/lifeModel.mjs';
import {formatDateFR,toSupabaseDate,localDate} from '../utils/dateUtils';
import globalStyles from '../styles/global';
import {colors} from '../constants/colors';

const empty=()=>({title:'',kind:documentKinds[0],date:toSupabaseDate(new Date()),asset:null});
export default function HealthDocuments({animal,userId}){
 const [rows,setRows]=useState([]),[form,setForm]=useState(null),[picker,setPicker]=useState(false),[busy,setBusy]=useState(false),[loading,setLoading]=useState(true),[error,setError]=useState('');
 const mounted=useRef(true),picked=useRef(null),inFlight=useRef(false);
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;const asset=picked.current;picked.current=null;discardPickedDocument(asset);};},[]);
 async function load(){
   const {data,error}=await supabase.from('health_documents').select('*').eq('animal_id',animal.id).order('document_date',{ascending:false,nullsFirst:false}).order('created_at',{ascending:false});
   if(error)throw error;
   return data||[];
 }
 useEffect(()=>{let active=true;setLoading(true);setError('');setRows([]);setForm(null);
   load().then(data=>{if(active)setRows(data);}).catch(e=>{if(active)setError(e.message);}).finally(()=>{if(active)setLoading(false);});
   return ()=>{active=false;};
 },[animal.id]);
 async function action(fn){if(inFlight.current)return;inFlight.current=true;setBusy(true);setError('');try{await fn();}catch(e){if(mounted.current)setError(e.message||'Action impossible.');}finally{inFlight.current=false;if(mounted.current)setBusy(false);}}
 const choose=()=>action(async()=>{const file=await chooseDocument();if(file){if(!mounted.current){await discardPickedDocument(file);return;}await discardPickedDocument(picked.current);if(!mounted.current){await discardPickedDocument(file);return;}picked.current=file;setForm(f=>f?{...f,asset:file,title:(f.title||file.name?.replace(/\.[^.]+$/,'')||'').slice(0,150)}:f);}});
 const save=()=>action(async()=>{
   if(!form.title.trim()||form.title.trim().length>150)throw Error('Indiquez un titre de 1 à 150 caractères.');
   if(!form.asset)throw Error('Choisissez un document.');
   if(form.date&&(!/^\d{4}-\d{2}-\d{2}$/.test(form.date)||toSupabaseDate(localDate(form.date))!==form.date))throw Error('Date invalide.');
   const doc=await storeDocument({...form,animalId:animal.id,userId});await discardPickedDocument(form.asset);picked.current=null;if(mounted.current){setForm(null);setRows(prev=>[doc,...prev]);}
 });
 const remove=doc=>Alert.alert('Retirer ce document ?', 'Le fichier et sa fiche seront supprimés de PawStory.',[
   {text:'Annuler',style:'cancel'},{text:'Supprimer',style:'destructive',onPress:()=>action(async()=>{await deleteDocument(doc,animal.id);setRows(prev=>prev.filter(r=>r.id!==doc.id));})}
 ]);
 const chip=(label,onPress,selected=false)=><TouchableOpacity key={label} onPress={onPress} disabled={busy} accessibilityRole="button" accessibilityState={{selected,disabled:busy}} style={{padding:10,borderRadius:12,backgroundColor:selected?colors.health:colors.background}}><Text style={{color:selected?'white':colors.textDark}}>{label}</Text></TouchableOpacity>;
 const button=(label,onPress)=> <TouchableOpacity onPress={onPress} disabled={busy} accessibilityRole="button" accessibilityState={{disabled:busy}} style={[globalStyles.btn,{backgroundColor:colors.health,marginTop:10}]}><Text style={globalStyles.btnText}>{label}</Text></TouchableOpacity>;
 return <View style={{marginTop:20}}>
   <Text style={globalStyles.sectionTitle}>DOCUMENTS PRIVÉS</Text>
   <Text style={{color:colors.textMedium,lineHeight:20,marginBottom:8}}>Ordonnances, factures et résultats de votre animal. Ne versez pas de données de santé humaines. Masquez les coordonnées et informations personnelles inutiles avant import. L’accès dans l’app est réservé à votre compte ; un export volontaire crée une copie externe.</Text>
   {error?<Text accessibilityRole="alert" style={{color:colors.urgent,marginVertical:8}}>{error}</Text>:null}
   {loading||busy?<ActivityIndicator accessibilityLabel="Chargement des documents"/>:null}
   {form?<View style={[globalStyles.card,{padding:14}]}>
     <TextInput value={form.title} onChangeText={title=>setForm(f=>({...f,title}))} maxLength={150} style={globalStyles.input} placeholder="Titre du document" accessibilityLabel="Titre du document"/>
     <View style={{flexDirection:'row',flexWrap:'wrap',gap:6,marginBottom:10}}>{documentKinds.map(k=>chip(k,()=>setForm(f=>({...f,kind:k})),form.kind===k))}</View>
     {Platform.OS==='web'?<TextInput value={form.date} onChangeText={date=>setForm(f=>({...f,date}))} style={globalStyles.input} placeholder="AAAA-MM-JJ" accessibilityLabel="Date du document"/>:<>
       <TouchableOpacity onPress={()=>setPicker(true)} style={globalStyles.input} accessibilityRole="button"><Text>{form.date?formatDateFR(form.date):'Choisir la date'}</Text></TouchableOpacity>
       {picker?<DateTimePicker value={localDate(form.date)} mode="date" onChange={(event,date)=>{setPicker(false);if(date&&event.type!=='dismissed')setForm(f=>({...f,date:toSupabaseDate(date)}));}}/>:null}</>}
     {chip('Sans date',()=>setForm(f=>({...f,date:''})))}
     {form.asset?<Text numberOfLines={2} style={{marginVertical:8}}>{form.asset.name||'Fichier choisi'}</Text>:null}
     {button(form.asset?'Remplacer le fichier':'Choisir PDF, JPG ou PNG (max. 10 Mo)',choose)}
     {button('Enregistrer le document',save)}
     {chip('Annuler',()=>{discardPickedDocument(picked.current);picked.current=null;setForm(null);})}
   </View>:button('+ Ajouter un document',()=>setForm(empty()))}
   {rows.map(doc=><View key={String(doc.id)} style={[globalStyles.card,{padding:14,marginTop:8}]}>
     <Text style={{fontWeight:'600',color:colors.textDark}}>{doc.title}</Text>
     <Text style={{color:colors.textMedium}}>{doc.kind}{doc.document_date?' · '+formatDateFR(doc.document_date):''} · {Math.max(1,Math.round(doc.byte_size/1024))} Ko</Text>
     <View style={{flexDirection:'row',flexWrap:'wrap',gap:10,marginTop:10}}>
       {chip('Exporter / ouvrir',()=>action(()=>exportDocument(doc)))}
       {chip('Supprimer',()=>remove(doc))}
     </View>
   </View>)}
   {!loading&&!error&&!rows.length?<Text style={{color:colors.textLight,marginTop:8}}>Aucun document enregistré.</Text>:null}
 </View>;
}
