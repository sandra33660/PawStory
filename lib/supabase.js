import 'react-native-url-polyfill/auto';
import {Platform} from 'react-native';
import {authStorage} from './nativeAuthStorage';
import { createClient } from '@supabase/supabase-js';
import supabaseConfig from './supabaseConfig.cjs';
const url=process.env.EXPO_PUBLIC_SUPABASE_URL;
const key=process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
const state=supabaseConfig.checkSupabaseConfig(url,key,{production:process.env.EXPO_PUBLIC_PAWSTORY_PLAY_BUILD==='1'});
export const supabaseConfigError=state==='missing'?'Configuration Supabase manquante. Configurez les variables EXPO_PUBLIC avant le lancement.':state==='invalid'?'Configuration Supabase non autorisée. Vérifiez le projet et sa clé publique.':null;
// Placeholder only initializes the client if unconfigured; App never invokes it then.
export const supabase=createClient(state?'https://configuration.invalid':url,state?'configuration-required':key,{auth:{storage:authStorage,persistSession:Platform.OS!=='web',autoRefreshToken:true,detectSessionInUrl:false,flowType:'pkce'}});
