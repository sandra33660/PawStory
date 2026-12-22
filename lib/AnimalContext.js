import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import LineIcon, { Emblem, iconFor, symbolLabels } from '../components/LineIcon';
import { View, ScrollView, TouchableOpacity, AppState } from 'react-native';
import { Text } from '../components/Typography';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from './supabase';
import { signedPhoto } from './photos';
import { colors } from '../constants/colors';

const AnimalContext = createContext(null);
export function useAnimals() { return useContext(AnimalContext); }
export function AnimalProvider({ userId, children }) {
  const [animals,setAnimals] = useState([]);
  const [selectedId,setSelectedId] = useState(null);
  const currentSelection=useRef(null);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState('');
  const key = 'paw-selected-' + userId;
  const refresh = useCallback(async (preferredId) => {
    try {
      const { data,error } = await supabase.from('animals').select('*').eq('user_id',userId).order('id');
      if (error) throw error;
      const hydrated = await Promise.all(data.map(async a=>({...a,photo_display:await signedPhoto(a.photo_url).catch(()=>null)})));
      const saved = preferredId ?? currentSelection.current ?? await AsyncStorage.getItem(key);
      const next = hydrated.find(a=>String(a.id)===String(saved)&&(!a.archived_at||preferredId!=null||currentSelection.current!=null)) || hydrated.find(a=>!a.archived_at) || null;
      currentSelection.current=next?.id??null;
      setAnimals(hydrated); setSelectedId(next?.id ?? null); setError('');
      if(next&&!next.archived_at) await AsyncStorage.setItem(key,String(next.id));
      return hydrated;
    } catch (e) { setError(e.message); throw e; }
    finally { setLoading(false); }
  },[userId,key]);
  useEffect(()=>{ refresh().catch(()=>{}); const sub=AppState.addEventListener('change',state=>{if(state==='active')refresh().catch(()=>{});});return ()=>sub.remove(); },[refresh]);
  const select = async id => { currentSelection.current=id;setSelectedId(id); if(!animals.find(a=>a.id===id)?.archived_at)await AsyncStorage.setItem(key,String(id)); };
  const animal = animals.find(a=>a.id===selectedId) || null;
  return <AnimalContext.Provider value={{userId,animals,animal,selectedId,loading,error,refresh,select}}>{children}</AnimalContext.Provider>;
}
export function AnimalSwitcher({ onAdd }) {
  const {animals,selectedId,select,error,refresh}=useAnimals();
  const [showArchived,setShowArchived]=useState(false);
  const archived=animals.filter(a=>a.archived_at);
  const visible=animals.filter(a=>!a.archived_at||showArchived||a.id===selectedId);
  return <View style={{backgroundColor:colors.background,paddingHorizontal:12,paddingVertical:8}}>
    {error ? <TouchableOpacity onPress={()=>refresh().catch(()=>{})}><Text style={{color:colors.urgent}}>Impossible de charger les animaux. Réessayer</Text></TouchableOpacity> : null}
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
      {visible.map(a=><TouchableOpacity key={String(a.id)} onPress={()=>select(a.id).catch(()=>{})} accessibilityRole="button" accessibilityState={{selected:a.id===selectedId}} style={{padding:10,minHeight:44,borderRadius:8,borderWidth:1,borderColor:a.id===selectedId?colors.primary:colors.border,marginRight:8,backgroundColor:a.id===selectedId?colors.primary:colors.card}}>
        <Text style={{color:a.id===selectedId?'white':colors.textDark,fontWeight:'600'}}>{a.archived_at?'Archives · ':''}{a.name}</Text>
      </TouchableOpacity>)}
      {archived.length?<TouchableOpacity onPress={()=>setShowArchived(v=>!v)} accessibilityRole="button" accessibilityState={{expanded:showArchived}} style={{padding:10,borderRadius:8,marginRight:8,backgroundColor:colors.card}}><Text style={{color:colors.primary}}>{showArchived?'Masquer les archives':'Voir les archives ('+archived.length+')'}</Text></TouchableOpacity>:null}
      <TouchableOpacity onPress={onAdd} style={{padding:10,minHeight:44,borderRadius:8,borderWidth:1,borderColor:colors.border,backgroundColor:colors.card}}><Text style={{color:colors.primary}}>+ Animal</Text></TouchableOpacity>
    </ScrollView>
  </View>;
}
