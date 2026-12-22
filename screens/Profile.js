import React,{useState} from 'react';
import { View, ScrollView, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { Text } from '../components/Typography';
import {resetDemo} from '../lib/demoClient';
import globalStyles from '../styles/global';
import {colors} from '../constants/colors';
export default function Profile({onBack,onLogout,onPrivacy}){
 const [busy,setBusy]=useState(false),[error,setError]=useState('');
 const reset=()=>Alert.alert('Réinitialiser la démo ?', 'Supprime les données et fichiers ajoutés sur ce téléphone, puis restaure les exemples fictifs. Rien n’est envoyé en ligne.',[
   {text:'Annuler',style:'cancel'},{text:'Réinitialiser',style:'destructive',onPress:async()=>{
     setBusy(true);setError('');try{const result=await resetDemo();if(result.error)throw result.error;onLogout();}catch(e){setError(e.message||'Réinitialisation non confirmée.');}finally{setBusy(false);}
   }}
 ]);
 const button=(label,fn)=> <TouchableOpacity onPress={fn} disabled={busy} accessibilityRole="button" style={[globalStyles.btn,{backgroundColor:'#344A37',marginTop:12}]}><Text style={globalStyles.btnText}>{label}</Text></TouchableOpacity>;
 return <ScrollView style={{flex:1,backgroundColor:colors.background}} contentContainerStyle={{padding:24}}>
  <TouchableOpacity onPress={onBack} accessibilityRole="button" style={{padding:12}}><Text>← Retour</Text></TouchableOpacity>
  <Text accessibilityRole="header" style={globalStyles.screenTitle}>Votre espace de démonstration</Text>
  <Text style={{lineHeight:24,color:colors.textDark,marginTop:14}}>Aucun compte réel, mot de passe ou serveur n’est utilisé. Les données de cette bêta restent sur cet appareil, sauf si vous choisissez un partage ou une carte externe.</Text>
  <Text style={{lineHeight:24,color:colors.textDark,marginTop:14}}>Testez librement avec des exemples fictifs : animaux, journal, soins, lieux et fichiers. Les notifications ne sont pas programmées dans cette démonstration.</Text>
  {error?<Text accessibilityRole="alert" style={{color:colors.urgent}}>{error}</Text>:null}
  {busy?<ActivityIndicator/>:null}
  {button('À propos des données de la démo',onPrivacy)}
  {button('Réinitialiser la démo',reset)}
  {button('Retour à PawStory',onBack)}
 </ScrollView>;
}
