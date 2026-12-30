import React from 'react';
import { View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { colors } from '../constants/colors';
import styles from '../styles/global';

// Legacy entry emoji values remain intact in storage & exports.
// Display them as restrained, monochrome pictograms in the carnet.
const symbols = {'🐾':'paw','🌲':'feather','🎂':'gift','☀️':'sun','🌊':'droplet','❤️':'heart','🏠':'home','✈️':'navigation','🎉':'star','💊':'activity','📖':'book-open','✨':'star','💉':'activity','🐛':'shield','🦟':'shield','🏥':'plus-square','📋':'clipboard','🧭':'compass','📍':'map-pin'};
export const iconFor = value => symbols[value] || 'bookmark';
export const symbolLabels = {'🐾':'Compagnon','🌲':'Nature','🎂':'Anniversaire','☀️':'Soleil','🌊':'Eau','❤️':'Affection','🏠':'Maison','✈️':'Voyage','🎉':'Fête','💊':'Soin'};
export default function LineIcon({name='bookmark',size=20,color=colors.primary,style}) {
  const Icon=name==='paw'?MaterialCommunityIcons:Feather;
  return <Icon name={name==='paw'?'paw-outline':name} size={size} color={color} style={style} accessible={false} importantForAccessibility="no"/>;
}
export function Emblem({name='paw'}) {
  return <View style={styles.emblem}><LineIcon name={name} size={36}/></View>;
}
