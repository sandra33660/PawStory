import React,{useEffect,useRef,useState} from 'react';
import LineIcon, { Emblem, iconFor, symbolLabels } from '../components/LineIcon';
import { View, ScrollView, TouchableOpacity, Image, ActivityIndicator, Alert, Platform, Share } from 'react-native';
import { Text, TextInput } from '../components/Typography';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as ImagePicker from 'expo-image-picker';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system/legacy';
import ViewShot,{captureRef} from 'react-native-view-shot';
import {supabase} from '../lib/supabase';
import {useAnimals} from '../lib/AnimalContext';
import {signedPhotos,uploadPhoto,removePhotos} from '../lib/photos';
import {photoPaths} from '../utils/photoReferences.mjs';
import CoordinateField from '../components/CoordinateField';
import {parseCoordinates} from '../utils/placesModel.mjs';
import {timelineKinds,normalizeEntryKind,groupTimeline,posterThemes} from '../utils/lifeModel.mjs';
import {exportMemoryBook,exportMemoryPoster,maximumBookEntries,maximumBookPhotos,maximumPosterPhotos} from '../utils/exportMemoryBook';
import {formatDateFR,toSupabaseDate,localDate} from '../utils/dateUtils';
import globalStyles from '../styles/global';
import {colors} from '../constants/colors';

