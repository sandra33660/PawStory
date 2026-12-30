import {Platform} from 'react-native';
import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {createSecureSessionStorage} from './secureSessionStorage.mjs';

const native=Platform.OS!=='web';
const options={keychainAccessible:SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY};
const secure={getItem:k=>SecureStore.getItemAsync(k,options),setItem:(k,v)=>SecureStore.setItemAsync(k,v,options),removeItem:k=>SecureStore.deleteItemAsync(k,options)};
export const authStorage=native?createSecureSessionStorage(secure,AsyncStorage):undefined;
// PKCE must use secure random bytes and SHA-256; Expo native APIs implement
// missing WebCrypto operations on React Native. Never silently accept plain.
export function ensurePkceCrypto(){
 if(native){
  if(!globalThis.crypto)globalThis.crypto={};
  if(typeof globalThis.crypto.getRandomValues!=='function')globalThis.crypto.getRandomValues=array=>Crypto.getRandomValues(array);
  if(!globalThis.crypto.subtle)globalThis.crypto.subtle={};
  if(typeof globalThis.crypto.subtle.digest!=='function')globalThis.crypto.subtle.digest=async(algorithm,data)=>{
   const name=typeof algorithm==='string'?algorithm:algorithm.name;
   if(name!=='SHA-256')throw Error('Algorithme non pris en charge.');
   return Crypto.digest(Crypto.CryptoDigestAlgorithm.SHA256,data);
  };
 }
 if(typeof globalThis.crypto?.getRandomValues!=='function'||typeof globalThis.crypto?.subtle?.digest!=='function'||typeof globalThis.TextEncoder!=='function'||typeof globalThis.btoa!=='function')
  throw Error('Appareil incompatible avec la connexion sécurisée. Réessayez après mise à jour.');
}
