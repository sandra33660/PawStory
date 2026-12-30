import React,{useEffect,useRef,useState} from 'react';
import LineIcon, { Emblem, iconFor, symbolLabels } from '../components/LineIcon';
import { View, ScrollView, TouchableOpacity, ActivityIndicator, Alert, Platform, Linking } from 'react-native';
import { Text, TextInput } from '../components/Typography';
import DateTimePicker from '@react-native-community/datetimepicker';
import { supabase } from '../lib/supabase';
import { useAnimals } from '../lib/AnimalContext';
import { requestPermissions,syncHealthNotifications,cancelReminderNotifications } from '../utils/notifications';
import { normalizeRepeat,nextDue } from '../utils/reminderPlan.mjs';
import { formatDateFR } from '../utils/dateUtils';
import HealthDocuments from '../components/HealthDocuments';
import { canScheduleCare } from '../utils/lifeModel.mjs';
import { exportHealth } from '../utils/exportHealth';
import globalStyles from '../styles/global';
import {colors} from '../constants/colors';

const types=['Vaccin','Médicament','Vermifuge','Anti-puces','Rdv véto','Autre'];
const icons={'Vaccin':'💉','Médicament':'💊','Vermifuge':'🐛','Anti-puces':'🦟','Rdv véto':'🏥','Autre':'📋'};
const defaultForm=()=>({id:null,title:'',type:'Vaccin',due:new Date(Date.now()+3600000),repeat:''});
const displayDate=value=>value?new Date(value).toLocaleString('fr-FR',{dateStyle:'short',timeStyle:'short'}):'Sans date';

