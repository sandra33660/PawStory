import React, { useState } from 'react';
import LineIcon, { Emblem, iconFor, symbolLabels } from '../components/LineIcon';
import { View, TouchableOpacity, ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, Alert } from 'react-native';
import { Text, TextInput } from '../components/Typography';
import { supabase } from '../lib/supabase';
import {ensurePkceCrypto} from '../lib/nativeAuthStorage';
import {authConfirmRedirect,authRecoveryRedirect} from '../lib/authLinks.mjs';
import globalStyles from '../styles/global';
import { colors } from '../constants/colors';
 
export default function Auth({ mode, onSuccess, onBack, onPrivacy }) {
  const [emailSent, setEmailSent] = useState(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
 
  const handleAuth = async () => {
    setLoading(true);
    setError('');
    try {
      if (mode === 'signup') {
        if(password.length<10)throw Error('Choisissez un mot de passe de 10 caractères minimum.');
        ensurePkceCrypto();
        const { data,error } = await supabase.auth.signUp({ email: email.trim(), password,options:{emailRedirectTo:authConfirmRedirect} });
        if(error)throw error;
        if(!data.session){setEmailSent('signup');setLoading(false);return;}
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
      }
      onSuccess();
    } catch (e) {
      setError(e.message);
    }
    setLoading(false);
  };
 
  const requestRecovery=async()=>{
    const address=email.trim();if(!address){setError('Saisissez votre adresse email.');return;}
    setLoading(true);setError('');try{ensurePkceCrypto();const {error}=await supabase.auth.resetPasswordForEmail(address,{redirectTo:authRecoveryRedirect});if(error)throw error;setEmailSent('recovery');}catch(e){setError('Envoi non confirmé. Réessayez dans quelques instants.');}finally{setLoading(false);}
  };
  if (emailSent) return (
    <ScrollView style={{flex:1,backgroundColor:colors.background}} contentContainerStyle={[globalStyles.center,{flexGrow:1}]}>
      <Emblem name="mail"/>
      <Text style={{ fontSize: 22, color: colors.textDark, marginBottom: 12, textAlign: 'center' }}>Vérifiez votre email !</Text>
      <Text style={{ fontSize: 15, color: colors.textMedium, textAlign: 'center', lineHeight: 24, marginBottom: 32 }}>
        {emailSent==='recovery'?"Si cette adresse possède un compte, un lien de récupération a été demandé. Ouvrez-le sur cet appareil pour choisir un nouveau mot de passe.":"Vérifiez votre email et ouvrez le lien de confirmation sur cet appareil pour activer votre compte."}
      </Text>
      <TouchableOpacity style={[globalStyles.btn, { backgroundColor: colors.primary, width: '80%' }]} onPress={() => onBack()}>
        <Text style={globalStyles.btnText}>← Retour à la connexion</Text>
      </TouchableOpacity>
    </ScrollView>
  );

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, padding: 32 }}>
        <TouchableOpacity onPress={onBack} style={globalStyles.backBtn}>
          <Text style={globalStyles.backBtnText}>← Retour</Text>
        </TouchableOpacity>
 
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 40 }}>
          <Emblem/>
          <Text style={globalStyles.title}>{mode === 'signup' ? 'Créer mon compte' : 'Se connecter'}</Text>
          {error ? <Text style={globalStyles.errorText}>{error}</Text> : null}
 
          <TextInput style={globalStyles.input} placeholder="Email" placeholderTextColor={colors.textDisabled} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
          <View style={{ position: 'relative', width: '100%' }}>
            <TextInput style={[globalStyles.input,{paddingRight:52}]} placeholder="Mot de passe" placeholderTextColor={colors.textDisabled} value={password} onChangeText={setPassword} secureTextEntry={!showPassword} />
            <TouchableOpacity accessibilityRole="button" accessibilityLabel={showPassword?"Masquer le mot de passe":"Afficher le mot de passe"} onPress={() => setShowPassword(!showPassword)}
              style={{ position: 'absolute', right: 4, top: 2, padding:12 }}>
              <LineIcon name={showPassword?"eye-off":"eye"}/>
            </TouchableOpacity>
          </View>
 
          <TouchableOpacity style={[globalStyles.btn, { backgroundColor: colors.primary }]} onPress={handleAuth} disabled={loading}>
            {loading ? <ActivityIndicator color="white" /> : <Text style={globalStyles.btnText}>{mode === 'signup' ? 'Créer mon compte' : 'Se connecter'}</Text>}
          </TouchableOpacity>
          <TouchableOpacity accessibilityRole="button" onPress={onPrivacy} style={{padding:12}}><Text style={{color:colors.primary}}>Politique de confidentialité</Text></TouchableOpacity>
          {mode==='login'?<TouchableOpacity accessibilityRole="button" onPress={requestRecovery} disabled={loading} style={{padding:12}}><Text style={{color:colors.primary,fontWeight:'600'}}>Mot de passe oublié ?</Text></TouchableOpacity>:null}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
 