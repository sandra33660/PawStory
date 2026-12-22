import React, { useState } from 'react';
import { View, Platform, StatusBar, ScrollView, TouchableOpacity } from 'react-native';
import { Text } from './components/Typography';
import FontGate from './components/FontGate';
import { fontNotices } from './constants/fontNotices';
import { AnimalProvider, AnimalSwitcher, useAnimals } from './lib/AnimalContext';
import Home from './screens/Home';
import Journal from './screens/Journal';
import Health from './screens/Health';
import AnimalProfile from './screens/AnimalProfile';
import BottomNav from './components/BottomNav';
import Profile from './screens/Profile';
import PetGuide from './screens/PetGuide';
import Places from './screens/Places';
import Emergency from './screens/Emergency';
import globalStyles from './styles/global';
import { colors } from './constants/colors';
import { DEMO_USER } from './lib/demoStore.mjs';

function Main({onLogout}) {
  const {selectedId}=useAnimals();
  const [tab,setTab]=useState('home');
  const [overlay,setOverlay]=useState(null);
  const [adding,setAdding]=useState(false);
  const changeTab=t=>{setAdding(false);setTab(t);};
  if(overlay==='privacy'||overlay==='legal') return <DemoInfo onBack={()=>setOverlay('profile')}/>;
  if(overlay==='guide') return <PetGuide onBack={()=>setOverlay(null)} onEmergency={()=>setOverlay('emergency')}/>;
  if(overlay==='emergency') return <Emergency onBack={()=>setOverlay(null)}/>;
  if(overlay==='profile') return <Profile onBack={()=>setOverlay(null)} onLogout={onLogout} onPrivacy={()=>setOverlay('privacy')} onLegal={()=>setOverlay('legal')}/>;
  return <View style={{flex:1,paddingTop:0,backgroundColor:colors.background}}>
    <AnimalSwitcher onAdd={()=>{setAdding(true);setTab('animal');}}/>
    <View key={String(selectedId)} style={{flex:1}}>
      {tab==='home' && <Home onProfile={()=>setOverlay('profile')} onGuide={()=>setOverlay('guide')} onEmergency={()=>setOverlay('emergency')} onPlaces={()=>changeTab('places')} onHealth={()=>changeTab('health')} onJournal={()=>changeTab('journal')} onAddAnimal={()=>{setAdding(true);setTab('animal');}}/>}
      {tab==='animal' && <AnimalProfile onJournal={()=>changeTab('journal')} onGuide={()=>setOverlay('guide')} forceCreate={adding} onCreateDone={()=>setAdding(false)}/>}
      {tab==='journal' && <Journal/>}
      {tab==='health' && <Health onEmergency={()=>setOverlay('emergency')}/>}
      {tab==='places' && <Places/>}
    </View>
    <BottomNav activeTab={tab} onTabChange={changeTab}/>
  </View>;
}
function DemoInfo({onBack}){
 return <ScrollView style={{flex:1,backgroundColor:colors.background}} contentContainerStyle={{padding:24}}>
  <TouchableOpacity onPress={onBack} accessibilityRole="button" style={{padding:12}}><Text>← Retour</Text></TouchableOpacity>
  <Text accessibilityRole="header" style={globalStyles.screenTitle}>À propos de la bêta</Text>
  <Text style={{color:colors.textDark,lineHeight:24,marginTop:16}}>Cette édition est une démonstration autonome de PawStory. Les deux animaux, les rendez-vous et les lieux d'exemple sont fictifs. Vous pouvez ajouter vos propres exemples, modifier et supprimer les données sur ce téléphone. Il n'y a pas de compte réel, d'accès à Supabase ni de synchronisation.</Text>
  <Text style={{color:colors.textDark,lineHeight:24,marginTop:16}}>N'utilisez pas de vraies ordonnances, photos sensibles ou données personnelles pendant les essais. Les rappels visibles restent des exemples : les notifications programmées sont désactivées dans cette édition.</Text>
  <Text style={{color:colors.textDark,lineHeight:24,marginTop:16}}>Le partage de fichiers et l'ouverture volontaire d'une carte ou d'une source vétérinaire utilisent les applications choisies sur votre téléphone; ils peuvent nécessiter Internet. Ils ne sont jamais déclenchés automatiquement.</Text>
  <Text style={{color:colors.textDark,lineHeight:24,marginTop:16}}>Réinitialiser la démo efface les exemples que vous avez ajoutés et recrée les données fictives de départ. Désinstaller cette édition supprime son espace local. Elle est distincte de l'application principale.</Text>
  {fontNotices.map(n=><View key={n.title} style={{marginTop:20}}><Text style={globalStyles.cardTitle}>{n.title}</Text><Text selectable style={{fontSize:13,color:colors.textMedium,lineHeight:20}}>{n.text}</Text></View>)}
 </ScrollView>;
}
function PawStoryApp() {
  const [generation,setGeneration]=useState(0);
  return <View style={{flex:1,backgroundColor:colors.background,paddingTop:Platform.OS==='android'?(StatusBar.currentHeight||0):0}}>
    <StatusBar barStyle="dark-content" backgroundColor={colors.background}/>
    <View style={{backgroundColor:'#344A37',paddingHorizontal:12,paddingVertical:8}}>
      <Text accessibilityRole="header" accessibilityLabel="DEMO LOCALE" style={{color:'#FFFFFF',fontSize:13,fontWeight:'700'}}>DEMO LOCALE — PawStory Carnet+</Text>
      <Text style={{color:'#FFFFFF',fontSize:11}}>Pas de compte ni de synchronisation. Données fictives uniquement.</Text>
    </View>
    <AnimalProvider key={String(generation)} userId={DEMO_USER.id}><Main onLogout={()=>setGeneration(n=>n+1)}/></AnimalProvider>
  </View>;
}

export default function App(){return <FontGate><PawStoryApp/></FontGate>;}
