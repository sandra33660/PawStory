import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
const url=process.env.EXPO_PUBLIC_SUPABASE_URL;
const key=process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
export const supabaseConfigError=(!url||!key)?'Configuration Supabase manquante. Configurez les variables EXPO_PUBLIC avant le lancement.':null;
// Placeholder only initializes the client if unconfigured; App never invokes it then.
export const supabase=createClient(url||'https://configuration.invalid',key||'configuration-required',{auth:{storage:AsyncStorage,persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});
