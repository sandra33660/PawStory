import React,{createContext,useContext,useEffect,useState} from 'react';
import {Keyboard,Platform,StyleSheet,View} from 'react-native';
import {SafeAreaProvider,SafeAreaView,initialWindowMetrics,useSafeAreaInsets} from 'react-native-safe-area-context';
import {StatusBar} from 'expo-status-bar';
import {colors} from '../constants/colors';

const KeyboardContext=createContext(false);
export const useAppKeyboardVisible=()=>useContext(KeyboardContext);

function WindowContent({children}){
 const [keyboardVisible,setKeyboardVisible]=useState(Keyboard.isVisible());
 const insets=useSafeAreaInsets();
 useEffect(()=>{
   const show=Keyboard.addListener(Platform.OS==='ios'?'keyboardWillShow':'keyboardDidShow',()=>setKeyboardVisible(true));
   const hide=Keyboard.addListener(Platform.OS==='ios'?'keyboardWillHide':'keyboardDidHide',()=>setKeyboardVisible(false));
   return ()=>{show.remove();hide.remove();};
 },[]);
 // A single native safe area owns the four system edges. The keyboard's
 // own resize/avoidance handles the bottom while it is open; do not add
 // the navigation-bar inset a second time on top of the keyboard.
 const edges=keyboardVisible?['top','left','right']:['top','left','right','bottom'];
 useEffect(()=>{
   if(Platform.OS==='android')console.info('PawStory safe insets: '+JSON.stringify({top:insets.top,bottom:insets.bottom,left:insets.left,right:insets.right,keyboard:keyboardVisible}));
 },[insets.top,insets.bottom,insets.left,insets.right,keyboardVisible]);
 return <SafeAreaView style={styles.safe} edges={edges}>
   <StatusBar style="dark"/>
   <KeyboardContext.Provider value={keyboardVisible}><View style={styles.content}>{children}</View></KeyboardContext.Provider>
 </SafeAreaView>;
}
export default function AppFrame({children}){
 return <SafeAreaProvider initialMetrics={initialWindowMetrics} style={styles.safe}><WindowContent>{children}</WindowContent></SafeAreaProvider>;
}
const styles=StyleSheet.create({safe:{flex:1,backgroundColor:colors.background},content:{flex:1,minHeight:0,backgroundColor:colors.background}});
