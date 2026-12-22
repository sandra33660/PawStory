import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import globalStyles from '../styles/global';
import { colors } from '../constants/colors';
 
const tabs = [
  { key: 'home', icon: '🏠', label: 'Accueil' },
  { key: 'animal', icon: '🐾', label: 'Animaux' },
  { key: 'journal', icon: '📖', label: 'Journal' },
  { key: 'health', icon: '💊', label: 'Santé' },
  { key: 'places', icon: '🧭', label: 'Lieux' },
];
 
export default function BottomNav({ activeTab, onTabChange }) {
  return (
    <View style={{ backgroundColor: colors.card, flexDirection: 'row', justifyContent: 'space-around', paddingVertical: 10, paddingBottom: 24, borderTopWidth: 1, borderTopColor: colors.border }}>
      {tabs.map(t => (
        <TouchableOpacity key={t.key} style={[globalStyles.navItem,{minWidth:52,flex:1,paddingHorizontal:2}]} accessibilityRole="tab" accessibilityLabel={t.label} accessibilityState={{selected:activeTab===t.key}} onPress={() => onTabChange(t.key)}>
          <Text style={{ fontSize: 22 }}>{t.icon}</Text>
          <Text style={[globalStyles.navLabel, { color: activeTab === t.key ? colors.primary : '#B0A090', fontWeight: activeTab === t.key ? '600' : '400' }]}>
            {t.label}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}
 