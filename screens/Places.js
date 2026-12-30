import React,{useEffect,useMemo,useRef,useState} from 'react';
import { View, ScrollView, TouchableOpacity, ActivityIndicator, Alert, Linking, Platform } from 'react-native';
import { Text, TextInput } from '../components/Typography';
import DateTimePicker from '@react-native-community/datetimepicker';
import {supabase} from '../lib/supabase';
import {useAnimals} from '../lib/AnimalContext';
import {placeCategories,acceptanceOptions,verificationMethods,placePayload,searchMapUrl,mapSearchTerms,osmPlaceUrl,projectPins,parseCoordinates,radiusChoices,defaultRadiusKm,splitPlacesByRadius} from '../utils/placesModel.mjs';
import {captureApproximatePoint} from '../utils/gps';
import {formatDateFR,toSupabaseDate,localDate} from '../utils/dateUtils';
import CoordinateField from '../components/CoordinateField';
import globalStyles from '../styles/global';
import {colors} from '../constants/colors';

const blank=(category='park',locality='')=>({name:'',locality,notes:'',category,acceptance:'unknown',method:'',verified_on:'',latitude:null,longitude:null,favorite:true});
const categoryLabel=key=>placeCategories.find(c=>c.key===key)?.label||'Autre';
const statusLabel=key=>acceptanceOptions.find(x=>x.key===key)?.label||'À vérifier';

