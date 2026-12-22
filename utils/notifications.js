import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { notificationPlan } from './reminderPlan.mjs';
import { supabase } from '../lib/supabase';

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
});
export const requestPermissions = async () => {
  if (Platform.OS === 'web') return false;
  if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync('health', { name: 'Rappels santé', importance: Notifications.AndroidImportance.HIGH });
  const existing = await Notifications.getPermissionsAsync();
  if (existing.status === 'granted') return true;
  return (await Notifications.requestPermissionsAsync()).status === 'granted';
};
export async function notificationPermission() {
  if (Platform.OS === 'web') return false;
  return (await Notifications.getPermissionsAsync()).status === 'granted';
}
let chain = Promise.resolve();
async function clearQueue(){if(Platform.OS!=='web')await Notifications.cancelAllScheduledNotificationsAsync();}
export function clearAllHealthNotifications(){
  const job=chain.catch(()=>{}).then(clearQueue);
  chain=job;
  return job;
}
async function reconcile(userId) {
  if (Platform.OS === 'web') return { available: false, scheduled: 0 };
  // Only authenticated owner; read successful server state before touching the local queue.
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || user?.id !== userId) throw authError || new Error('Session expirée.');
  const { data: animals, error } = await supabase.from('animals').select('id,name').eq('user_id', userId);
  if (error) throw error;
  const ids = animals.map(a=>a.id);
  let rows = [];
  if (ids.length) {
    const result = await supabase.from('health_reminders').select('*').in('animal_id',ids);
    if (result.error) throw result.error;
    rows = result.data;
  }
  // Old version did not tag day-before reminders, so discard that queue once after successful data read.
  const migratedKey = 'paw-notifications-v2';
  if (!(await AsyncStorage.getItem(migratedKey))) {
    await clearQueue();
    await AsyncStorage.setItem(migratedKey,'1');
  }
  const available = await notificationPermission();
  if (available && Platform.OS === 'android') await Notifications.setNotificationChannelAsync('health',{name:'Rappels santé',importance:Notifications.AndroidImportance.HIGH});
  const names = new Map(animals.map(a=>[a.id,a.name]));
  const plan = available ? notificationPlan(rows.map(r=>({...r,animal_name:names.get(r.animal_id)}))) : [];
  const wanted = new Map(plan.map(item=>[item.key,item]));
  const existing = await Notifications.getAllScheduledNotificationsAsync();
  const kept = new Set();
  for (const item of existing) {
    const data = item.content.data || {};
    const desired = wanted.get(data.scheduleKey);
    if (data.userId === userId && desired && data.label === desired.title && data.animal === desired.animal && !kept.has(data.scheduleKey)) kept.add(data.scheduleKey);
    else await Notifications.cancelScheduledNotificationAsync(item.identifier);
  }
  for (const item of plan) {
    if (kept.has(item.key)) continue;
    await Notifications.scheduleNotificationAsync({
      content: { title: item.kind === 'before' ? '🐾 Rappel demain' : '🐾 Rappel santé', body: [item.animal,item.title].filter(Boolean).join(' : '), sound:true,
        data: { userId, reminderId:item.reminderId, scheduleKey:item.key, label:item.title, animal:item.animal } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date:item.date, ...(Platform.OS==='android' ? { channelId:'health' } : {}) },
    });
  }
  return { available, scheduled:plan.length };
}
export function syncHealthNotifications(userId) {
  const job = chain.catch(()=>{}).then(()=>reconcile(userId));
  chain = job;
  return job;
}
