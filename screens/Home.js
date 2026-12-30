import React,{useEffect,useState} from 'react';
import LineIcon, { Emblem, iconFor, symbolLabels } from '../components/LineIcon';
import { View, ScrollView, TouchableOpacity, ActivityIndicator, Image, Share } from 'react-native';
import { Text } from '../components/Typography';
import { supabase } from '../lib/supabase';
import { useAnimals } from '../lib/AnimalContext';
import { canScheduleCare,allowSurpriseMemory } from '../utils/lifeModel.mjs';
import { signedPhoto } from '../lib/photos';
import { formatDateFR,toSupabaseDate } from '../utils/dateUtils';
import globalStyles from '../styles/global';
import {colors} from '../constants/colors';

export default function Home({onProfile,onGuide,onEmergency,onPlaces,onHealth,onJournal,onAddAnimal}) {
  const {animal,animals,userId,select,loading:animalLoading}=useAnimals();
  const careAnimals=animals.filter(canScheduleCare);
  const activeMemory=allowSurpriseMemory(animal);
  const [reminders,setReminders]=useState([]),[memory,setMemory]=useState(null),[loading,setLoading]=useState(true),[error,setError]=useState('');
  useEffect(()=>{
    let active=true;setMemory(null);setError('');setReminders([]);
    if(!animals.length){setLoading(false);return;}
    setLoading(true);
    async function load(){
      const ids=animals.filter(canScheduleCare).map(a=>a.id);
      if(ids.length){
        const result=await supabase.from('health_reminders').select('*').in('animal_id',ids).eq('is_done',false).order('due_date');
        if(result.error)throw result.error;
        if(active)setReminders(result.data||[]);
      }
      if(!allowSurpriseMemory(animal))return;
      const journals=await supabase.from('journal_entries').select('*').eq('animal_id',animal.id).order('entry_date',{ascending:false});
      if(journals.error)throw journals.error;
      const today=toSupabaseDate(new Date());
      const entries=journals.data||[];
      const anniversary=entries.find(e=>e.entry_date?.slice(5,10)===today.slice(5,10)&&e.entry_date?.slice(0,4)<today.slice(0,4));
      const picked=anniversary||entries.find(e=>e.entry_date!==today)||entries[0];
      if(picked){const photo=await signedPhoto(picked.photo_url).catch(()=>null);if(active)setMemory({...picked,photo,anniversary:!!anniversary});}
    }
    load().catch(e=>{if(active)setError(e.message);}).finally(()=>{if(active)setLoading(false);});
    return ()=>{active=false;};
  },[animal?.id,animals]);
  const today=new Date(),end=new Date();end.setHours(23,59,59,999);
  const current=reminders.filter(r=>careAnimals.some(a=>a.id===r.animal_id));
  const due=current.filter(r=>r.due_date&&new Date(r.due_date)<=end);
  const next=current.filter(r=>r.due_date&&new Date(r.due_date)>end).slice(0,3);
  const byId=new Map(animals.map(a=>[a.id,a.name]));
  const list=(items)=>items.map(r=><TouchableOpacity accessibilityRole="button" onPress={()=>{select(r.animal_id).then(onHealth).catch(e=>setError(e.message));}} key={String(r.id)} style={{paddingVertical:12,borderBottomWidth:1,borderBottomColor:colors.border}}>
    <Text style={{fontWeight:'600',color:colors.textDark}}>{byId.get(r.animal_id)} · {r.title}</Text>
    <Text style={{color:new Date(r.due_date)<today?colors.urgent:colors.textLight}}>{r.type} · {new Date(r.due_date).toLocaleString('fr-FR',{dateStyle:'short',timeStyle:'short'})}</Text>
  </TouchableOpacity>);
  const action=(title,onPress)=><TouchableOpacity onPress={onPress} style={[globalStyles.actionBtn,{backgroundColor:colors.background,marginTop:8}]}><Text style={{color:colors.primary,fontWeight:'600'}}>{title}</Text></TouchableOpacity>;
  return <ScrollView style={{backgroundColor:colors.background}} contentContainerStyle={{paddingBottom:30}}>
    <View style={{padding:20,paddingTop:14,paddingBottom:16,borderBottomWidth:1,borderBottomColor:colors.border}}>
      <Text style={globalStyles.eyebrow}>PAWSTORY  ·  CARNET DE VIE</Text>
      <Text accessibilityRole="header" style={globalStyles.screenTitle}>{animal?.archived_at?'Espace personnel':animal?'Comment va '+animal.name+' ?':'Bienvenue sur PawStory'}</Text>
      <View style={{flexDirection:'row',flexWrap:'wrap',gap:18,marginTop:8}}>
        <TouchableOpacity onPress={onGuide} accessibilityRole="button" style={{minHeight:44,justifyContent:"center"}}><Text style={{color:colors.primary}}><LineIcon name="book-open" size={15}/> Guide</Text></TouchableOpacity>
        <TouchableOpacity onPress={onEmergency} accessibilityRole="button" style={{minHeight:44,justifyContent:"center"}}><Text style={{color:colors.urgent}}><LineIcon name="plus-square" size={15} color={colors.urgent}/> Urgences</Text></TouchableOpacity>
        <TouchableOpacity onPress={onProfile} accessibilityRole="button" style={{minHeight:44,justifyContent:"center"}}><Text style={{color:colors.primary}}><LineIcon name="user" size={15}/> Profil</Text></TouchableOpacity>
      </View>
    </View>
    <View style={{padding:16}}>
      
      {error?<Text accessibilityRole="alert" style={{color:colors.urgent}}>{error}</Text>:null}
      {loading||animalLoading?<ActivityIndicator/>:null}
      {!animal? <View style={[globalStyles.card,{padding:16}]}><Text>{animals.length?'Vos archives restent disponibles depuis le sélecteur.':'Ajoutez votre premier compagnon.'}</Text>{action('+ Ajouter un animal',onAddAnimal)}</View>:<>
      {animal.archived_at?<View style={[globalStyles.card,{padding:16}]}><Text style={{fontWeight:'600',color:colors.textDark}}>Vos souvenirs restent disponibles, à votre rythme.</Text>{action('Ouvrir le journal',onJournal)}{action('Consulter le carnet et les documents',onHealth)}</View>:<>
      <View style={[globalStyles.card,{padding:16}]}>
        <Text style={globalStyles.cardTitle}>Aujourd'hui · {formatDateFR(today)}</Text>
        {error||loading||animalLoading?<Text style={{marginTop:10,color:colors.textMedium}}>Les soins ne sont pas encore vérifiés. Consultez le carnet ou réessayez.</Text>:due.length?list(due):<Text style={{marginTop:10,color:colors.textLight}}>Aucun soin planifié aujourd'hui.</Text>}
        {!loading&&!error&&next.length?<><Text style={{fontWeight:'600',marginTop:14}}>À venir</Text>{list(next)}</>:null}
        {action('Ouvrir le carnet santé',onHealth)}
      </View>
      {activeMemory?<View style={[globalStyles.card,{padding:16}]}>
        <Text style={globalStyles.cardTitle}>{memory?.anniversary?'Souvenir du jour':'Un souvenir à revivre'}</Text>
        {memory?<>
          {memory.photo?<Image source={{uri:memory.photo}} style={{width:'100%',height:160,borderRadius:12,marginTop:8}}/>:null}
          <Text style={[globalStyles.cardTitle,{marginTop:10}]}>{memory.title}</Text>
          <Text>{formatDateFR(memory.entry_date)}</Text><Text>{memory.content}</Text>
          {action('Partager le souvenir',()=>Share.share({message:[memory.emoji,memory.title,formatDateFR(memory.entry_date),memory.content].filter(Boolean).join('\n')}).catch(e=>setError(e.message)))}
        </>:<Text style={{color:colors.textLight,marginTop:8}}>Le journal conserve les moments précieux, même les plus petits.</Text>}
        {action('Ouvrir le journal',onJournal)}
      </View>:<View style={[globalStyles.card,{padding:16}]}>{action('Ouvrir le journal',onJournal)}</View>}
      </>}
      </>}
      {action("Découvrir des lieux et mes sorties",onPlaces)}
    </View>
  </ScrollView>;
}
