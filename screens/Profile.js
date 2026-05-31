import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator, Alert, ScrollView } from 'react-native';
import { supabase } from '../lib/supabase';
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
            const { data: { user } } = await supabase.auth.getUser();
            await supabase.rpc('delete_user_data', { user_id_param: user.id });
            const { data: { session } } = await supabase.auth.getSession();
            await fetch('https://bkpfezreeqilupdnroac.supabase.co/functions/v1/dynamic-action', {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${session.access_token}`,
                'Content-Type': 'application/json',
              },
            });
            await supabase.auth.signOut();
            onLogout();
          } catch (e) {
            Alert.alert('Erreur', 'Impossible de supprimer le compte');
          }
        }},
      ]
    );
  };

  const handleChangePassword = async () => {
    try {
      await supabase.auth.resetPasswordForEmail(user?.email);
      Alert.alert('Email envoyé !', 'Un lien pour changer votre mot de passe a été envoyé à ' + user?.email);
    } catch (e) {
      Alert.alert("Erreur", "Impossible d'envoyer l'email");
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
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
        <Text style={{ color: 'white', fontSize: 28, fontWeight: '300' }}>Mon profil</Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: 24, paddingBottom: 60 }}>
        <View style={{ alignItems: 'center', marginBottom: 32 }}>
          <View style={{ width: 80, height: 80, borderRadius: 40, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
            <Text style={{ fontSize: 36 }}>👤</Text>
          </View>
          <Text style={{ fontSize: 18, color: colors.textDark, fontWeight: '500' }}>{user?.email}</Text>
        </View>

        <View style={globalStyles.infoCard}>
          <Text style={{ fontSize: 20 }}>📧</Text>
          <View style={{ marginLeft: 14 }}>
            <Text style={globalStyles.infoLabel}>Email</Text>
            <Text style={globalStyles.infoValue}>{user?.email}</Text>
          </View>
        </View>

        <View style={globalStyles.infoCard}>
          <Text style={{ fontSize: 20 }}>📅</Text>
          <View style={{ marginLeft: 14 }}>
            <Text style={globalStyles.infoLabel}>Membre depuis</Text>
            <Text style={globalStyles.infoValue}>{new Date(user?.created_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}</Text>
          </View>
        </View>

        <TouchableOpacity
          style={[globalStyles.btn, { backgroundColor: colors.primaryLight, marginTop: 32 }]}
          onPress={handleChangePassword}>
          <Text style={[globalStyles.btnText, { color: colors.primary }]}>🔑 Changer mon mot de passe</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[globalStyles.btn, { backgroundColor: colors.urgent, marginTop: 12 }]}
          onPress={handleLogout}>
          <Text style={globalStyles.btnText}>🚪 Se déconnecter</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[globalStyles.btn, { backgroundColor: '#FFE8E8', marginTop: 12 }]}
          onPress={handleDeleteAccount}>
          <Text style={[globalStyles.btnText, { color: colors.urgent }]}>🗑️ Supprimer mon compte</Text>
        </TouchableOpacity>

        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 16, marginTop: 24 }}>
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
