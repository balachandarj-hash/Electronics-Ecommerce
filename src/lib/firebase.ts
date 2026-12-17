import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app'
import { getAuth, GoogleAuthProvider, type Auth } from 'firebase/auth'
import { getFirestore, type Firestore } from 'firebase/firestore'
import type { FirebaseWebConfig } from '../types/store'

const RUNTIME_CONFIG_KEY = 'voltedge_firebase_runtime_config_v1'

export function getEnvFirebaseConfig(): FirebaseWebConfig | null {
  const apiKey = import.meta.env.VITE_FIREBASE_API_KEY?.trim()
  const authDomain = import.meta.env.VITE_FIREBASE_AUTH_DOMAIN?.trim()
  const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID?.trim()
  const storageBucket = import.meta.env.VITE_FIREBASE_STORAGE_BUCKET?.trim()
  const messagingSenderId = import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID?.trim()
  const appId = import.meta.env.VITE_FIREBASE_APP_ID?.trim()

  if (!apiKey || !authDomain || !projectId || !appId) {
    return null
  }
  return {
    apiKey,
    authDomain,
    projectId,
    storageBucket: storageBucket || `${projectId}.firebasestorage.app`,
    messagingSenderId: messagingSenderId || '',
    appId,
  }
}

export function getRuntimeFirebaseConfig(): FirebaseWebConfig | null {
  try {
    const raw = localStorage.getItem(RUNTIME_CONFIG_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<FirebaseWebConfig>
    if (!parsed.apiKey || !parsed.authDomain || !parsed.projectId || !parsed.appId) {
      return null
    }
    return {
      apiKey: parsed.apiKey.trim(),
      authDomain: parsed.authDomain.trim(),
      projectId: parsed.projectId.trim(),
      storageBucket: parsed.storageBucket?.trim() || `${parsed.projectId.trim()}.firebasestorage.app`,
      messagingSenderId: parsed.messagingSenderId?.trim() || '',
      appId: parsed.appId.trim(),
    }
  } catch {
    return null
  }
}

export function saveRuntimeFirebaseConfig(config: FirebaseWebConfig): void {
  localStorage.setItem(RUNTIME_CONFIG_KEY, JSON.stringify(config))
}

export function clearRuntimeFirebaseConfig(): void {
  localStorage.removeItem(RUNTIME_CONFIG_KEY)
}

export function getActiveFirebaseConfig(): {
  config: FirebaseWebConfig | null
  source: 'env' | 'runtime' | 'none'
} {
  const envCfg = getEnvFirebaseConfig()
  if (envCfg) return { config: envCfg, source: 'env' }
  const runtimeCfg = getRuntimeFirebaseConfig()
  if (runtimeCfg) return { config: runtimeCfg, source: 'runtime' }
  return { config: null, source: 'none' }
}

let cachedApp: FirebaseApp | null = null
let cachedAuth: Auth | null = null
let cachedDb: Firestore | null = null

export interface FirebaseBundle {
  app: FirebaseApp
  auth: Auth
  db: Firestore
  googleProvider: GoogleAuthProvider
  projectId: string
  source: 'env' | 'runtime'
}

export function getFirebaseBundle(): FirebaseBundle | null {
  const { config, source } = getActiveFirebaseConfig()
  if (!config || source === 'none') return null

  try {
    if (!cachedApp) {
      cachedApp = getApps().length > 0 ? getApp() : initializeApp(config)
      cachedAuth = getAuth(cachedApp)
      cachedDb = getFirestore(cachedApp)
    }
    const googleProvider = new GoogleAuthProvider()
    googleProvider.setCustomParameters({ prompt: 'select_account' })
    return {
      app: cachedApp,
      auth: cachedAuth!,
      db: cachedDb!,
      googleProvider,
      projectId: config.projectId,
      source,
    }
  } catch (err) {
    console.error('[VoltEdge] Firebase initialization failed:', err)
    return null
  }
}

export function isFirebaseLive(): boolean {
  return getFirebaseBundle() !== null
}
