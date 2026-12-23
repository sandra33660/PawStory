import React,{useState} from 'react';
import {ScrollView,View,TouchableOpacity,ActivityIndicator,KeyboardAvoidingView,Platform} from 'react-native';
import {Text,TextInput} from '../components/Typography';
import {supabase} from '../lib/supabase';
import {authStorage} from '../lib/nativeAuthStorage';
import {recoveryMarker} from '../lib/authLinks.mjs';
import globalStyles from '../styles/global';
import {colors} from '../constants/colors';

export default function ResetPassword({onFinish}){
 const [password,setPassword]=useState(''),[confirmation,setConfirmation]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const exit=async(global=false)=>{
   const {error}=await supabase.auth.signOut({scope:global?'global':'local'});
   if(error)throw error;
   await authStorage?.removeItem(recoveryMarker);
   onFinish();
 };
 const change=async()=>{
   if(busy)return;setError('');
   if(password.length<10||password!==confirmation){setError('Saisissez deux fois le même mot de passe (10 caractères minimum).');return;}
   setBusy(true);
   try{
    const {error}=await supabase.auth.updateUser({password});if(error)throw error;
    setPassword('');setConfirmation('');
    await exit(true);
   }catch(e){setError('Modification ou déconnexion non confirmée. Réessayez ou annulez pour vous reconnecter.');}
   finally{setBusy(false);}
 };
 return <KeyboardAvoidingView style={{flex:1,backgroundColor:colors.background}} behavior={Platform.OS==='ios'?'padding':undefined}>
   <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{padding:24,flexGrow:1,justifyContent:'center'}}>
    <Text accessibilityRole="header" style={globalStyles.screenTitle}>Nouveau mot de passe</Text>
    <Text style={{color:colors.textMedium,lineHeight:24,marginBottom:16}}>Choisissez un nouveau mot de passe. Vous devrez ensuite vous reconnecter avec celui-ci.</Text>
    <TextInput style={globalStyles.input} placeholder="Nouveau mot de passe" value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" editable={!busy}/>
    <TextInput style={globalStyles.input} placeholder="Confirmer le mot de passe" value={confirmation} onChangeText={setConfirmation} secureTextEntry autoCapitalize="none" editable={!busy}/>
    {error?<Text accessibilityRole="alert" style={globalStyles.errorText}>{error}</Text>:null}
    <TouchableOpacity disabled={busy} onPress={change} accessibilityRole="button" style={[globalStyles.btn,{backgroundColor:colors.primary}]}>
      {busy?<ActivityIndicator color="white"/>:<Text style={globalStyles.btnText}>Enregistrer le nouveau mot de passe</Text>}
    </TouchableOpacity>
    <TouchableOpacity disabled={busy} onPress={async()=>{setBusy(true);try{await exit();}catch(e){setError('Déconnexion non confirmée. Réessayez.');}finally{setBusy(false);}}} accessibilityRole="button" style={globalStyles.btnOutline}>
      <Text style={{color:colors.primary}}>Annuler et se déconnecter</Text>
    </TouchableOpacity>
   </ScrollView>
 </KeyboardAvoidingView>;
}
