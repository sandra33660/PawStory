import React,{useEffect,useState} from 'react';
import {View,Text as NativeText,TouchableOpacity,ActivityIndicator,Platform} from 'react-native';
import * as Font from 'expo-font';
import {requiredFaces} from '../constants/typography.mjs';
import {colors} from '../constants/colors';

// Static require() fallbacks support Expo Go/web, while the config plugin
// links the same fonts into the native build before first render.
const assets={
 'Inter-Regular':require('../assets/fonts/Inter-Regular.ttf'),
 'Inter-Medium':require('../assets/fonts/Inter-Medium.ttf'),
 'Inter-SemiBold':require('../assets/fonts/Inter-SemiBold.ttf'),
 'Inter-Bold':require('../assets/fonts/Inter-Bold.ttf'),
 'Lora-Regular':require('../assets/fonts/Lora-Regular.ttf'),
 'Lora-SemiBold':require('../assets/fonts/Lora-SemiBold.ttf'),
};
export default function FontGate({children}){
 const [ready,setReady]=useState(false),[error,setError]=useState(false),[retry,setRetry]=useState(0);
 useEffect(()=>{
   let active=true;
   async function load(){
     setReady(false);setError(false);
     try{
       const missing=Object.fromEntries(requiredFaces.filter(name=>!Font.isLoaded(name)).map(name=>[name,assets[name]]));
       if(Object.keys(missing).length)await Font.loadAsync(missing);
       if(!requiredFaces.every(name=>Font.isLoaded(name)))throw Error('Missing local typefaces');
       console.info('PawStory fonts ready: '+requiredFaces.join(', '));
       if(active)setReady(true);
     }catch(e){if(active)setError(true);}
   }
   load();return ()=>{active=false;};
 },[retry]);
 if(ready)return children;
 const fallback=Font.isLoaded('Inter-Regular')?'Inter-Regular':Platform.OS==='android'?'sans-serif':undefined;
 return <View style={{flex:1,padding:24,justifyContent:'center',alignItems:'center',backgroundColor:colors.background}}>
  {error?<><NativeText accessibilityRole="alert" style={{fontFamily:fallback,color:colors.textDark,fontSize:16,textAlign:'center'}}>Les polices intégrées n’ont pas pu être chargées.</NativeText>
  <TouchableOpacity accessibilityRole="button" onPress={()=>setRetry(n=>n+1)} style={{marginTop:16,padding:16,backgroundColor:colors.primary,borderRadius:8}}>
    <NativeText style={{fontFamily:fallback,color:'#FFFFFF',fontSize:16}}>Réessayer</NativeText>
  </TouchableOpacity></>:<ActivityIndicator size="large" color={colors.primary} accessibilityLabel="Chargement des polices locales"/>}
 </View>;
}
