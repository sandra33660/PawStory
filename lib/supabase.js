import 'react-native-url-polyfill/auto';
import {Platform} from 'react-native';
import {authStorage} from './nativeAuthStorage';
import { createClient } from '@supabase/supabase-js';
const url=process.env.EXPO_PUBLIC_SUPABASE_URL;
const key=process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
export const supabaseConfigError=(!url||!key)?'Configuration Supabase manquante. Configurez les variables EXPO_PUBLIC avant le lancement.':null;
// Placeholder only initializes the client if unconfigured; App never invokes it then.
export const supabase=createClient(url||'https://configuration.invalid',key||'configuration-required',{auth:{storage:authStorage,persistSession:Platform.OS!=='web',autoRefreshToken:true,detectSessionInUrl:false,flowType:'pkce'}});
