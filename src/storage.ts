import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type {Session,Event} from './model';
import {BASE,setBackendOrigin} from './service';
const namespace='lagidauth.connected.v1';
// Split session fields to keep each SecureStore value small; token stored last as commit marker.
export async function saveSession(s:Session){await SecureStore.deleteItemAsync(namespace+'.token');try{await SecureStore.setItemAsync(namespace+'.origin',BASE);await SecureStore.setItemAsync(namespace+'.profile',JSON.stringify(s.profile));await SecureStore.setItemAsync(namespace+'.device',s.device_id);await SecureStore.setItemAsync(namespace+'.online',s.online_key);await SecureStore.setItemAsync(namespace+'.offline',s.offline_key);await SecureStore.setItemAsync(namespace+'.token',s.token)}catch(e){await clearSession();throw e}}
export async function hasSession(){return !!(await SecureStore.getItemAsync(namespace+'.token'))}
export async function readSession():Promise<Session|null>{const [token,p,device_id,online_key,offline_key,origin]=await Promise.all(['token','profile','device','online','offline','origin'].map(k=>SecureStore.getItemAsync(namespace+'.'+k)));if(!token||!p||!device_id||!online_key||!offline_key)return null;if(origin!==BASE)throw new Error('Backend address changed. Clear local session and sign in again.');return {token,profile:JSON.parse(p),device_id,online_key,offline_key}}
export async function clearSession(){for(const k of ['token','profile','device','online','offline','origin'])await SecureStore.deleteItemAsync(namespace+'.'+k);await AsyncStorage.removeItem(namespace+'.activity')}
export async function readEvents():Promise<Event[]>{const raw=await AsyncStorage.getItem(namespace+'.activity');return raw?JSON.parse(raw):[]}
export async function writeEvents(events:Event[]){await AsyncStorage.setItem(namespace+'.activity',JSON.stringify(events.slice(0,100)))}

export async function loadBackendOrigin(){const v=await SecureStore.getItemAsync(namespace+'.backend');if(v)setBackendOrigin(v);return BASE;}
export async function saveBackendOrigin(value:string){if(await hasSession())throw new Error('Clear the local session before changing server.');const v=setBackendOrigin(value);await SecureStore.setItemAsync(namespace+'.backend',v);return v;}
