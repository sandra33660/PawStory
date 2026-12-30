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
        <Text style={{ fontSize: 12, color: colors.textLight, marginBottom: 24 }}>PawStory · projet de politique pour la version 2</Text>

        {[
          ['1. Responsable du traitement', 'Éditrice : Sandra Brun. Les coordonnées complètes doivent être validées avant diffusion. Contact : '+contact],
          ['2. Données collectées', 'Nous collectons : votre adresse email, les informations de vos animaux (nom, espèce, race, date de naissance, poids, vétérinaire), vos souvenirs (textes et photos), vos rappels et votre historique santé, vos documents vétérinaires, vos préférences de souvenirs et d’archivage, ainsi que vos lieux, favoris, vérifications personnelles, notes et repères de carte que vous ajoutez volontairement. Ajoutez uniquement les informations utiles à votre animal, jamais des données de santé humaines ; évitez les données inutiles concernant des tiers.'],
          ['3. Utilisation des données', 'L’adresse email permet la connexion, la récupération du compte et les échanges nécessaires au service. Les données de carnet permettent de fournir, afficher et synchroniser les fonctions demandées. Vous choisissez les photos et documents à importer dans le sélecteur système. Les alertes locales et la localisation nécessitent des permissions facultatives, sans accès global à votre galerie. Aucun partage automatique des souvenirs ; les exports sont transmis uniquement sur votre action. Les bases légales et destinataires précis seront confirmés dans la politique définitive avant diffusion.'],
          ['4. Stockage', 'La version 2 prévoit des données hébergées par Supabase et des espaces photos/documents protégés avec des liens temporaires. Ces protections doivent être vérifiées sur le projet réel avant diffusion. Les exports sont générés/téléchargés sur votre appareil et peuvent être conservés par leurs destinataires si vous les partagez. Votre téléphone peut fournir une position précise ; elle n’est demandée qu’au clic, sans suivi arrière-plan, puis ses coordonnées sont arrondies à trois décimales. Un centre de découverte n’est conservé que sur l’écran ; un repère de journal ou de lieu est enregistré seulement si vous validez la fiche. Vous pouvez saisir un lieu ou des coordonnées manuellement ou ne rien préciser. Ouvrir volontairement une carte externe lui transmet la recherche ou le repère selon ses propres règles.'],
          ['5. Vos droits (RGPD)', 'Conformément au RGPD, vous disposez des droits suivants :\n• Droit d\'accès à vos données\n• Droit de rectification\n• Droit à l\'effacement (supprimable depuis votre profil)\n• Droit à la portabilité, selon ses conditions\n• Droit à la limitation et droit d’opposition lorsque applicables\n• Droit de retirer un éventuel consentement\n• Droit d’introduire une réclamation auprès de la CNIL (www.cnil.fr)\n\nPour exercer ces droits : '+contact],
          ['6. Suppression du compte', 'La suppression de votre compte peut être demandée depuis Profil. L’application ne confirme la suppression que sur réponse réussie du serveur, sinon elle invite à réessayer ou demander de l’aide. Les copies déjà exportées ou partagées hors PawStory ne sont pas sous le contrôle de l’application. La politique de conservation, notamment des sauvegardes et éventuelles obligations légales, doit être validée avant diffusion.'],
          ['7. Cookies', 'Aucun outil publicitaire ou de mesure d’audience n’est intégré à ce projet de version. Les services externes que vous ouvrez peuvent appliquer leurs propres règles.'],
          ['8. Contact', 'Pour toute question : '+contact],
        ].map(([title, text]) => (
          <View key={title} style={{ marginBottom: 20 }}>
            <Text style={{ fontSize: 15, fontWeight: '600', color: colors.textDark, marginBottom: 6 }}>{title}</Text>
            <Text style={{ fontSize: 13, color: colors.textMedium, lineHeight: 20 }}>{text}</Text>
          </View>
        ))}
        <TouchableOpacity accessibilityRole="link" onPress={()=>open('https://www.cnil.fr/')} style={{padding:12}}><Text style={{color:colors.primary}}>CNIL · informations et réclamation</Text></TouchableOpacity>
        {!!publicPolicy&&<TouchableOpacity accessibilityRole="button" onPress={()=>open(publicPolicy)} style={{padding:12}}><Text style={{color:colors.primary,fontWeight:'600'}}>Consulter la politique en ligne</Text></TouchableOpacity>}
        {!!deletionUrl&&<TouchableOpacity accessibilityRole="button" onPress={()=>open(deletionUrl)} style={{padding:12}}><Text style={{color:colors.primary,fontWeight:'600'}}>Demander la suppression sans ouvrir de compte</Text></TouchableOpacity>}
      </ScrollView>
    </View>
  );
}
