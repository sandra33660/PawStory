import React from 'react';
import LineIcon, { Emblem, iconFor, symbolLabels } from '../components/LineIcon';
import { View, TouchableOpacity, ScrollView } from 'react-native';
import { Text } from '../components/Typography';
import globalStyles from '../styles/global';
import { colors } from '../constants/colors';
 
export default function Welcome({ onChoice, onBack, onPrivacy }) {
  return (
    <ScrollView style={{flex:1,backgroundColor:colors.background}} contentContainerStyle={[globalStyles.center,{flexGrow:1}]}>
      <Emblem/>
      <Text style={globalStyles.title}>Bienvenue sur PawStory</Text>
      <Text style={globalStyles.subtitle}>Connecte-toi ou crée ton compte pour accéder à l'app</Text>
 
      <TouchableOpacity style={[globalStyles.btn, { backgroundColor: colors.primary }]} onPress={() => onChoice('signup')}>
        <Text style={globalStyles.btnText}>Créer mon compte</Text>
      </TouchableOpacity>
 
      <TouchableOpacity style={[globalStyles.btnOutline, { borderColor: colors.primary }]} onPress={() => onChoice('login')}>
        <Text style={[globalStyles.btnOutlineText, { color: colors.primary }]}>J'ai déjà un compte</Text>
      </TouchableOpacity>
 
      <TouchableOpacity accessibilityRole="button" onPress={onPrivacy} style={{padding:12}}><Text style={{color:colors.primary}}>Politique de confidentialité</Text></TouchableOpacity>
      <TouchableOpacity onPress={onBack} style={{ marginTop: 24 }}>
        <Text style={{ color: colors.textLight, fontSize: 14 }}>← Voir l'onboarding</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}
 