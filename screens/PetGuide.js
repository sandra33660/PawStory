import React,{useState} from 'react';
import LineIcon, { Emblem, iconFor, symbolLabels } from '../components/LineIcon';
import { View, ScrollView, TouchableOpacity, Linking } from 'react-native';
import { Text } from '../components/Typography';
import globalStyles from '../styles/global';
import {colors} from '../constants/colors';
import {guideData,sourcesCheckedOn} from '../utils/vetGuide.mjs';

export default function PetGuide({onBack,onEmergency}){
 const [species,setSpecies]=useState(null),[stage,setStage]=useState(null),[error,setError]=useState('');
 const guide=species?guideData[species]:null;
 const back=()=>{setError('');if(stage)setStage(null);else if(species)setSpecies(null);else onBack();};
 const button=(label,press)=><TouchableOpacity accessibilityRole="button" onPress={press} style={[globalStyles.card,{padding:18}]}><Text style={{color:'#344A37',fontWeight:'600',fontSize:16}}>{label}</Text></TouchableOpacity>;
 const open=url=>Linking.openURL(url).catch(()=>setError('Impossible d’ouvrir cette source. Réessayez.'));
 return <View style={{flex:1,backgroundColor:colors.background}}>
  <View style={[globalStyles.header,{backgroundColor:'#344A37'}]}>
    <TouchableOpacity onPress={back} accessibilityRole="button" style={{padding:12,alignSelf:'flex-start'}}><Text style={{color:'white',fontWeight:'600'}}>← Retour</Text></TouchableOpacity>
    <Text accessibilityRole="header" style={globalStyles.headerTitle}>{stage?stage.age:species||'Guide de vie'}</Text>
  </View>
  <ScrollView contentContainerStyle={{padding:20,paddingBottom:36}}>
    {error?<Text accessibilityRole="alert" style={{color:colors.urgent}}>{error}</Text>:null}
    <Text style={{color:colors.textDark,lineHeight:22,marginBottom:12}}>Repères généraux de bien-être et questions à poser au vétérinaire. Ce guide n'évalue pas la santé de votre animal, ne pose aucun diagnostic, ne prescrit aucun traitement ni dosage. Un changement qui vous inquiète mérite un appel au vétérinaire, même s’il n’est pas décrit ici.</Text>
    {button('Besoin d’une aide vétérinaire / urgence',onEmergency)}
    {!guide?<>{Object.entries(guideData).map(([name,value])=><TouchableOpacity key={name} onPress={()=>setSpecies(name)} accessibilityRole="button" style={[globalStyles.card,{padding:16,flexDirection:'row',alignItems:'center',gap:12}]}><LineIcon name="book-open" size={25}/><Text style={{fontWeight:'600',fontSize:18,color:colors.textDark}}>{name}</Text></TouchableOpacity>)}</>:<>
      <Text style={{color:colors.textMedium,lineHeight:22,marginBottom:10}}>{guide.summary}</Text>
      {!stage?guide.tranches.map(t=><TouchableOpacity key={t.age} onPress={()=>setStage(t)} accessibilityRole="button" style={[globalStyles.card,{padding:18,flexDirection:'row',gap:10}]}><LineIcon name="bookmark" size={22}/><Text style={{fontSize:16,fontWeight:'600',color:colors.textDark}}>{t.age}</Text></TouchableOpacity>):
        Object.entries(stage.sections).map(([label,body])=><View key={label} style={[globalStyles.card,{padding:16}]}><Text accessibilityRole="header" style={{fontWeight:'700',color:'#344A37',marginBottom:8}}>{label}</Text><Text style={{color:colors.textDark,lineHeight:22}}>{body}</Text></View>)}
      <View style={{paddingTop:10}}>
        <Text accessibilityRole="header" style={{fontWeight:'700',color:colors.textDark}}>Sources vétérinaires</Text>
        <Text style={{color:colors.textMedium,marginBottom:8}}>Liens vérifiés le {sourcesCheckedOn.split('-').reverse().join('/')}. Certaines sources sont en anglais.</Text>
        {guide.sources.map(link=><TouchableOpacity key={link.url} accessibilityRole="link" onPress={()=>open(link.url)} style={{paddingVertical:12}}><Text style={{color:'#344A37',textDecorationLine:'underline'}}>{link.label} ↗</Text></TouchableOpacity>)}
      </View>
    </>}
  </ScrollView>
 </View>;
}
