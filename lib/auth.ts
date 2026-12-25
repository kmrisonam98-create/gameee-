import { initializeApp, getApps } from "firebase/app";
import {
  getAuth,
  connectAuthEmulator,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
} from "firebase/auth";
import { config } from "./config";
const app = getApps()[0] ?? initializeApp(config);
const auth = getAuth(app);
if (process.env.NEXT_PUBLIC_AUTH_EMULATOR && !auth.emulatorConfig)
  connectAuthEmulator(auth, process.env.NEXT_PUBLIC_AUTH_EMULATOR, {
    disableWarnings: true,
  });
export const login = () => signInWithPopup(auth, new GoogleAuthProvider());
export const logout = () => signOut(auth);
export const observe = (cb: Parameters<typeof onAuthStateChanged>[1]) =>
  onAuthStateChanged(auth, cb);