function SchematicMap({rows,onChoose}){
 const pins=useMemo(()=>projectPins(rows),[rows]);
 if(!pins.length)return <Text style={{color:colors.textMedium,marginVertical:8}}>Ajoutez un repère aux souvenirs pour afficher leurs positions ici. Les lieux saisis sans coordonnées restent dans la liste.</Text>;
 return <View style={{marginVertical:12}}>
   <Text style={{fontWeight:'600',color:colors.textDark,marginBottom:6}}>Carte schématique privée · Nord ↑</Text>
   <View style={{height:230,backgroundColor:'#E8EBE1',borderWidth:1,borderColor:'#D8D6C6',borderRadius:12,overflow:'hidden'}} accessibilityLabel="Carte schématique des aventures, liste accessible en dessous">
     {[25,50,75].map(x=><View key={'v'+x} style={{position:'absolute',left:x+'%',width:1,top:0,bottom:0,backgroundColor:'#D8D6C6'}}/>)}
     {[25,50,75].map(y=><View key={'h'+y} style={{position:'absolute',top:y+'%',height:1,left:0,right:0,backgroundColor:'#D8D6C6'}}/>)}
     {pins.slice(0,100).map((p,i)=><TouchableOpacity key={String(p.id)} accessibilityRole="button" accessibilityLabel={'Repère '+(i+1)+' : '+p.title} onPress={()=>onChoose(p)} style={{position:'absolute',left:p.x+'%',top:p.y+'%',marginLeft:-16,marginTop:-16,width:32,height:32,borderRadius:12,backgroundColor:'#344A37',alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:'#fff'}}><Text style={{color:'white',fontWeight:'bold'}}>{i+1}</Text></TouchableOpacity>)}
   </View>
   <Text style={{color:colors.textMedium,fontSize:13,lineHeight:19}}>Positions relatives, sans fond cartographique ni itinéraires. Les repères superposés restent accessibles dans la liste. {pins.length>100?'100 repères affichés sur le schéma; tous restent dans la liste.':''}</Text>
 </View>;
}
export default function Places(){
 const {userId,animal}=useAnimals();
 const inFlight=useRef(false);
 const [tab,setTab]=useState('discover'),[locality,setLocality]=useState(''),[discoveryPoint,setDiscoveryPoint]=useState(null),[category,setCategory]=useState('park'),[places,setPlaces]=useState([]),[adventures,setAdventures]=useState([]);
 const [radiusKm,setRadiusKm]=useState(defaultRadiusKm),[nearby,setNearby]=useState(false),[centerSource,setCenterSource]=useState(null),[manualOpen,setManualOpen]=useState(false),[manualLat,setManualLat]=useState(''),[manualLon,setManualLon]=useState('');
 const [form,setForm]=useState(null),[picker,setPicker]=useState(false),[busy,setBusy]=useState(false),[loading,setLoading]=useState(false),[error,setError]=useState(''),[favorites,setFavorites]=useState(false),[filter,setFilter]=useState(''),[chosenPin,setChosenPin]=useState(null);
 async function loadPlaces(){const result=await supabase.from('pet_places').select('*').eq('user_id',userId).order('favorite',{ascending:false}).order('created_at',{ascending:false});if(result.error)throw result.error;return result.data||[];}
 useEffect(()=>{
   let active=true;setLoading(true);setError('');setChosenPin(null);
   async function load(){
     if(tab==='saved'){const data=await loadPlaces();if(active)setPlaces(data);}
     if(tab==='adventures'&&animal){
       const result=await supabase.from('journal_entries').select('id,title,entry_date,location_label,latitude,longitude,event_kind').eq('animal_id',animal.id).order('entry_date',{ascending:false});
       if(result.error)throw result.error;
       if(active)setAdventures((result.data||[]).filter(r=>r.location_label||r.latitude!=null));
     }
   }
   load().catch(e=>{if(active)setError(e.message);}).finally(()=>{if(active)setLoading(false);});return ()=>{active=false;};
 },[tab,userId,animal?.id]);
 async function action(fn){if(inFlight.current)return;inFlight.current=true;setBusy(true);setError('');try{await fn();}catch(e){setError(e.message||'Action impossible.');}finally{inFlight.current=false;setBusy(false);}}
 const openUrl=async url=>{await Linking.openURL(url);};
 const searchOptions={radiusKm,center:discoveryPoint};
 const search=provider=>action(()=>openUrl(searchMapUrl(provider,category,locality,searchOptions)));
 const applyCenter=(p,source)=>{setDiscoveryPoint(p);setCenterSource(source);setLocality('');setManualOpen(false);setManualLat('');setManualLon('');};
 const gps=()=>action(async()=>{const p=await captureApproximatePoint();applyCenter(p,'gps');});
 const clearCenter=()=>{setDiscoveryPoint(null);setCenterSource(null);setNearby(false);setManualLat('');setManualLon('');};
 const applyManual=()=>action(async()=>{const point=parseCoordinates(manualLat,manualLon,{precision:3});if(point.latitude===null)throw Error('Saisissez les deux coordonnées du centre.');applyCenter(point,'manual');});
 const openPin=row=>action(()=>openUrl(osmPlaceUrl(row)));
 // The search centre is not the venue's location. Never prefill its coordinates.
 const add=()=>{setTab('saved');setNearby(false);setForm(blank(category,locality));};
 const edit=row=>{setForm({...blank(),...row,locality:row.locality||'',notes:row.notes||'',verified_on:row.verified_on||'',method:row.method||''});};
 const save=()=>action(async()=>{
   const payload=placePayload(form,toSupabaseDate(new Date()));
   const q=form.id?supabase.from('pet_places').update(payload).eq('id',form.id).eq('user_id',userId):supabase.from('pet_places').insert({...payload,user_id:userId});
   const result=await q.select().single();if(result.error)throw result.error;
   setForm(null);setPlaces(await loadPlaces());
 });
 const favorite=row=>action(async()=>{const result=await supabase.from('pet_places').update({favorite:!row.favorite}).eq('id',row.id).eq('user_id',userId).select().single();if(result.error)throw result.error;setPlaces(prev=>prev.map(p=>p.id===row.id?result.data:p));});
 const remove=row=>Alert.alert('Retirer ce lieu privé ?',row.name,[{text:'Annuler',style:'cancel'},{text:'Retirer',style:'destructive',onPress:()=>action(async()=>{const result=await supabase.from('pet_places').delete().eq('id',row.id).eq('user_id',userId).select().single();if(result.error)throw result.error;setPlaces(prev=>prev.filter(p=>p.id!==row.id));})}]);
 const changeTab=t=>{setForm(null);setPicker(false);setTab(t);};
 const chip=(label,onPress,selected=false)=><TouchableOpacity key={label} accessibilityRole="button" accessibilityState={{selected,disabled:busy}} disabled={busy} onPress={onPress} style={{padding:11,margin:3,borderRadius:12,backgroundColor:selected?'#344A37':colors.card,borderWidth:1,borderColor:selected?'#344A37':'#D8D6C6'}}><Text style={{color:selected?'white':colors.textDark,fontWeight:selected?'600':'400'}}>{label}</Text></TouchableOpacity>;
 const button=(label,onPress)=><TouchableOpacity accessibilityRole="button" onPress={onPress} disabled={busy} accessibilityState={{disabled:busy}} style={[globalStyles.btn,{backgroundColor:'#344A37',marginTop:10}]}><Text style={globalStyles.btnText}>{label}</Text></TouchableOpacity>;
 const selectedCategory=placeCategories.find(c=>c.key===category);
 const matching=places.filter(p=>(!favorites||p.favorite)&&[p.name,p.locality,p.notes,categoryLabel(p.category)].some(v=>String(v||'').toLowerCase().includes(filter.toLowerCase())));
 const radiusResult=nearby&&discoveryPoint?splitPlacesByRadius(matching,discoveryPoint,radiusKm):null;
 const visible=radiusResult?radiusResult.within:matching;
 const centerControls=()=> <View style={[globalStyles.card,{padding:12,marginTop:10}]}>
   <Text accessibilityRole="header" style={globalStyles.sectionTitle}>Périmètre de recherche</Text>
   <View style={{flexDirection:'row',flexWrap:'wrap'}}>{radiusChoices.map(r=>chip(r+' km',()=>setRadiusKm(r),r===radiusKm))}</View>
   <Text style={{color:colors.textMedium,lineHeight:20}}>La localisation est facultative. Le téléphone peut fournir une position précise ; PawStory arrondit ses coordonnées à trois décimales. Vous pouvez utiliser une ville ou un centre saisi manuellement.</Text>
   {chip('Utiliser ma position actuelle (repère arrondi)',gps,centerSource==='gps')}
   {discoveryPoint?<><Text style={{color:colors.textDark,marginVertical:6}}>{centerSource==='gps'?'Position actuelle arrondie':'Centre manuel arrondi'} : {discoveryPoint.latitude}, {discoveryPoint.longitude}. Conservé seulement sur cet écran.</Text>{chip('Effacer le centre',clearCenter)}</>:<Text style={{color:colors.textMedium,lineHeight:20}}>Sans coordonnées, vous pouvez rechercher autour d’une ville ; le filtre de distance des lieux privés nécessite un centre.</Text>}
   {chip(manualOpen?'Masquer les coordonnées manuelles':'Choisir un centre par coordonnées',()=>setManualOpen(v=>!v))}
   {manualOpen?<View style={{marginTop:8}}>
     <TextInput value={manualLat} onChangeText={setManualLat} placeholder="Latitude du centre" accessibilityLabel="Latitude du centre" style={globalStyles.input}/>
     <TextInput value={manualLon} onChangeText={setManualLon} placeholder="Longitude du centre" accessibilityLabel="Longitude du centre" style={globalStyles.input}/>
     {button('Utiliser ce centre manuel',applyManual)}
   </View>:null}
 </View>;
 const rowCard=p=><View key={String(p.id)} style={[globalStyles.card,{padding:14,marginTop:12}]}>
       <Text style={globalStyles.cardTitle}>{p.favorite?'★ ':''}{p.name}</Text>
       <Text style={{color:colors.textMedium}}>{categoryLabel(p.category)}{p.locality?' · '+p.locality:''}</Text>
       {p.distanceKm!=null?<Text style={{color:colors.primary,fontWeight:'600',marginTop:4}}>{p.distanceKm.toLocaleString('fr-FR',{maximumFractionDigits:1})} km à vol d’oiseau</Text>:null}
       <Text style={{color:colors.textDark,fontWeight:'600',marginTop:6}}>{statusLabel(p.acceptance)}</Text>
       {p.verified_on?<Text style={{color:colors.textMedium}}>Votre vérification : {formatDateFR(p.verified_on)} · {p.method}. À reconfirmer.</Text>:<Text style={{color:colors.textMedium}}>Aucune vérification enregistrée.</Text>}
       {p.notes?<Text style={{marginTop:8,color:colors.textDark}}>{p.notes}</Text>:null}
       <View style={{flexDirection:'row',flexWrap:'wrap',marginTop:8}}>{chip(p.favorite?'Retirer des favoris':'Mettre en favori',()=>favorite(p))}{chip('Ouvrir la carte ↗',()=>openPin(p))}{chip('Modifier',()=>edit(p))}{chip('Retirer',()=>remove(p))}</View>
    </View>;
 return <ScrollView keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets={Platform.OS==='ios'} style={{backgroundColor:colors.background}} contentContainerStyle={{padding:18,paddingBottom:40}}>
  <Text accessibilityRole="header" style={globalStyles.screenTitle}>Sorties et lieux</Text>
  <View style={{flexDirection:'row',flexWrap:'wrap',marginVertical:10}}>{[['discover','Découvrir'],['saved','Mes lieux'],['adventures','Mes aventures']].map(([key,label])=>chip(label,()=>changeTab(key),tab===key))}</View>
  {error?<Text accessibilityRole="alert" style={{color:colors.urgent,marginVertical:8}}>{error}</Text>:null}
  {loading||busy?<ActivityIndicator accessibilityLabel="Chargement"/>:null}
  {tab==='discover'?<>
    <Text style={{color:colors.textMedium,lineHeight:21}}>Trouvez des pistes, puis confirmez l’accueil de votre animal. Les règles peuvent changer. PawStory ne vérifie ni les lieux ni les avis et n’affiche aucun classement.</Text>
    <View style={{flexDirection:'row',flexWrap:'wrap',marginVertical:10}}>{placeCategories.map(c=>chip(c.label,()=>setCategory(c.key),category===c.key))}</View>
    <Text style={{color:colors.textDark,lineHeight:20,marginBottom:8}}>{selectedCategory?.hint}</Text>
    <TextInput value={locality} onChangeText={value=>{setLocality(value);clearCenter();}} maxLength={160} placeholder="Ville, zone ou lieu" accessibilityLabel="Ville, zone ou lieu de recherche" style={globalStyles.input}/>
    {centerControls()}
    <Text style={{color:colors.textMedium,lineHeight:20,marginTop:8}}>Google Maps reçoit le rayon souhaité mais peut afficher des résultats au-delà. OpenStreetMap ouvre une zone approximative autour du centre, sans filtre d’accueil ni de distance. Ouvrir une carte externe transmet au fournisseur la ville ou le repère choisi, selon ses propres règles de confidentialité. Aucun résultat n’est importé.</Text>
    {locality.trim()||discoveryPoint?<Text style={{color:colors.textMedium,lineHeight:20,marginTop:8}} accessibilityLabel={'Recherche Google Maps : '+mapSearchTerms(category,locality,searchOptions)}>Recherche Google Maps : {mapSearchTerms(category,locality,searchOptions)}</Text>:null}
    {button('Chercher des pistes dans Google Maps',()=>search('google'))}
    {button(discoveryPoint?'Ouvrir la zone sur OpenStreetMap (sans filtre)':'Ouvrir la localité sur OpenStreetMap (sans filtre)',()=>search('osm'))}
    {button('Noter moi-même un lieu à vérifier',add)}
  </>:null}
  {tab==='saved'?<>
    <Text style={{color:colors.textMedium,lineHeight:20}}>Vos adresses privées et favoris. Vous pouvez reclasser un ancien hôtel en pension depuis Modifier. Une vérification indique uniquement votre constat à une date donnée; contactez le lieu avant de vous y rendre. Ouvrir la carte transmet au fournisseur le repère ou le nom et la localité, jamais vos notes.</Text>
    {form?<View style={[globalStyles.card,{padding:14,marginTop:12}]}>
      <Text accessibilityRole="header" style={globalStyles.sectionTitle}>{form.id?'MODIFIER LE LIEU':'NOUVEAU LIEU'}</Text>
      <TextInput style={globalStyles.input} value={form.name} onChangeText={name=>setForm(f=>({...f,name}))} placeholder="Nom du lieu" accessibilityLabel="Nom du lieu" maxLength={120}/>
      <TextInput style={globalStyles.input} value={form.locality} onChangeText={locality=>setForm(f=>({...f,locality}))} placeholder="Ville / adresse facultative" accessibilityLabel="Localité du lieu" maxLength={160}/>
      <View style={{flexDirection:'row',flexWrap:'wrap'}}>{placeCategories.map(c=>chip(c.label,()=>setForm(f=>({...f,category:c.key})),form.category===c.key))}</View>
      <CoordinateField latitude={form.latitude} longitude={form.longitude} disabled={busy} onChange={patch=>setForm(f=>f?{...f,...patch}:f)}/>
      <Text style={globalStyles.sectionTitle}>ACCUEIL DE MON ANIMAL</Text>
      <Text style={{color:colors.textMedium,lineHeight:20}}>Précisez l’espèce, le gabarit ou le nombre d’animaux dans les notes si cela change les conditions.</Text>
      <View style={{flexDirection:'row',flexWrap:'wrap'}}>{acceptanceOptions.map(o=>chip(o.label,()=>setForm(f=>({...f,acceptance:o.key,verified_on:o.key==='unknown'?'':f.verified_on||toSupabaseDate(new Date()),method:o.key==='unknown'?'':f.method})),form.acceptance===o.key))}</View>
      {form.acceptance!=='unknown'?<>
        <Text style={globalStyles.sectionTitle}>COMMENT AI-JE VÉRIFIÉ ?</Text>
        <View style={{flexDirection:'row',flexWrap:'wrap'}}>{verificationMethods.map(method=>chip(method,()=>setForm(f=>({...f,method})),form.method===method))}</View>
        {Platform.OS==='web'?<TextInput value={form.verified_on} onChangeText={verified_on=>setForm(f=>({...f,verified_on}))} placeholder="AAAA-MM-JJ" accessibilityLabel="Date de vérification" style={globalStyles.input}/>:<>
          <TouchableOpacity onPress={()=>setPicker(true)} accessibilityRole="button" style={globalStyles.input}><Text>{form.verified_on?formatDateFR(form.verified_on):'Choisir la date de vérification'}</Text></TouchableOpacity>
          {picker?<DateTimePicker value={localDate(form.verified_on)} maximumDate={new Date()} mode="date" onChange={(event,date)=>{setPicker(false);if(date&&event.type!=='dismissed')setForm(f=>({...f,verified_on:toSupabaseDate(date)}));}}/>:null}</>}
      </>:null}
      <TextInput style={[globalStyles.input,{minHeight:110,textAlignVertical:'top'}]} value={form.notes} onChangeText={notes=>setForm(f=>({...f,notes}))} maxLength={1000} multiline placeholder="Conditions, frais, horaires ou impressions personnelles" accessibilityLabel="Notes privées"/>
      {chip(form.favorite?'★ Favori':'☆ Ajouter aux favoris',()=>setForm(f=>({...f,favorite:!f.favorite})),!!form.favorite)}
      {button('Enregistrer ce lieu privé',save)}{chip('Annuler',()=>setForm(null))}
    </View>:button('+ Ajouter un lieu',()=>setForm(blank()))}
    <TextInput style={[globalStyles.input,{marginTop:12}]} value={filter} onChangeText={setFilter} placeholder="Rechercher dans mes lieux" accessibilityLabel="Rechercher dans mes lieux"/>
    {chip(favorites?'Afficher tous les lieux':'Afficher uniquement mes favoris',()=>setFavorites(v=>!v),favorites)}
    {!form?centerControls():null}
    {!form?chip(nearby?'Désactiver le filtre de distance':'Filtrer les lieux dans un rayon de '+radiusKm+' km',()=>{if(!discoveryPoint){setError('Choisissez une position ou un centre par coordonnées pour calculer les distances.');return;}setError('');setNearby(v=>!v);},nearby):null}
    {radiusResult?<Text accessibilityRole="header" style={{fontWeight:'600',color:colors.textDark,marginTop:10}}>Lieux dans un rayon de {radiusKm} km · {radiusResult.within.length} trouvé(s) · {radiusResult.outsideCount} hors périmètre. Distances à vol d’oiseau depuis le centre arrondi.</Text>:null}
    {visible.map(rowCard)}
    {radiusResult&&radiusResult.unknown.length?<><Text accessibilityRole="header" style={{fontWeight:'600',color:colors.textDark,marginTop:12}}>Distance inconnue · {radiusResult.unknown.length} lieu(x) sans repère</Text><Text style={{color:colors.textMedium}}>Ces lieux ne sont pas inclus dans le périmètre. Vous pouvez ajouter leurs coordonnées depuis Modifier.</Text>{radiusResult.unknown.map(rowCard)}</>:null}
    {!visible.length&&!loading?<Text style={{color:colors.textMedium,marginVertical:12}}>{radiusResult?'Aucun lieu avec coordonnées dans ce périmètre.':'Aucun lieu dans cette liste.'}</Text>:null}
  </>:null}
  {tab==='adventures'?<>
    <Text style={{color:colors.textMedium,lineHeight:20}}>Les lieux enregistrés volontairement dans le journal de {animal?.name||'votre compagnon'} sont affichés ici. Modifiez ou retirez les repères depuis le souvenir.</Text>
    {!animal?<Text style={{marginTop:12}}>Choisissez un animal pour consulter ses aventures.</Text>:<>
      <SchematicMap rows={adventures} onChoose={setChosenPin}/>
      {chosenPin?<View style={[globalStyles.card,{padding:12}]}><Text style={{fontWeight:'700'}}>{chosenPin.title}</Text><Text>{formatDateFR(chosenPin.entry_date)} {chosenPin.location_label||''}</Text>{chip('Ouvrir ce repère dans OpenStreetMap ↗',()=>openPin(chosenPin))}{chip('Fermer',()=>setChosenPin(null))}</View>:null}
      {adventures.map(r=><View key={String(r.id)} style={[globalStyles.card,{padding:14}]}>
        <Text style={{fontWeight:'600',color:colors.textDark}}>{r.title}</Text><Text>{formatDateFR(r.entry_date)} {r.location_label?' · '+r.location_label:''}</Text>
        {chip('Ouvrir ce lieu dans OpenStreetMap ↗',()=>openPin(r))}
      </View>)}
      {!adventures.length&&!loading?<Text style={{color:colors.textMedium,marginTop:10}}>Aucun lieu de souvenir enregistré.</Text>:null}
    </>}
    <Text style={{color:colors.textMedium,lineHeight:20,marginTop:10}}>Ouvrir un lieu sur une carte externe partage seulement le repère ou le libellé choisi, pas le journal, les photos ou vos notes.</Text>
  </>:null}
 </ScrollView>;
}
