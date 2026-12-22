import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from './supabase';
import { signedPhoto } from './photos';
import { colors } from '../constants/colors';

const AnimalContext = createContext(null);
export function useAnimals() { return useContext(AnimalContext); }
export function AnimalProvider({ userId, children }) {
  const [animals,setAnimals] = useState([]);
  const [selectedId,setSelectedId] = useState(null);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState('');
  const key = 'paw-selected-' + userId;
  const refresh = useCallback(async (preferredId) => {
    try {
      const { data,error } = await supabase.from('animals').select('*').eq('user_id',userId).order('id');
      if (error) throw error;
      const hydrated = await Promise.all(data.map(async a=>({...a,photo_display:await signedPhoto(a.photo_url).catch(()=>null)})));
      const saved = preferredId || await AsyncStorage.getItem(key);
      const next = hydrated.find(a=>String(a.id)===String(saved)) || hydrated[0] || null;
      setAnimals(hydrated); setSelectedId(next?.id || null); setError('');
      if (next) await AsyncStorage.setItem(key,String(next.id));
      return hydrated;
    } catch (e) { setError(e.message); throw e; }
    finally { setLoading(false); }
  },[userId,key]);
  useEffect(()=>{ refresh().catch(()=>{}); },[refresh]);
  const select = async id => { setSelectedId(id); await AsyncStorage.setItem(key,String(id)); };
  const animal = animals.find(a=>a.id===selectedId) || null;
  return <AnimalContext.Provider value={{userId,animals,animal,selectedId,loading,error,refresh,select}}>{children}</AnimalContext.Provider>;
}
export function AnimalSwitcher({ onAdd }) {
  const {animals,selectedId,select,error,refresh}=useAnimals();
  return <View style={{backgroundColor:colors.background,paddingHorizontal:12,paddingVertical:8}}>
    {error ? <TouchableOpacity onPress={()=>refresh().catch(()=>{})}><Text style={{color:colors.urgent}}>Impossible de charger les animaux. Réessayer</Text></TouchableOpacity> : null}
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
      {animals.map(a=><TouchableOpacity key={String(a.id)} onPress={()=>select(a.id).catch(()=>{})} style={{padding:10,borderRadius:18,marginRight:8,backgroundColor:a.id===selectedId?colors.primary:colors.card}}>
        <Text style={{color:a.id===selectedId?'white':colors.textDark,fontWeight:'600'}}>🐾 {a.name}</Text>
      </TouchableOpacity>)}
      <TouchableOpacity onPress={onAdd} style={{padding:10,borderRadius:18,backgroundColor:colors.card}}><Text style={{color:colors.primary}}>+ Animal</Text></TouchableOpacity>
    </ScrollView>
  </View>;
}
