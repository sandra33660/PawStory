import React, { useState, useEffect } from 'react';
import LineIcon, { Emblem, iconFor, symbolLabels } from '../components/LineIcon';
import { View, TouchableOpacity, ActivityIndicator, Alert, ScrollView } from 'react-native';
import { Text } from '../components/Typography';
import { supabase } from '../lib/supabase';
import {ensurePkceCrypto} from '../lib/nativeAuthStorage';
import {authRecoveryRedirect} from '../lib/authLinks.mjs';
import { clearAllHealthNotifications } from '../utils/notifications';
import globalStyles from '../styles/global';
import { colors } from '../constants/colors';

export default function Profile({ onBack, onLogout, onPrivacy, onLegal }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      setUser(user);
      setLoading(false);
    });
  }, []);

  const handleDeleteAccount = async () => {
    Alert.alert(
      'Supprimer mon compte',
      'Toutes vos données (animaux, souvenirs, rappels, photos) seront définitivement supprimées. Cette action est irréversible.',
      [
        { text: 'Annuler', style: 'cancel' },
        { text: 'Supprimer', style: 'destructive', onPress: async () => {
          try {
            const { data,error } = await supabase.functions.invoke('delete-account',{body:{}});
            if (error || !data?.deleted) throw error || new Error('Suppression non confirmée');
            await clearAllHealthNotifications().catch(()=>{});
            await supabase.auth.signOut({scope:'local'}).catch(()=>{});
            onLogout();
          } catch (e) {
            Alert.alert('Suppression non confirmée', 'Impossible de confirmer la suppression complète. Réessayez ou contactez le support.');
          }
        }},
      ]
    );
  };

  const handleChangePassword = async () => {
    try {
      ensurePkceCrypto();
      const { error } = await supabase.auth.resetPasswordForEmail(user?.email,{redirectTo:authRecoveryRedirect}); if (error) throw error;
      Alert.alert('Email envoyé !', 'Un lien pour changer votre mot de passe a été envoyé à ' + user?.email);
    } catch (e) {
      Alert.alert("Erreur", "Impossible d'envoyer l'email");
    }
  };

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut();
    if(error){ Alert.alert('Erreur',error.message); return; }
    await clearAllHealthNotifications().catch(()=>{});
    onLogout();
  };

  if (loading) return <View style={globalStyles.center}><ActivityIndicator color={colors.primary} /></View>;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={[globalStyles.header, { backgroundColor: colors.primary }]}>
        <TouchableOpacity onPress={onBack}
          style={{ alignSelf: 'flex-start', backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 12, padding: 8, paddingHorizontal: 14, marginBottom: 12 }}>
          <Text style={{ color: 'white', fontSize: 14 }}>← Retour</Text>
        </TouchableOpacity>
        <Text accessibilityRole="header" style={globalStyles.headerTitle}>Mon profil</Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: 24, paddingBottom: 60 }}>
        <View style={{ alignItems: 'center', marginBottom: 32 }}>
          <View style={{ width: 80, height: 80, borderRadius: 40, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
            <LineIcon name="user" size={36}/>
          </View>
          <Text style={{ fontSize: 18, color: colors.textDark, fontWeight: '500' }}>{user?.email}</Text>
        </View>

        <View style={globalStyles.infoCard}>
          <LineIcon name="mail"/>
          <View style={{ marginLeft: 14 }}>
            <Text style={globalStyles.infoLabel}>Email</Text>
            <Text style={globalStyles.infoValue}>{user?.email}</Text>
          </View>
        </View>

        <View style={globalStyles.infoCard}>
          <LineIcon name="calendar"/>
          <View style={{ marginLeft: 14 }}>
            <Text style={globalStyles.infoLabel}>Membre depuis</Text>
            <Text style={globalStyles.infoValue}>{new Date(user?.created_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}</Text>
          </View>
        </View>

        <TouchableOpacity
          style={[globalStyles.btn, { backgroundColor: colors.primaryLight, marginTop: 32 }]}
          onPress={handleChangePassword}>
          <Text style={[globalStyles.btnText, { color: colors.primary }]}>Changer mon mot de passe</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[globalStyles.btn, { backgroundColor: colors.primary, marginTop: 12 }]}
          onPress={handleLogout}>
          <Text style={globalStyles.btnText}>Se déconnecter</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[globalStyles.btn, { backgroundColor: '#F6E5DF', marginTop: 12 }]}
          onPress={handleDeleteAccount}>
          <Text style={[globalStyles.btnText, { color: colors.urgent }]}>Supprimer mon compte</Text>
        </TouchableOpacity>

        <View style={{ flexDirection:'row',flexWrap:'wrap',justifyContent:'center',gap:16, marginTop: 24 }}>
          <TouchableOpacity onPress={onPrivacy}>
            <Text style={{ color: colors.primary, fontSize: 12 }}>Politique de confidentialité</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={onLegal}>
            <Text style={{ color: colors.primary, fontSize: 12 }}>Mentions légales</Text>
          </TouchableOpacity>
        </View>

        <Text style={{ textAlign: 'center', color: colors.textLight, fontSize: 11, marginTop: 12, lineHeight: 18 }}>
          Conformément au RGPD, vous avez le droit de supprimer toutes vos données personnelles.
          Cette action est irréversible.
        </Text>
      </ScrollView>
    </View>
  );
}
