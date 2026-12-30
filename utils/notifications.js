import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { notificationPlan, reconcilePlan,notificationContent } from './reminderPlan.mjs';
import { canScheduleCare } from './lifeModel.mjs';
import { supabase } from '../lib/supabase';

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
});
export const requestPermissions = async () => {
  if (Platform.OS === 'web') return false;
  if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync('health', { name: 'Rappels santé', importance: Notifications.AndroidImportance.HIGH, lockscreenVisibility: Notifications.AndroidNotificationVisibility.PRIVATE });
  const existing = await Notifications.getPermissionsAsync();
  if (existing.status === 'granted') return true;
  return (await Notifications.requestPermissionsAsync()).status === 'granted';
};
export async function notificationPermission() {
  if (Platform.OS === 'web') return false;
  return (await Notifications.getPermissionsAsync()).status === 'granted';
}
let chain = Promise.resolve(),generation=0;
async function clearQueue(){if(Platform.OS!=='web')await Notifications.cancelAllScheduledNotificationsAsync();}
export function clearAllHealthNotifications(){
  // Invalidate all queued/running reads before clearing. Clear immediately too,
  // even when an account reconciliation is waiting on a slow server.
  generation++;
  const immediate=clearQueue().then(()=>Platform.OS!=='web'?Notifications.dismissAllNotificationsAsync():undefined).catch(()=>{});
  const job=chain.catch(()=>{}).then(async()=>{await immediate;await clearQueue();if(Platform.OS!=='web')await Notifications.dismissAllNotificationsAsync();});
  chain=job;
  return job;
}
async function reconcile(userId,reschedule=false,epoch=generation) {
  const valid=()=>epoch===generation;
  if(!valid())return {available:false,scheduled:0};
  if (Platform.OS === 'web') return { available: false, scheduled: 0 };
  // Only authenticated owner; read successful server state before touching the local queue.
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || user?.id !== userId) throw authError || new Error('Session expirée.');
  if(!valid())return {available:false,scheduled:0};
  const { data: animals, error } = await supabase.from('animals').select('id,name,archived_at,care_paused').eq('user_id', userId);
  if (error) throw error;
  const activeAnimals=animals.filter(canScheduleCare);
  const ids = activeAnimals.map(a=>a.id);
  let rows = [];
  if (ids.length) {
    const result = await supabase.from('health_reminders').select('*').in('animal_id',ids);
    if (result.error) throw result.error;
    rows = result.data;
  }
  if(!valid())return {available:false,scheduled:0};
  // Old version did not tag day-before reminders, so discard that queue once after successful data read.
  const migratedKey = 'paw-notifications-v2';
  if (!(await AsyncStorage.getItem(migratedKey))) {
    await clearQueue();
    await AsyncStorage.setItem(migratedKey,'1');
  }
  const available = await notificationPermission();
  if (available && Platform.OS === 'android') await Notifications.setNotificationChannelAsync('health',{name:'Rappels santé',importance:Notifications.AndroidImportance.HIGH,lockscreenVisibility:Notifications.AndroidNotificationVisibility.PRIVATE});
  const names = new Map(animals.map(a=>[a.id,a.name]));
  const plan = available ? notificationPlan(rows.map(r=>({...r,animal_name:names.get(r.animal_id)}))) : [];
  const existing = await Notifications.getAllScheduledNotificationsAsync();
  if(!valid())return {available:false,scheduled:0};
  const diff = reschedule ? {cancel:existing.map(item=>item.identifier),schedule:plan} : reconcilePlan(plan,existing,userId);
  for(const id of diff.cancel){if(!valid())return {available:false,scheduled:0};await Notifications.cancelScheduledNotificationAsync(id);}
  for (const item of diff.schedule) {
    if(!valid())return {available:false,scheduled:0};
    await Notifications.scheduleNotificationAsync({
      content: notificationContent(item,userId),
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date:item.date, ...(Platform.OS==='android' ? { channelId:'health' } : {}) },
    });
  }
  return { available, scheduled:plan.length };
}
export function syncHealthNotifications(userId,{reschedule=false}={}) {
  const epoch=generation;
  const job = chain.catch(()=>{}).then(()=>reconcile(userId,reschedule,epoch));
  chain = job;
  return job;
}

export function cancelReminderNotifications(reminderId){
  const job=chain.catch(()=>{}).then(async()=>{
    if(Platform.OS==='web')return;
    const existing=await Notifications.getAllScheduledNotificationsAsync();
    for(const n of existing)if(n.content.data?.reminderId===String(reminderId))await Notifications.cancelScheduledNotificationAsync(n.identifier);
    for(const n of await Notifications.getPresentedNotificationsAsync())if(n.request.content.data?.reminderId===String(reminderId))await Notifications.dismissNotificationAsync(n.request.identifier);
  });
  chain=job;
  return job;
}

export function pauseAnimalNotifications(animalId,reminderIds=[]){
  const job=chain.catch(()=>{}).then(async()=>{
    if(Platform.OS==='web')return;
    const known=new Set(reminderIds.map(String));
    const existing=await Notifications.getAllScheduledNotificationsAsync();
    const belongs=data=>data.animalId===String(animalId)||known.has(String(data.reminderId))||(!data.animalId&&!data.reminderId);
    for(const n of existing){
      const data=n.content.data||{};
      // v1 scheduled untagged notifications; migration will rebuild active pets' queue.
      if(belongs(data))
        await Notifications.cancelScheduledNotificationAsync(n.identifier);
    }
    for(const n of await Notifications.getPresentedNotificationsAsync())if(belongs(n.request.content.data||{}))await Notifications.dismissNotificationAsync(n.request.identifier);
  });
  chain=job;
  return job;
}
