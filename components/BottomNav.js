import React from 'react';
import { View, TouchableOpacity } from 'react-native';
import { Text } from './Typography';
import globalStyles from '../styles/global';
import { colors } from '../constants/colors';
import {useAppKeyboardVisible} from './AppFrame';
import LineIcon from './LineIcon';
const tabs = [
  { key:'home', icon:'home', label:'Accueil' },
  { key:'animal', icon:'paw', label:'Animaux' },
  { key:'journal', icon:'book-open', label:'Journal' },
  { key:'health', icon:'heart', label:'Santé' },
  { key:'places', icon:'compass', label:'Lieux' },
];
export default function BottomNav({activeTab,onTabChange}) {
  const keyboardVisible=useAppKeyboardVisible();
  if(keyboardVisible)return null;
  return <View style={{backgroundColor:colors.card,flexDirection:'row',justifyContent:'space-around',paddingTop:4,paddingBottom:6,borderTopWidth:1,borderTopColor:colors.border}}>
    {tabs.map(t=>{
      const selected=activeTab===t.key;
      return <TouchableOpacity key={t.key} style={[globalStyles.navItem,{flex:1,paddingHorizontal:2}]} accessibilityRole="tab" accessibilityLabel={t.label} accessibilityState={{selected}} onPress={()=>onTabChange(t.key)}>
        <View style={{backgroundColor:selected?colors.primaryLight:'transparent',paddingHorizontal:12,paddingVertical:5,borderRadius:14}}>
          <LineIcon name={t.icon} size={21} color={selected?colors.primary:colors.textLight}/>
        </View>
        <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={[globalStyles.navLabel,{color:selected?colors.primary:colors.textLight,fontWeight:selected?'700':'400'}]}>{t.label}</Text>
      </TouchableOpacity>;
    })}
  </View>;
}
