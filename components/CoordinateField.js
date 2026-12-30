import React,{useState,useRef,useEffect} from 'react';
import { View, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Text, TextInput } from './Typography';
import {captureApproximatePoint} from '../utils/gps';
import globalStyles from '../styles/global';
import {colors} from '../constants/colors';
export default function CoordinateField({latitude,longitude,onChange,disabled=false}){
 const [open,setOpen]=useState(latitude!=null||longitude!=null);
 const [busy,setBusy]=useState(false),[error,setError]=useState('');
 const mounted=useRef(true);useEffect(()=>{mounted.current=true;return ()=>{mounted.current=false;};},[]);
 const capture=async()=>{if(busy||disabled)return;setBusy(true);setError('');try{const point=await captureApproximatePoint();if(mounted.current)onChange(point);}catch(e){if(mounted.current)setError(e.message||'Position indisponible.');}finally{if(mounted.current)setBusy(false);}};
 return <View style={{marginVertical:10}}>
   <TouchableOpacity onPress={()=>setOpen(!open)} accessibilityRole="button" accessibilityState={{expanded:open}} style={{padding:12,borderRadius:12,backgroundColor:colors.background}}><Text style={{color:colors.textDark,fontWeight:'600'}}>📍 Repère de carte facultatif {open?'−':'+'}</Text></TouchableOpacity>
   {open?<View style={{padding:8}}>
     <Text style={{color:colors.textMedium,lineHeight:20}}>Le repère n'est enregistré dans votre compte que si vous validez la fiche. Le téléphone peut fournir une position précise ; PawStory arrondit automatiquement les coordonnées à trois décimales. Aucun suivi en arrière-plan. Vous pouvez saisir un repère manuellement, sans autoriser la localisation, ou ne rien indiquer.</Text>
     {error?<Text accessibilityRole="alert" style={{color:colors.urgent}}>{error}</Text>:null}
     {busy?<ActivityIndicator accessibilityLabel="Recherche de la position"/>:null}
     <TouchableOpacity accessibilityRole="button" disabled={busy||disabled} onPress={capture} style={{padding:12,backgroundColor:colors.card,borderRadius:12,marginVertical:8}}><Text style={{color:colors.primary,fontWeight:'600'}}>Utiliser ma position actuelle (repère arrondi)</Text></TouchableOpacity>
     <TextInput style={globalStyles.input} value={latitude==null?'':String(latitude)} onChangeText={v=>onChange({latitude:v})} placeholder="Latitude (-90 à 90)" accessibilityLabel="Latitude" keyboardType="default" editable={!busy&&!disabled}/>
     <TextInput style={globalStyles.input} value={longitude==null?'':String(longitude)} onChangeText={v=>onChange({longitude:v})} placeholder="Longitude (-180 à 180)" accessibilityLabel="Longitude" keyboardType="default" editable={!busy&&!disabled}/>
     <TouchableOpacity accessibilityRole="button" disabled={busy||disabled} onPress={()=>onChange({latitude:null,longitude:null})} style={{padding:10}}><Text style={{color:colors.primary}}>Effacer le repère</Text></TouchableOpacity>
   </View>:null}
 </View>;
}
