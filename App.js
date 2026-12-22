import React, { useState, useEffect } from 'react';
import { View, ActivityIndicator, AppState } from 'react-native';
import { Text } from './components/Typography';
import FontGate from './components/FontGate';
import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase, supabaseConfigError } from './lib/supabase';
import { AnimalProvider, AnimalSwitcher, useAnimals } from './lib/AnimalContext';
import { syncHealthNotifications, clearAllHealthNotifications } from './utils/notifications';
import Onboarding from './screens/Onboarding';
import Welcome from './screens/Welcome';
import Auth from './screens/Auth';
import Home from './screens/Home';
import Journal from './screens/Journal';
import Health from './screens/Health';
import AnimalProfile from './screens/AnimalProfile';
import BottomNav from './components/BottomNav';
import Profile from './screens/Profile';
import PrivacyPolicy from './screens/PrivacyPolicy';
import PetGuide from './screens/PetGuide';
import Places from './screens/Places';
import Emergency from './screens/Emergency';
import LegalNotice from './screens/LegalNotice';
import { colors } from './constants/colors';

function Main({onLogout}) {
  const {selectedId}=useAnimals();
  const [tab,setTab]=useState('home');
  const [overlay,setOverlay]=useState(null);
  const [adding,setAdding]=useState(false);
  const changeTab=t=>{setAdding(false);setTab(t);};
  if(overlay==='privacy') return <PrivacyPolicy onBack={()=>setOverlay('profile')}/>;
  if(overlay==='legal') return <LegalNotice onBack={()=>setOverlay('profile')}/>;
  if(overlay==='guide') return <PetGuide onBack={()=>setOverlay(null)} onEmergency={()=>setOverlay('emergency')}/>;
  if(overlay==='emergency') return <Emergency onBack={()=>setOverlay(null)}/>;
  if(overlay==='profile') return <Profile onBack={()=>setOverlay(null)} onLogout={onLogout} onPrivacy={()=>setOverlay('privacy')} onLegal={()=>setOverlay('legal')}/>;
  return <View style={{flex:1,paddingTop:0,backgroundColor:colors.background}}>
    <StatusBar style="dark"/>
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
function PawStoryApp() {
  const [screen,setScreen]=useState('onboarding');
  const [mode,setMode]=useState('signup');
  const [session,setSession]=useState(null);
  const [loading,setLoading]=useState(true);
  useEffect(()=>{
    if(supabaseConfigError){setLoading(false);return;}
    let mounted=true;
    async function init(){
      try {
        const {data,error}=await supabase.auth.getSession();
        if(error) throw error;
        if(!mounted)return;
        setSession(data.session);
        if(!data.session && await AsyncStorage.getItem('onboarding_seen'))setScreen('welcome');
      } catch(e){if(mounted)setScreen('welcome');}
      finally {if(mounted)setLoading(false);}
    }
    init();
    const {data:{subscription}}=supabase.auth.onAuthStateChange((event,s)=>{
      setSession(s);
      // Signed-out only, not the initial empty session (keep onboarding for new users).
      if(event==='SIGNED_OUT') {setScreen('welcome');clearAllHealthNotifications().catch(()=>{});}
    });
    return ()=>{mounted=false;subscription.unsubscribe();};
  },[]);
  const userId=session?.user.id;
  useEffect(()=>{
    if(!userId)return;
    const sync=()=>syncHealthNotifications(userId).catch(()=>{});
    supabase.auth.startAutoRefresh();sync();
    const sub=AppState.addEventListener('change',state=>{
      if(state==='active'){supabase.auth.startAutoRefresh();sync();}
      else supabase.auth.stopAutoRefresh();
    });
    return ()=>{sub.remove();supabase.auth.stopAutoRefresh();};
  },[userId]);
  if(supabaseConfigError) return <View style={{flex:1,padding:24,justifyContent:'center',backgroundColor:colors.background}}><Text style={{color:colors.textDark}}>{supabaseConfigError}</Text></View>;
  if(loading) return <View style={{flex:1,alignItems:'center',justifyContent:'center',backgroundColor:colors.background}}><ActivityIndicator size="large" color={colors.primary}/></View>;
  if(userId) return <AnimalProvider key={userId} userId={userId}><Main onLogout={()=>{setSession(null);setScreen('welcome');}}/></AnimalProvider>;
  if(screen==='onboarding') return <Onboarding onFinish={m=>{if(m){setMode(m);setScreen('auth');}else setScreen('welcome');}}/>;
  if(screen==='welcome') return <Welcome onChoice={m=>{setMode(m);setScreen('auth');}} onBack={()=>setScreen('onboarding')}/>;
  return <Auth mode={mode} onSuccess={()=>{}} onBack={()=>setScreen('welcome')}/>;
}

export default function App(){return <FontGate><PawStoryApp/></FontGate>;}
