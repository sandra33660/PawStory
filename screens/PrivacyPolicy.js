import React from 'react';
import { View, ScrollView, TouchableOpacity, Linking, Alert } from 'react-native';
import { Text } from '../components/Typography';
import globalStyles from '../styles/global';
import { colors } from '../constants/colors';

export default function PrivacyPolicy({ onBack }) {
  const contact=process.env.EXPO_PUBLIC_SUPPORT_EMAIL||'Coordonnées à renseigner avant publication.';
  const publicPolicy=process.env.EXPO_PUBLIC_PRIVACY_POLICY_URL;
  const deletionUrl=process.env.EXPO_PUBLIC_ACCOUNT_DELETION_URL;
  const open=async url=>{try{await Linking.openURL(url);}catch{Alert.alert('Lien indisponible','Réessayez depuis votre navigateur.');}};
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={[globalStyles.header, { backgroundColor: colors.primary }]}>
        <TouchableOpacity onPress={onBack}
          style={{ alignSelf: 'flex-start', backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 12, padding: 8, paddingHorizontal: 14, marginBottom: 12 }}>
          <Text style={{ color: 'white', fontSize: 14 }}>← Retour</Text>
        </TouchableOpacity>
        <Text accessibilityRole="header" style={globalStyles.headerTitle}>Politique de confidentialité</Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: 24 }}>
        <Text style={{ fontSize: 12, color: colors.textLight, marginBottom: 24 }}>PawStory · décembre 2026</Text>

        {[
          ['1. Responsable du traitement', 'Les coordonnées officielles doivent être validées avant diffusion. Contact : '+contact],
          ['2. Données collectées', 'Nous collectons : votre adresse email, les informations de vos animaux (nom, espèce, race, date de naissance, poids, vétérinaire), vos souvenirs (textes et photos), vos rappels et votre historique santé, vos documents vétérinaires, vos préférences de souvenirs et d’archivage, ainsi que vos lieux, favoris, vérifications personnelles, notes et repères de carte que vous ajoutez volontairement.'],
          ['3. Utilisation des données', 'Vos données sont utilisées uniquement pour faire fonctionner l\'application PawStory. L’hébergeur et les services nécessaires au fonctionnement traitent les données selon la configuration retenue. Aucune publication automatique; les exports ne sont transmis qu’à votre initiative.'],
          ['4. Stockage', 'Les données sont conservées dans le projet Supabase configuré pour l’application; sa région doit être vérifiée avant diffusion. Photos et documents vétérinaires sont stockés dans des espaces privés, et accessibles par liens temporaires. Les exports choisis sont générés/téléchargés sur votre appareil; leur destinataire reçoit une copie si vous décidez de la partager. La position approximative n’est demandée que par un bouton explicite au premier plan; aucun suivi en arrière-plan. Une recherche volontaire dans un service cartographique externe transmet à ce service la requête ou le repère choisi, selon ses propres règles.'],
          ['5. Vos droits (RGPD)', 'Conformément au RGPD, vous disposez des droits suivants :\n• Droit d\'accès à vos données\n• Droit de rectification\n• Droit à l\'effacement (supprimable depuis votre profil)\n• Droit à la portabilité\n\nPour exercer ces droits : '+contact],
          ['6. Suppression du compte', 'Vous pouvez supprimer votre compte et toutes vos données à tout moment depuis l\'écran Profil. La suppression est irréversible; l’application doit confirmer qu’elle a réussi, sinon elle vous invite à réessayer.'],
          ['7. Cookies', 'L\'application n\'utilise pas de cookies de tracking.'],
          ['8. Contact', 'Pour toute question : '+contact],
        ].map(([title, text]) => (
          <View key={title} style={{ marginBottom: 20 }}>
            <Text style={{ fontSize: 15, fontWeight: '600', color: colors.textDark, marginBottom: 6 }}>{title}</Text>
            <Text style={{ fontSize: 13, color: colors.textMedium, lineHeight: 20 }}>{text}</Text>
          </View>
        ))}
        {!!publicPolicy&&<TouchableOpacity accessibilityRole="button" onPress={()=>open(publicPolicy)} style={{padding:12}}><Text style={{color:colors.primary,fontWeight:'600'}}>Consulter la politique en ligne</Text></TouchableOpacity>}
        {!!deletionUrl&&<TouchableOpacity accessibilityRole="button" onPress={()=>open(deletionUrl)} style={{padding:12}}><Text style={{color:colors.primary,fontWeight:'600'}}>Demander la suppression sans ouvrir de compte</Text></TouchableOpacity>}
      </ScrollView>
    </View>
  );
}
