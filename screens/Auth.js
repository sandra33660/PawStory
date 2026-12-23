import React, { useState } from 'react';
import LineIcon, { Emblem, iconFor, symbolLabels } from '../components/LineIcon';
import { View, TouchableOpacity, ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, Alert } from 'react-native';
import { Text, TextInput } from '../components/Typography';
import { supabase } from '../lib/supabase';
import globalStyles from '../styles/global';
import { colors } from '../constants/colors';
 
export default function Auth({ mode, onSuccess, onBack }) {
  const [emailSent, setEmailSent] = useState(false);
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
        const { error } = await supabase.auth.signUp({ email: email.trim(), password });
        if (!error) { setEmailSent(true); setLoading(false); return; }
        if (error) throw error;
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
 
  if (emailSent) return (
    <ScrollView style={{flex:1,backgroundColor:colors.background}} contentContainerStyle={[globalStyles.center,{flexGrow:1}]}>
      <Emblem name="mail"/>
      <Text style={{ fontSize: 22, color: colors.textDark, marginBottom: 12, textAlign: 'center' }}>Vérifiez votre email !</Text>
      <Text style={{ fontSize: 15, color: colors.textMedium, textAlign: 'center', lineHeight: 24, marginBottom: 32 }}>
        Un lien de confirmation a été envoyé. Cliquez dessus pour activer votre compte.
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
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
 