const emojis=['🐾','🌲','🎂','☀️','🌊','❤️','🏠','✈️','🎉','💊'];
const pathsOf=photoPaths;
const blank=()=>({id:null,title:'',content:'',emoji:'🐾',entry_date:toSupabaseDate(new Date()),event_kind:'Souvenir',location_label:'',latitude:null,longitude:null,photos:[]});
function ShareCard({entries,template='classic',theme='cream',includeCaptions=true,animalName}){
 const c=posterThemes[theme]||posterThemes.cream;
 if(template==='montage'){
   const images=entries.flatMap(e=>e.photos.map(p=>({p,e})));
   return <View style={{width:330,backgroundColor:c.background,padding:12,borderWidth:3,borderColor:c.accent,borderRadius:12}}>
     <Text style={{fontWeight:'700',fontSize:22,color:c.ink,textAlign:'center',marginBottom:10}}>Instants de vie</Text>
     {animalName?<Text style={{textAlign:'center',fontSize:16,color:c.ink,marginBottom:10}}>{animalName}</Text>:null}
     <View style={{flexDirection:'row',flexWrap:'wrap',justifyContent:'center',gap:6}}>
     {images.map(({p,e},i)=><View key={String(e.id)+'-'+i} style={{width:images.length>4?94:140,backgroundColor:'white',padding:5}}>
       {p.uri?<Image source={{uri:p.uri}} style={{width:'100%',height:images.length>4?100:132}} resizeMode="contain"/>:<Text>Photo indisponible</Text>}
       {includeCaptions?<><Text numberOfLines={2} style={{fontWeight:'600',color:c.ink}}>{e.title}</Text><Text style={{fontSize:10,color:c.ink}}>{formatDateFR(e.entry_date)}</Text></>:null}
     </View>)}
     </View><Text style={{textAlign:'center',fontSize:11,color:c.ink,marginTop:8}}>PawStory · souvenir personnel</Text>
   </View>;
 }
 return <View style={{width:330,backgroundColor:c.background,padding:12,borderRadius:12}}>
  <Text style={{fontWeight:'bold',fontSize:20,color:c.ink,marginBottom:10}}>PawStory</Text>
  {entries.map(e=><View key={String(e.id)} style={{backgroundColor:'white',padding:12,marginBottom:8,borderRadius:8}}>
    {e.photos?.[0]?.uri?<Image source={{uri:e.photos[0].uri}} style={{width:'100%',height:150,borderRadius:8}}/>:null}
    <Text style={{fontSize:18,fontWeight:'600',color:c.ink}}>{e.title}</Text>
    <Text style={{color:c.ink}}>{formatDateFR(e.entry_date)}</Text>{includeCaptions?<Text>{e.content}</Text>:null}
  </View>)}
 </View>;
}
export default function Journal(){
  const {animal,userId}=useAnimals();
  const [entries,setEntries]=useState([]),[form,setForm]=useState(null),[picker,setPicker]=useState(false),[busy,setBusy]=useState(false),[loading,setLoading]=useState(true),[error,setError]=useState('');
  const [album,setAlbum]=useState(false),[selected,setSelected]=useState([]),[filter,setFilter]=useState(''),[shareRows,setShareRows]=useState([]);
  const [kindFilter,setKindFilter]=useState('Tous'),[ascending,setAscending]=useState(false),[bookPreview,setBookPreview]=useState(false),[includeLocation,setIncludeLocation]=useState(false);
  const [template,setTemplate]=useState('classic'),[theme,setTheme]=useState('cream'),[includeCaptions,setIncludeCaptions]=useState(true),[printMode,setPrintMode]=useState('book');
  const cardRef=useRef(null),inFlight=useRef(false),mounted=useRef(true);
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;};},[]);
  async function load(){
    if(!animal)return [];
    const {data,error}=await supabase.from('journal_entries').select('*').eq('animal_id',animal.id).order('entry_date',{ascending:false}).order('id',{ascending:false});
    if(error)throw error;
    return Promise.all(data.map(async e=>{const paths=pathsOf(e),urls=await signedPhotos(paths);return {...e,photos:paths.map((path,i)=>({path,uri:urls[i]}))};}));
  }
  useEffect(()=>{let active=true;setLoading(true);setError('');setEntries([]);setForm(null);setSelected([]);
    load().then(rows=>{if(active)setEntries(rows);}).catch(e=>{if(active)setError(e.message);}).finally(()=>{if(active)setLoading(false);});return ()=>{active=false;};
  },[animal?.id]);
  async function action(fn){if(inFlight.current)return;inFlight.current=true;setBusy(true);setError('');try{await fn();}catch(e){setError(e.message||'Action impossible.');}finally{inFlight.current=false;setBusy(false);}}
  const addPhotos=()=>action(async()=>{
    if(!form||form.photos.length>=5)return;
    const pick=await ImagePicker.launchImageLibraryAsync({mediaTypes:['images'],allowsMultipleSelection:true,selectionLimit:5-form.photos.length,quality:0.7});
    if(!pick.canceled&&mounted.current)setForm(f=>f?{...f,photos:[...f.photos,...pick.assets.map(a=>({uri:a.uri,mimeType:a.mimeType}))].slice(0,5)}:f);
  });
  const save=()=>action(async()=>{
    if(!form.title.trim())throw new Error('Un titre est obligatoire.');
    const date=localDate(form.entry_date);
    if(!/^\d{4}-\d{2}-\d{2}$/.test(form.entry_date)||!Number.isFinite(date.getTime())||toSupabaseDate(date)!==form.entry_date||form.entry_date>toSupabaseDate(new Date()))throw new Error('Choisissez une date passée ou aujourd’hui.');
    const prior=form.id?entries.find(e=>e.id===form.id):null;
    const uploaded=[];let mutationStarted=false,committed=false;
    try{
      const paths=[];
      for(const img of form.photos){if(img.path)paths.push(img.path);else{const path=await uploadPhoto(img.uri,userId,img.mimeType);uploaded.push(path);paths.push(path);}}
      const payload={title:form.title.trim(),content:form.content,emoji:form.emoji,entry_date:form.entry_date,photo_url:paths[0]||null,photo_paths:paths,event_kind:normalizeEntryKind(form.event_kind),location_label:form.location_label?.trim().slice(0,120)||null,...parseCoordinates(form.latitude,form.longitude)};
      if(!mounted.current){if(uploaded.length)await removePhotos(uploaded,userId).catch(()=>{});return;}
      mutationStarted=true;
      const result=form.id?await supabase.from('journal_entries').update(payload).eq('id',form.id).eq('animal_id',animal.id).select().single():await supabase.from('journal_entries').insert({...payload,animal_id:animal.id}).select().single();
      if(result.error)throw result.error;committed=true;
      setForm(null);setEntries(await load());
      if(prior)await removePhotos(pathsOf(prior).filter(p=>!paths.includes(p)),userId).catch(()=>setError('Souvenir enregistré, nettoyage des anciennes photos non confirmé.'));
    }catch(e){if(!mutationStarted&&uploaded.length)await removePhotos(uploaded,userId).catch(()=>{});
      if(mutationStarted&&!committed)throw Error('Enregistrement non confirmé. Actualisez le journal avant de réessayer. Les fichiers ne sont pas supprimés au risque de perdre un souvenir.');
      throw e;}
  });
  const remove=e=>Alert.alert('Supprimer ce souvenir ?',e.title,[{text:'Annuler',style:'cancel'},{text:'Supprimer',style:'destructive',onPress:()=>action(async()=>{
    const result=await supabase.from('journal_entries').delete().eq('id',e.id).eq('animal_id',animal.id).select().single();
    if(result.error)throw result.error;
    setEntries(rows=>rows.filter(r=>r.id!==e.id));setSelected(rows=>rows.filter(id=>id!==e.id));
    await removePhotos(pathsOf(e),userId).catch(()=>setError('Souvenir supprimé, nettoyage des photos non confirmé.'));
  })}]);
  const prepareShare=rows=>{setError('');if(rows.length>6){setError('Choisissez au plus 6 souvenirs pour une carte. Le livre PDF accepte jusqu’à 20 souvenirs.');return;}setBookPreview(false);setTemplate('classic');setIncludeCaptions(true);setShareRows(rows);};
  const share=()=>action(async()=>{
    if(!shareRows.length)return;
    if(template==='montage'&&shareRows.some(e=>e.photos.some(p=>!p.uri)))throw Error('Une photo de la mosaïque est indisponible. Réessayez après actualisation.');
    const message=shareRows.map(e=>[e.emoji+' '+e.title,formatDateFR(e.entry_date),includeCaptions?e.content:null].filter(Boolean).join('\n')).join('\n\n');
    if(Platform.OS==='web'||!(await Sharing.isAvailableAsync())){await Share.share({message});setShareRows([]);return;}
    if(!cardRef.current)throw new Error('Carte en cours de chargement.');
    const uri=await captureRef(cardRef.current,{format:'jpg',quality:0.9});
    try{await Sharing.shareAsync(uri,{mimeType:'image/jpeg',dialogTitle:'Souvenirs PawStory'});}finally{await FileSystem.deleteAsync(uri,{idempotent:true}).catch(()=>{});}
    setShareRows([]);
  });
  const button=(label,fn)=> <TouchableOpacity disabled={busy} onPress={fn} style={[globalStyles.btn,{backgroundColor:colors.journal,marginTop:10}]}><Text style={globalStyles.btnText}>{label}</Text></TouchableOpacity>;
  const edit=e=>setForm({...blank(),...e,content:e.content||'',emoji:e.emoji||'🐾',entry_date:e.entry_date?String(e.entry_date).slice(0,10):'',event_kind:normalizeEntryKind(e.event_kind),location_label:e.location_label||'',photos:[...e.photos]});
  const toggle=e=>setSelected(prev=>prev.includes(e.id)?prev.filter(id=>id!==e.id):prev.length<maximumBookEntries?[...prev,e.id]:prev);
  const visible=entries.filter(e=>(!album||e.photos.length)&&(kindFilter==='Tous'||normalizeEntryKind(e.event_kind)===kindFilter)&&[e.title,e.content,e.entry_date,e.location_label].some(v=>String(v||'').toLowerCase().includes(filter.toLowerCase())));
  const groups=groupTimeline(visible,ascending);
  const bookRows=entries.filter(e=>selected.includes(e.id));
  const bookPhotos=bookRows.reduce((total,row)=>total+row.photos.length,0);
  const monthLabel=month=>month==='Sans date'?month:new Date(month+'-01T12:00:00').toLocaleDateString('fr-FR',{month:'long',year:'numeric'});
  const exportBook=()=>action(async()=>{if(printMode==='poster')await exportMemoryPoster(animal,bookRows,theme,includeCaptions);else await exportMemoryBook(animal,bookRows,includeLocation);setBookPreview(false);});
  const sharedPhotos=shareRows.reduce((n,row)=>n+row.photos.length,0);
  const themePicker=<View style={{flexDirection:'row',flexWrap:'wrap',gap:6,marginVertical:8}}>{Object.entries(posterThemes).map(([key,t])=><TouchableOpacity key={key} accessibilityRole="button" accessibilityState={{selected:theme===key}} onPress={()=>setTheme(key)} style={{padding:11,backgroundColor:t.background,borderWidth:theme===key?3:1,borderColor:t.accent,borderRadius:12}}><Text style={{color:t.ink,fontWeight:theme===key?'700':'400'}}>{t.label}</Text></TouchableOpacity>)}</View>;
  const captionControl=<TouchableOpacity accessibilityRole="checkbox" accessibilityState={{checked:includeCaptions}} onPress={()=>setIncludeCaptions(v=>!v)} style={{padding:10}}><Text>{includeCaptions?'☑':'☐'} Inclure les légendes</Text></TouchableOpacity>;
  if(!animal)return <View style={globalStyles.center}><Text>Ajoutez d'abord un animal.</Text></View>;
  return <ScrollView keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets={Platform.OS==='ios'} style={{backgroundColor:colors.background}} contentContainerStyle={{padding:20,paddingBottom:40}}>
    <Text accessibilityRole="header" style={globalStyles.screenTitle}>Journal de {animal.name}</Text>
    {error?<Text accessibilityRole="alert" style={{color:colors.urgent,marginVertical:8}}>{error}</Text>:null}
    {loading||busy?<ActivityIndicator/>:null}
    {animal.archived_at?<Text style={{color:colors.textMedium,lineHeight:20}}>Votre journal reste ici, à votre rythme.</Text>:null}
    {bookPreview?<View style={[globalStyles.card,{padding:14}]}>
      <Text style={{fontWeight:'600'}}>{printMode==='poster'?'Affiche photo A4':'Livre photo personnel'}</Text>
      <Text>{bookRows.length} souvenir(s), {bookPhotos} photo(s). Les éléments choisis seront inclus dans un PDF imprimable. Aucune publication automatique.</Text>
      {printMode==='poster'?<>{themePicker}{captionControl}<Text style={{color:colors.textMedium}}>L’affiche inclut uniquement photos, nom et légendes choisies. Pas de localisation ni de texte privé du journal.</Text>{bookPhotos>=1&&bookPhotos<=maximumPosterPhotos?<ScrollView keyboardShouldPersistTaps="handled" horizontal><ShareCard entries={bookRows} template="montage" theme={theme} includeCaptions={includeCaptions} animalName={animal.name}/></ScrollView>:<Text style={{color:colors.urgent}}>Choisissez entre 1 et 9 photos.</Text>}</>:<TouchableOpacity onPress={()=>setIncludeLocation(v=>!v)} accessibilityRole="checkbox" accessibilityState={{checked:includeLocation}} style={{padding:10}}><Text>{includeLocation?'☑':'☐'} Inclure les libellés de lieux (facultatif, sans coordonnées)</Text></TouchableOpacity>}
      {printMode==='poster'?(bookPhotos>=1&&bookPhotos<=maximumPosterPhotos?button('Générer l’affiche PDF et choisir où l’exporter',exportBook):null):(bookPhotos>maximumBookPhotos?<Text style={{color:colors.urgent}}>40 photos maximum par livre. Réduisez la sélection.</Text>:button('Générer le livre PDF et choisir où l’exporter',exportBook))}
      <TouchableOpacity onPress={()=>{setBookPreview(false);setIncludeLocation(false);}} style={{padding:10}}><Text>Annuler</Text></TouchableOpacity>
    </View>:null}
    {shareRows.length?<View style={[globalStyles.card,{padding:12}]}>
      <Text style={{fontWeight:'600'}}>Aperçu de la carte à partager</Text>
      <View style={{flexDirection:'row',gap:12,marginVertical:8}}>
        <TouchableOpacity accessibilityRole="button" accessibilityState={{selected:template==='classic'}} onPress={()=>setTemplate('classic')} style={{padding:10}}><Text style={{fontWeight:template==='classic'?'700':'400'}}>Carte classique</Text></TouchableOpacity>
        {sharedPhotos>=1&&sharedPhotos<=maximumPosterPhotos?<TouchableOpacity accessibilityRole="button" accessibilityState={{selected:template==='montage'}} onPress={()=>setTemplate('montage')} style={{padding:10}}><Text style={{fontWeight:template==='montage'?'700':'400'}}>Mosaïque</Text></TouchableOpacity>:null}
      </View>
      {themePicker}{captionControl}
      <Text style={{color:colors.textMedium}}>Les champs lieu et coordonnées ne sont pas ajoutés automatiquement. Relisez le texte de la carte.</Text>
      <ScrollView keyboardShouldPersistTaps="handled" horizontal><ViewShot ref={cardRef} options={{format:'jpg',quality:0.9}}><ShareCard entries={shareRows} template={template} theme={theme} includeCaptions={includeCaptions} animalName={animal.name}/></ViewShot></ScrollView>
      {button('📤 Partager cette carte',share)}<TouchableOpacity onPress={()=>setShareRows([])} style={{padding:10}}><Text>Annuler</Text></TouchableOpacity>
    </View>:null}
    {form?<View style={[globalStyles.card,{padding:14}]}>
      <Text style={globalStyles.sectionTitle}>{form.id?'MODIFIER LE SOUVENIR':'NOUVEAU SOUVENIR'}</Text>
      <Text style={{color:colors.textMedium,lineHeight:20,marginBottom:8}}>Ajoutez uniquement ce qui concerne votre animal. Avant d’importer des photos, vérifiez qu’elles ne révèlent pas d’informations sensibles ou d’autres personnes sans leur accord. Les photos sources peuvent contenir des métadonnées de localisation.</Text>
      <TextInput style={globalStyles.input} value={form.title} onChangeText={title=>setForm(f=>({...f,title}))} placeholder="Titre"/>
      <Text style={{color:colors.textMedium}}>Type de moment</Text>
      <View style={{flexDirection:'row',flexWrap:'wrap',gap:6,marginVertical:8}}>{timelineKinds.map(kind=><TouchableOpacity key={kind} onPress={()=>setForm(f=>({...f,event_kind:kind}))} accessibilityRole="button" accessibilityState={{selected:form.event_kind===kind}} style={{padding:10,borderRadius:12,backgroundColor:form.event_kind===kind?colors.primary:colors.background}}><Text style={{color:form.event_kind===kind?'white':colors.textDark}}>{kind}</Text></TouchableOpacity>)}</View>
      <TextInput style={globalStyles.input} value={form.location_label} onChangeText={location_label=>setForm(f=>({...f,location_label}))} placeholder="Lieu facultatif (ex. balade au parc)" maxLength={120} accessibilityLabel="Lieu facultatif"/>
      <CoordinateField latitude={form.latitude} longitude={form.longitude} disabled={busy} onChange={patch=>setForm(f=>f?{...f,...patch}:f)}/>
      <TextInput style={[globalStyles.input,{height:100}]} multiline value={form.content} onChangeText={content=>setForm(f=>({...f,content}))} placeholder="Racontez ce moment"/>
      {Platform.OS==='web'?<TextInput style={globalStyles.input} value={form.entry_date} placeholder="AAAA-MM-JJ" onChangeText={entry_date=>setForm(f=>({...f,entry_date}))}/>:<>
        <TouchableOpacity style={globalStyles.input} onPress={()=>setPicker(true)}><Text>{formatDateFR(form.entry_date)}</Text></TouchableOpacity>
        {picker?<DateTimePicker value={localDate(form.entry_date)} mode="date" maximumDate={new Date()} onChange={(event,date)=>{setPicker(false);if(date&&event.type!=='dismissed')setForm(f=>({...f,entry_date:toSupabaseDate(date)}));}}/>:null}
      </>}
      <View style={{flexDirection:'row',flexWrap:'wrap',gap:6}}>{emojis.map(e=><TouchableOpacity key={e} accessibilityRole="button" accessibilityLabel={symbolLabels[e]} accessibilityState={{selected:form.emoji===e}} onPress={()=>setForm(f=>({...f,emoji:e}))} style={{padding:12,minWidth:44,minHeight:44,backgroundColor:form.emoji===e?colors.primary:colors.background,borderRadius:12}}><LineIcon name={iconFor(e)} color={form.emoji===e?'white':colors.primary}/></TouchableOpacity>)}</View>
      <View style={{flexDirection:'row',flexWrap:'wrap',gap:8,marginTop:10}}>{form.photos.map((p,i)=><View key={p.path||p.uri||i}>{p.uri?<Image source={{uri:p.uri}} style={{width:80,height:80,borderRadius:8}}/>:<Text>Photo privée</Text>}<TouchableOpacity onPress={()=>setForm(f=>({...f,photos:f.photos.filter((_,index)=>index!==i)}))}><Text style={{color:colors.urgent}}>Retirer</Text></TouchableOpacity></View>)}</View>
      {form.photos.length<5?button('+ Ajouter des photos',addPhotos):null}{button('Enregistrer',save)}<TouchableOpacity onPress={()=>setForm(null)} disabled={busy} style={{padding:10}}><Text>Annuler</Text></TouchableOpacity>
    </View>:button('+ Nouveau souvenir',()=>setForm(blank()))}
    <View style={{flexDirection:'row',gap:12,marginTop:20}}>
      <TouchableOpacity onPress={()=>setAlbum(false)}><Text style={{fontWeight:album?'400':'bold'}}>Tous</Text></TouchableOpacity>
      <TouchableOpacity onPress={()=>setAlbum(true)}><Text style={{fontWeight:album?'bold':'400'}}>Album</Text></TouchableOpacity>
    </View>
    <TextInput style={[globalStyles.input,{marginTop:10}]} value={filter} onChangeText={setFilter} placeholder="Rechercher un souvenir"/>
    <ScrollView keyboardShouldPersistTaps="handled" horizontal showsHorizontalScrollIndicator={false} style={{marginBottom:8}}>{['Tous',...timelineKinds].map(kind=><TouchableOpacity key={kind} accessibilityRole="button" accessibilityState={{selected:kindFilter===kind}} onPress={()=>setKindFilter(kind)} style={{padding:10,marginRight:6,borderRadius:12,backgroundColor:kindFilter===kind?colors.primary:colors.card}}><Text style={{color:kindFilter===kind?'white':colors.textDark}}>{kind}</Text></TouchableOpacity>)}</ScrollView>
    <View style={{flexDirection:'row',justifyContent:'space-between',flexWrap:'wrap'}}><Text>{visible.length} moment(s)</Text><TouchableOpacity onPress={()=>setAscending(v=>!v)} accessibilityRole="button"><Text style={{color:colors.primary}}>{ascending?'Du plus ancien':'Du plus récent'} ↕</Text></TouchableOpacity></View>
    {selected.length?<>{button('Créer un livre PDF ('+selected.length+' souvenirs)',()=>{setShareRows([]);setPrintMode('book');setIncludeLocation(false);setBookPreview(true);})}{bookPhotos>=1&&bookPhotos<=maximumPosterPhotos?button('Créer une affiche photo A4',()=>{setShareRows([]);setPrintMode('poster');setIncludeLocation(false);setIncludeCaptions(true);setBookPreview(true);}):null}{selected.length<=6?button('Partager une carte ('+selected.length+' souvenirs)',()=>prepareShare(bookRows)):null}<TouchableOpacity onPress={()=>{setSelected([]);setBookPreview(false);}} style={{padding:10}}><Text>Vider la sélection</Text></TouchableOpacity></>:<Text style={{color:colors.textMedium,marginVertical:8}}>Sélectionnez des souvenirs pour créer une carte ou un livre photo (20 souvenirs maximum).</Text>}
    {groups.map(group=><View key={group.month}><Text style={[globalStyles.sectionTitle,{marginVertical:12}]}>{monthLabel(group.month)}</Text>{group.entries.map(e=><View key={String(e.id)} style={[globalStyles.card,{padding:14}]}>
      {e.photos.length?<ScrollView keyboardShouldPersistTaps="handled" horizontal>{e.photos.map((p,i)=>p.uri?<Image key={p.path||i} source={{uri:p.uri}} style={{width:180,height:140,borderRadius:8,marginRight:8}}/>:<Text key={p.path||i}>Photo indisponible</Text>)}</ScrollView>:null}
      <Text style={globalStyles.cardTitle}><LineIcon name={iconFor(e.emoji)} size={18}/> {e.title}</Text><Text style={{color:colors.textLight}}>{formatDateFR(e.entry_date)} · {normalizeEntryKind(e.event_kind)}</Text>{e.location_label||e.latitude!=null?<Text style={{color:colors.textLight}}>Repère · {e.location_label||'Repère privé'}</Text>:null}<Text>{e.content}</Text>
      <View style={{flexDirection:'row',flexWrap:'wrap',gap:10,marginTop:12}}>
        <TouchableOpacity onPress={()=>toggle(e)}><Text style={{color:colors.primary}}>{selected.includes(e.id)?'✓ Sélectionné':'Sélectionner'}</Text></TouchableOpacity>
        <TouchableOpacity disabled={busy} onPress={()=>edit(e)}><Text style={{color:colors.primary}}>Modifier</Text></TouchableOpacity>
        <TouchableOpacity disabled={busy} onPress={()=>prepareShare([e])}><Text style={{color:colors.primary}}>Partager</Text></TouchableOpacity>
        <TouchableOpacity disabled={busy} onPress={()=>remove(e)}><Text style={{color:colors.urgent}}>Supprimer</Text></TouchableOpacity>
      </View>
    </View>)}</View>)}
    {!visible.length&&!loading&&!error?<Text style={{padding:10}}>Aucun souvenir à afficher.</Text>:null}
  </ScrollView>;
}