export default function Health({onEmergency}) {
  const {animal,userId,refresh}=useAnimals();
  const inFlight=useRef(false);
  const careActive=canScheduleCare(animal);
  const [reminders,setReminders]=useState([]),[events,setEvents]=useState([]),[weights,setWeights]=useState([]);
  const [form,setForm]=useState(null),[picker,setPicker]=useState(null),[busy,setBusy]=useState(false),[loading,setLoading]=useState(false);
  const [notice,setNotice]=useState(''),[error,setError]=useState(''),[weight,setWeight]=useState('');
  async function load(id=animal?.id) {
    if(!id)return;
    const results=await Promise.all([
      supabase.from('health_reminders').select('*').eq('animal_id',id).order('due_date',{ascending:true}),
      supabase.from('health_events').select('*').eq('animal_id',id).order('completed_at',{ascending:false}),
      supabase.from('weight_entries').select('*').eq('animal_id',id).order('measured_at',{ascending:false})
    ]);
    const failed=results.find(r=>r.error); if(failed)throw failed.error;
    return results.map(r=>r.data || []);
  }
  function apply(rows){if(rows){setReminders(rows[0]);setEvents(rows[1]);setWeights(rows[2]);}}
  useEffect(()=>{
    let active=true;setForm(null);setPicker(null);setReminders([]);setEvents([]);setWeights([]);setWeight('');setError('');
    if(!animal)return;
    setLoading(true);
    load(animal.id).then(rows=>{if(active)apply(rows);}).catch(e=>{if(active)setError(e.message);}).finally(()=>{if(active)setLoading(false);});
    return ()=>{active=false;};
  },[animal?.id,careActive]);
  async function sync(reminderId,reschedule=false) {
    try {
      if(reminderId)await cancelReminderNotifications(reminderId);
      const result=await syncHealthNotifications(userId,{reschedule});
      setNotice(result.available?`${result.scheduled} notification(s) locale(s) programmée(s). L'heure peut varier selon le système.`:'Notifications désactivées. Les rappels restent dans le carnet.');
    } catch(e){setNotice('Rappel enregistré, mais notifications non vérifiées : '+e.message);}
  }
  function openForm(r){setError('');setForm(r?{id:r.id,title:r.title,type:r.type,due:r.due_date?new Date(r.due_date):null,repeat:r.repeat_every_days?.toString()||''}:defaultForm());}
  async function action(fn){if(inFlight.current)return;inFlight.current=true;setBusy(true);setError('');try{await fn();}catch(e){setError(e.message || 'Action impossible.');}finally{inFlight.current=false;setBusy(false);}}
  const save=()=>action(async()=>{
    if(!careActive)throw Error('Les rappels sont en pause. Réactivez-les depuis le profil.');
    if(!form.title.trim())throw new Error('Un titre est obligatoire.');
    const repeat=normalizeRepeat(form.repeat);
    if(repeat&&!form.due)throw new Error('Une date est obligatoire pour un rappel répété.');
    if(form.due && !Number.isFinite(form.due.getTime()))throw new Error('Date invalide.');
    const payload={title:form.title.trim(),type:form.type,due_date:form.due?.toISOString()||null,repeat_every_days:repeat,is_done:false};
    const result=form.id?await supabase.from('health_reminders').update(payload).eq('id',form.id).eq('animal_id',animal.id).select().single():await supabase.from('health_reminders').insert({...payload,animal_id:animal.id}).select().single();
    if(result.error)throw result.error;
    const reminderId=form.id;setForm(null);await sync(reminderId);apply(await load());
  });
  const done=r=>action(async()=>{
    if(!careActive||r.is_done)return;
    const {error}=await supabase.rpc('complete_health_reminder',{p_reminder_id:String(r.id),p_due_date:r.due_date||null,p_next_due:nextDue(r.due_date,r.repeat_every_days)});
    if(error)throw error;
    await sync(r.id);apply(await load());
  });
  const remove=r=>Alert.alert('Supprimer ce rappel ?',r.title,[{text:'Annuler',style:'cancel'},{text:'Supprimer',style:'destructive',onPress:()=>action(async()=>{
    const {error}=await supabase.from('health_reminders').delete().eq('id',r.id).eq('animal_id',animal.id).select().single();
    if(error)throw error;await sync(r.id);apply(await load());
  })}]);
  const saveWeight=()=>action(async()=>{
    const n=Number(weight.trim().replace(',','.'));
    if(!Number.isFinite(n)||n<=0||n>=10000)throw new Error('Indiquez un poids positif inférieur à 10 000 kg.');
    const {error}=await supabase.rpc('record_animal_weight',{p_animal_id:String(animal.id),p_weight:n});
    if(error)throw error;setWeight('');apply(await load());await refresh(animal.id);
  });
  const button=(label,fn)=> <TouchableOpacity style={[globalStyles.btn,{backgroundColor:colors.health,marginTop:10}]} onPress={fn} disabled={busy}><Text style={globalStyles.btnText}>{label}</Text></TouchableOpacity>;
  const field=(value,onChangeText,placeholder,keyboardType)=> <TextInput style={globalStyles.input} {...{value,onChangeText,placeholder,keyboardType}} placeholderTextColor={colors.textDisabled}/>;
  if(!animal)return <View style={globalStyles.center}><Text>Ajoutez d'abord un animal.</Text></View>;
  return <ScrollView keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets={Platform.OS==='ios'} style={{backgroundColor:colors.background}} contentContainerStyle={{padding:20,paddingBottom:40}}>
    <Text accessibilityRole="header" style={globalStyles.screenTitle}>Santé de {animal.name}</Text>
    {!animal.archived_at?<TouchableOpacity accessibilityRole="button" onPress={onEmergency} style={{padding:12,borderRadius:12,marginTop:8,backgroundColor:"#F6E5DF"}}><Text style={{color:"#8E382D",fontWeight:"600"}}>Trouver une aide vétérinaire / urgence</Text></TouchableOpacity>:null}
    {error?<Text accessibilityRole="alert" style={{color:colors.urgent,marginVertical:8}}>{error}</Text>:null}
    {notice?<Text style={{color:colors.textMedium,marginVertical:8}}>{notice}</Text>:null}
    {loading?<ActivityIndicator/>:null}
    {!careActive?<View style={[globalStyles.card,{padding:14,marginTop:10}]}><Text style={{color:colors.textDark}}>Rappels en pause. L’historique et les documents restent accessibles. Vous pouvez gérer cette préférence depuis la fiche de l’animal.</Text></View>:null}
    {careActive?(form?<View style={[globalStyles.card,{padding:16}]}>
      <Text style={globalStyles.sectionTitle}>{form.id?'MODIFIER':'NOUVEAU RAPPEL'}</Text>
      {field(form.title,v=>setForm(f=>({...f,title:v})),'Ex : Traitement du soir')}
      <View style={{flexDirection:'row',flexWrap:'wrap',gap:6,marginBottom:10}}>{types.map(t=><TouchableOpacity key={t} accessibilityRole="button" accessibilityState={{selected:form.type===t}} onPress={()=>setForm(f=>({...f,type:t}))} style={{padding:10,minHeight:44,borderRadius:12,backgroundColor:form.type===t?colors.health:colors.background}}><Text style={{color:form.type===t?'white':colors.textDark}}><LineIcon name={iconFor(icons[t])} size={16} color={form.type===t?'white':colors.primary}/> {t}</Text></TouchableOpacity>)}</View>
      <Text style={globalStyles.sectionTitle}>DATE & HEURE</Text>
      {Platform.OS==='web'?<TextInput style={globalStyles.input} value={form.due?displayDate(form.due):''} editable={false}/>:null}
      {Platform.OS==='web'?<Text style={{color:colors.textLight}}>La sélection de date et les notifications sont disponibles dans l'application mobile.</Text>:<>
      <TouchableOpacity style={globalStyles.input} onPress={()=>setPicker('date')}><Text>{form.due?formatDateFR(form.due):'Choisir la date'}</Text></TouchableOpacity>
      <TouchableOpacity style={globalStyles.input} onPress={()=>setPicker('time')}><Text>{form.due?form.due.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'}):'Choisir l’heure'}</Text></TouchableOpacity>
      {picker?<DateTimePicker value={form.due||new Date()} mode={picker} onChange={(event,date)=>{
        const mode=picker;setPicker(null);if(!date||event.type==='dismissed')return;
        setForm(f=>{const d=new Date(f.due||new Date());if(mode==='date')d.setFullYear(date.getFullYear(),date.getMonth(),date.getDate());else d.setHours(date.getHours(),date.getMinutes(),0,0);return {...f,due:d};});
      }}/>:null}</>}
      <TouchableOpacity onPress={()=>setForm(f=>({...f,due:null}))}><Text style={{color:colors.textLight}}>Sans date</Text></TouchableOpacity>
      <Text style={globalStyles.sectionTitle}>RÉPÉTER TOUS LES … JOURS</Text>{field(form.repeat,v=>setForm(f=>({...f,repeat:v})),'Ex : 1, 7, 90','numeric')}
      {button('Enregistrer',save)}<TouchableOpacity onPress={()=>setForm(null)} style={{padding:10}}><Text>Annuler</Text></TouchableOpacity>
    </View>:button('+ Ajouter un rappel',()=>openForm())):null}
    {careActive?button('Activer / vérifier les notifications',()=>action(async()=>{await requestPermissions();await sync(null,true);apply(await load());})):null}
    {careActive&&Platform.OS==='android'&&Number(Platform.Version)>=31?<View style={{marginTop:12,padding:12,borderColor:colors.border,borderWidth:1,borderRadius:12}}>
      <Text style={{color:colors.textMedium,lineHeight:21}}>Pour les rappels à heure précise, Android demande une autorisation distincte des notifications. Sans elle, les alertes peuvent arriver en retard. Après modification, appuyez sur « Activer / vérifier les notifications ». Ne vous fiez pas uniquement à l'app pour un soin à heure fixe.</Text>
      <TouchableOpacity accessibilityRole="button" onPress={()=>action(async()=>{try{await Linking.sendIntent('android.settings.REQUEST_SCHEDULE_EXACT_ALARM');}catch{await Linking.openSettings();}})} style={{paddingVertical:12}}><Text style={{fontWeight:'600',color:colors.primary}}>Ouvrir Alarmes et rappels (Android)</Text></TouchableOpacity>
    </View>:null}
    <Text style={[globalStyles.sectionTitle,{marginTop:20}]}>RAPPELS</Text>
    {reminders.map(r=><View key={String(r.id)} style={[globalStyles.card,{padding:14,backgroundColor:r.is_done?colors.backgroundDark:colors.card}]}>
      <Text style={{fontWeight:'600',color:colors.textDark}}>{r.title}</Text>
      <Text>{r.is_done?'✓ Fait':careActive?displayDate(r.due_date):'En pause · '+displayDate(r.due_date)}{r.repeat_every_days?' · Tous les '+r.repeat_every_days+' jours':''}</Text>
      <View style={{flexDirection:'row',flexWrap:'wrap',gap:12,marginTop:8}}>
        {careActive&&!r.is_done?<TouchableOpacity disabled={busy} onPress={()=>done(r)}><Text style={{color:colors.health}}>✓ Terminé</Text></TouchableOpacity>:null}
        {careActive?<TouchableOpacity disabled={busy} onPress={()=>openForm(r)}><Text style={{color:colors.primary}}>Modifier</Text></TouchableOpacity>:null}
        <TouchableOpacity disabled={busy} onPress={()=>remove(r)}><Text style={{color:colors.urgent}}>Supprimer</Text></TouchableOpacity>
      </View>
    </View>)}
    {!reminders.length&&!loading&&!error?<Text>Aucun rappel enregistré.</Text>:null}
    <Text style={[globalStyles.sectionTitle,{marginTop:20}]}>SUIVI DU POIDS</Text>
    {!animal.archived_at?<>{field(weight,setWeight,'Poids en kg','decimal-pad')}{button('Enregistrer le poids',saveWeight)}</>:null}
    {weights.map(w=><View key={String(w.id)} style={[globalStyles.infoCard,{justifyContent:'space-between'}]}><Text>{formatDateFR(w.measured_at)}</Text><Text>{w.weight} kg</Text></View>)}
    <Text style={[globalStyles.sectionTitle,{marginTop:20}]}>HISTORIQUE DES SOINS</Text>
    {events.map(e=><View key={String(e.id)} style={globalStyles.infoCard}><Text>{e.title} · {displayDate(e.completed_at)}</Text></View>)}
    {!events.length&&!loading&&!error?<Text>Les rappels terminés apparaîtront ici.</Text>:null}
    <HealthDocuments animal={animal} userId={userId}/>
    {!loading&&!error?button('Exporter le carnet santé PDF',()=>action(()=>exportHealth(animal,reminders,events,weights))):null}
  </ScrollView>;
}
