import React,{useState} from 'react';
import { View, ScrollView, TouchableOpacity, Linking } from 'react-native';
import { Text } from '../components/Typography';
import {useAnimals} from '../lib/AnimalContext';
import {emergencySources,emergencySourcesCheckedOn,dialablePhone} from '../utils/vetGuide.mjs';
import globalStyles from '../styles/global';
import {colors} from '../constants/colors';
export default function Emergency({onBack}){
 const {animal}=useAnimals(),[error,setError]=useState('');
 const phone=animal?.archived_at?null:dialablePhone(animal?.vet_phone);
 const open=url=>{setError('');Linking.openURL(url).catch(()=>setError('Impossible d’ouvrir ce lien ou le téléphone. Utilisez les coordonnées affichées.'));};
 const action=(label,onPress,urgent=false)=><TouchableOpacity accessibilityRole="button" onPress={onPress} style={[globalStyles.btn,{backgroundColor:urgent?'#963B35':'#344A37',marginTop:10}]}><Text style={globalStyles.btnText}>{label}</Text></TouchableOpacity>;
 return <ScrollView style={{flex:1,backgroundColor:colors.background}} contentContainerStyle={{padding:20,paddingBottom:40}}>
  <TouchableOpacity onPress={onBack} accessibilityRole="button" style={{padding:12,alignSelf:'flex-start'}}><Text style={{fontWeight:'600',color:'#344A37'}}>← Retour</Text></TouchableOpacity>
  <Text accessibilityRole="header" style={globalStyles.screenTitle}>Aide vétérinaire</Text>
  <View style={[globalStyles.card,{padding:16,marginTop:12,borderLeftWidth:4,borderLeftColor:'#963B35'}]}>
   <Text style={{fontWeight:'700',fontSize:18,color:'#963B35'}}>Si vous pensez que votre animal est en danger, appelez un vétérinaire sans attendre.</Text>
   <Text style={{lineHeight:22,color:colors.textDark,marginTop:8}}>Respiration difficile, perte de conscience, convulsions, saignement important, accident grave ou exposition possible à un toxique nécessitent notamment une aide urgente. D’autres situations peuvent aussi être graves : cette liste n’évalue pas l’état de votre animal.</Text>
   <Text style={{lineHeight:22,color:colors.textDark,marginTop:8}}>En dehors des horaires, appelez votre clinique habituelle ou consultez ses instructions pour le service de garde. Demandez comment vous présenter. Ne tentez pas de traitement sans avis vétérinaire.</Text>
   {phone?action('Ouvrir le téléphone : '+(animal.vet_name||'mon vétérinaire'),()=>open('tel:'+phone),true):null}
   {action('Trouver un vétérinaire — annuaire officiel France',()=>open(emergencySources.directory.url),true)}
   {action('Consignes de l’Ordre des vétérinaires',()=>open(emergencySources.guidance.url))}
  </View>
  {error?<Text accessibilityRole="alert" style={{color:colors.urgent}}>{error}</Text>:null}
  <Text accessibilityRole="header" style={[globalStyles.sectionTitle,{marginTop:20}]}>SUSPICION D’INTOXICATION · FRANCE</Text>
  <Text style={{color:colors.textDark,lineHeight:22}}>Contactez votre vétérinaire et, si nécessaire, un centre antipoison animal. Les centres répondent à des questions toxicologiques; ils ne remplacent pas un examen ni un service d’urgence.</Text>
  {emergencySources.poisons.map(p=><View key={p.name} style={[globalStyles.card,{padding:14,marginTop:10}]}>
   <Text style={globalStyles.cardTitle}>{p.name}</Text><Text style={{fontSize:16,fontWeight:'600'}}>{p.display}</Text><Text style={{color:colors.textMedium}}>{p.hours}. Disponibilité non vérifiée en temps réel.</Text>
   {action('Ouvrir le téléphone',()=>open('tel:'+p.phone))}
   {action('Voir la source officielle ↗',()=>open(p.url))}
  </View>)}
  {action('Contacts d’urgence officiels en France ↗',()=>open(emergencySources.contacts.url))}
  <Text style={{color:colors.textMedium,lineHeight:20,marginTop:12}}>Coordonnées et horaires publiés vérifiés le {emergencySourcesCheckedOn.split('-').reverse().join('/')}. Ils peuvent évoluer ; PawStory ne vérifie pas les disponibilités en direct et ne réalise pas l’appel à votre place. Si vous êtes hors de France, utilisez le service vétérinaire d’urgence local. Aucune disponibilité, délai ou prestation n’est garantie. PawStory ne fournit ni diagnostic ni conseil de dosage.</Text>
 </ScrollView>;
}
