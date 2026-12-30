import React, { useState, useEffect } from 'react';
import { View, ActivityIndicator, AppState, Linking } from 'react-native';
import { Text } from './components/Typography';
import FontGate from './components/FontGate';
import AppFrame from './components/AppFrame';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase, supabaseConfigError } from './lib/supabase';
import {authStorage} from './lib/nativeAuthStorage';
import {parseAuthCallback,recoveryMarker} from './lib/authLinks.mjs';
import ResetPassword from './screens/ResetPassword';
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
  return <View style={{flex:1,backgroundColor:colors.background}}>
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
  const [publicPrivacy,setPublicPrivacy]=useState(false);
  const [mode,setMode]=useState('signup');
  const [session,setSession]=useState(null);
  const [loading,setLoading]=useState(true);
  const [linkChecking,setLinkChecking]=useState(false),[recoveryPending,setRecoveryPending]=useState(false),[linkError,setLinkError]=useState('');
  useEffect(()=>{
    if(supabaseConfigError){setLoading(false);return;}
    let mounted=true,initialising=true,queuedLink=null,linkQueue=Promise.resolve();const handled=new Set();
    async function handleLink(raw){
      if(!raw||handled.has(raw))return;
      let parsed;
      try{parsed=parseAuthCallback(raw);}catch(e){if(mounted)setLinkError(e.message);return;}
      if(!parsed)return;
      handled.add(raw);if(mounted){setLinkChecking(true);setLinkError('');}
      let previousRecovery=false;
      try{
        previousRecovery=await authStorage?.getItem(recoveryMarker)==='1';
        if(parsed.recovery){await authStorage?.setItem(recoveryMarker,'1');if(mounted)setRecoveryPending(true);}
        const {data,error}=await supabase.auth.exchangeCodeForSession(parsed.code);
        if(error||!data.session)throw Error('Lien expiré ou non valide. Demandez un nouveau message sur cet appareil.');
        if(mounted)setSession(data.session);
        if(!parsed.recovery){await authStorage?.removeItem(recoveryMarker);if(mounted)setRecoveryPending(false);}
      }catch(e){
        if(parsed.recovery&&!previousRecovery){await authStorage?.removeItem(recoveryMarker).catch(()=>{});if(mounted)setRecoveryPending(false);}
        if(mounted){setLinkError('Lien expiré, déjà utilisé ou ouvert sur un autre appareil. Demandez un nouveau message.');setScreen('welcome');}
      }finally{if(mounted)setLinkChecking(false);}
    }
    const {data:{subscription}}=supabase.auth.onAuthStateChange((event,s)=>{
      if(!mounted)return;
      setSession(s);
      if(event==='PASSWORD_RECOVERY')setRecoveryPending(true);
      if(event==='SIGNED_OUT'){setRecoveryPending(false);setScreen('welcome');clearAllHealthNotifications().catch(()=>{});}
    });
    const enqueue=raw=>{linkQueue=linkQueue.catch(()=>{}).then(()=>handleLink(raw));return linkQueue;};
    const linkSub=Linking.addEventListener('url',event=>{if(initialising)queuedLink=event.url;else enqueue(event.url);});
    async function init(){
      try {
        const {data,error}=await supabase.auth.getSession();
        if(error)throw error;
        if(!mounted)return;
        setSession(data.session);
        const pending=await authStorage?.getItem(recoveryMarker);
        if(data.session&&pending==='1')setRecoveryPending(true);
        if(!data.session){if(pending)await authStorage?.removeItem(recoveryMarker);if(await AsyncStorage.getItem('onboarding_seen'))setScreen('welcome');}
        const initialUrl=await Linking.getInitialURL();initialising=false;
        await enqueue(initialUrl);if(queuedLink)await enqueue(queuedLink);
      }catch(e){if(mounted)setScreen('welcome');}
      finally{initialising=false;if(mounted)setLoading(false);}
    }
    init();
    return ()=>{mounted=false;subscription.unsubscribe();linkSub.remove();};
  },[]);
  const userId=session?.user.id;
  useEffect(()=>{
    if(!userId||recoveryPending||linkChecking)return;
    const sync=()=>syncHealthNotifications(userId).catch(()=>{});
    supabase.auth.startAutoRefresh();sync();
    const sub=AppState.addEventListener('change',state=>{
      if(state==='active'){supabase.auth.startAutoRefresh();sync();}
      else supabase.auth.stopAutoRefresh();
    });
    return ()=>{sub.remove();supabase.auth.stopAutoRefresh();};
  },[userId,recoveryPending,linkChecking]);
  if(publicPrivacy&&!userId) return <PrivacyPolicy onBack={()=>setPublicPrivacy(false)}/>;
  if(supabaseConfigError) return <View style={{flex:1,padding:24,justifyContent:'center',backgroundColor:colors.background}}><Text style={{color:colors.textDark}}>{supabaseConfigError}</Text><Text accessibilityRole="button" onPress={()=>setPublicPrivacy(true)} style={{color:colors.primary,paddingVertical:16}}>Politique de confidentialité</Text></View>;
  if(loading||linkChecking) return <View style={{flex:1,alignItems:'center',justifyContent:'center',backgroundColor:colors.background}}><ActivityIndicator size="large" color={colors.primary}/></View>;
  if(recoveryPending&&userId)return <ResetPassword onFinish={()=>{setRecoveryPending(false);setSession(null);setScreen('welcome');}}/>;
  if(linkError)return <View style={{flex:1,padding:24,justifyContent:'center',backgroundColor:colors.background}}><Text accessibilityRole="alert" style={{color:colors.urgent,marginBottom:16}}>{linkError}</Text><Text accessibilityRole="button" onPress={()=>setLinkError('')} style={{color:colors.primary,fontWeight:'600',padding:12}}>Revenir à PawStory</Text></View>;
  if(userId) return <AnimalProvider key={userId} userId={userId}><Main onLogout={()=>{setSession(null);setScreen('welcome');}}/></AnimalProvider>;
  if(screen==='onboarding') return <Onboarding onFinish={m=>{if(m){setMode(m);setScreen('auth');}else setScreen('welcome');}}/>;
  if(screen==='welcome') return <Welcome onChoice={m=>{setMode(m);setScreen('auth');}} onBack={()=>setScreen('onboarding')} onPrivacy={()=>setPublicPrivacy(true)}/>;
  return <Auth mode={mode} onSuccess={()=>{}} onBack={()=>setScreen('welcome')} onPrivacy={()=>setPublicPrivacy(true)}/>;
}

export default function App(){return <AppFrame><FontGate><PawStoryApp/></FontGate></AppFrame>;}
