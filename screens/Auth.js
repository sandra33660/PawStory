import React, { useState } from 'react';
import { View, Text, TouchableOpacity, TextInput, ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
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
        const { error } = await supabase.auth.signUp({ email, password });
        if (!error) { setEmailSent(true); return; }
        if (error) throw error;
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
      onSuccess();
    } catch (e) {
      setError(e.message);
    }
    setLoading(false);
  };
 
  if (emailSent) return (
    <View style={[globalStyles.center, { backgroundColor: colors.background }]}>
      <Text style={{ fontSize: 60, marginBottom: 24 }}>📧</Text>
      <Text style={{ fontSize: 22, color: colors.textDark, marginBottom: 12, textAlign: 'center' }}>Vérifiez votre email !</Text>
      <Text style={{ fontSize: 15, color: colors.textMedium, textAlign: 'center', lineHeight: 24, marginBottom: 32 }}>
        Un email de confirmation a été envoyé à {'
'}<Text style={{ color: colors.primary, fontWeight: '600' }}>{email}</Text>{'

'}Cliquez sur le lien dans l'email pour activer votre compte.
      </Text>
      <TouchableOpacity style={[globalStyles.btn, { backgroundColor: colors.primary, width: '80%' }]} onPress={() => onBack()}>
        <Text style={globalStyles.btnText}>← Retour à la connexion</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={{ flexGrow: 1, padding: 32 }}>
        <TouchableOpacity onPress={onBack} style={globalStyles.backBtn}>
          <Text style={globalStyles.backBtnText}>← Retour</Text>
        </TouchableOpacity>
 
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 40 }}>
          <Text style={globalStyles.bigEmoji}>🐾</Text>
          <Text style={globalStyles.title}>{mode === 'signup' ? 'Créer mon compte' : 'Se connecter'}</Text>
          {error ? <Text style={globalStyles.errorText}>{error}</Text> : null}
 
          <TextInput style={globalStyles.input} placeholder="Email" placeholderTextColor={colors.textDisabled} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
          <View style={{ position: 'relative' }}>
            <TextInput style={globalStyles.input} placeholder="Mot de passe" placeholderTextColor={colors.textDisabled} value={password} onChangeText={setPassword} secureTextEntry={!showPassword} />
            <TouchableOpacity onPress={() => setShowPassword(!showPassword)}
              style={{ position: 'absolute', right: 16, top: 16 }}>
              <Text style={{ fontSize: 18 }}>{showPassword ? '🙈' : '👁️'}</Text>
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
 