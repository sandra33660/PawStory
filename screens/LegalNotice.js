import React from 'react';
import { View, ScrollView, TouchableOpacity } from 'react-native';
import { Text } from '../components/Typography';
import {fontNotices} from '../constants/fontNotices';
import globalStyles from '../styles/global';
import { colors } from '../constants/colors';

export default function LegalNotice({ onBack }) {
  const contact=process.env.EXPO_PUBLIC_SUPPORT_EMAIL||'Contact à valider avant diffusion.';
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={[globalStyles.header, { backgroundColor: colors.primary }]}>
        <TouchableOpacity onPress={onBack}
          style={{ alignSelf: 'flex-start', backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 12, padding: 8, paddingHorizontal: 14, marginBottom: 12 }}>
          <Text style={{ color: 'white', fontSize: 14 }}>← Retour</Text>
        </TouchableOpacity>
        <Text accessibilityRole="header" style={globalStyles.headerTitle}>Mentions légales</Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: 24 }}>
        {[
          ['Éditeur', 'PawStory\nSandra Brun\nContact : '+contact+'\nMentions complètes à valider avant diffusion selon le statut de l’éditeur.'],
          ['Hébergement', 'Supabase · projet configuré pour PawStory\nhttps://supabase.com\nEntité contractuelle et coordonnées de l’hébergeur à confirmer avant publication.'],
          ['Propriété intellectuelle', 'Les contenus originaux de PawStory sont protégés, sous réserve des droits de tiers et des licences applicables aux composants et polices. Les utilisateurs conservent leurs droits sur les contenus qu’ils ajoutent.'],
          ['Responsabilité', 'Les guides et liens de PawStory fournissent des repères généraux pour le bien-être animal. L’application n’est pas un vétérinaire, ne réalise pas de diagnostic, de prescription, de conseil de dosage ni de triage automatisé. Les rappels sont des aides à l’organisation, pas une garantie qu’un soin sera effectué à l’heure. En cas de doute, contactez un vétérinaire. Ces indications ne restreignent pas les droits légaux des utilisateurs.'],
          ['Droit applicable', 'Les présentes mentions légales sont soumises au droit français.'],
        ].map(([title, text]) => (
          <View key={title} style={{ marginBottom: 20 }}>
            <Text style={{ fontSize: 15, fontWeight: '600', color: colors.textDark, marginBottom: 6 }}>{title}</Text>
            <Text style={{ fontSize: 13, color: colors.textMedium, lineHeight: 20 }}>{text}</Text>
          </View>
        ))}
        {fontNotices.map(n=><View key={n.title} style={{marginBottom:20}}><Text style={globalStyles.cardTitle}>{n.title}</Text><Text selectable style={{fontSize:13,color:colors.textMedium,lineHeight:20}}>{n.text}</Text></View>)}
      </ScrollView>
    </View>
  );
}
