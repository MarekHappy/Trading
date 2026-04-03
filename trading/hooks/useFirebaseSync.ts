"use client";
import { useState, useEffect, useRef, useCallback } from "react";
import {
  User, GoogleAuthProvider, signInWithPopup,
  onAuthStateChanged, signOut as fbSignOut,
} from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { auth, db } from "../lib/firebase";
import type { AppState } from "../lib/typy";

// Odstraní undefined hodnoty (Firestore je nepodporuje)
function clean(obj: unknown): unknown {
  if (Array.isArray(obj)) return obj.map(clean);
  if (obj !== null && typeof obj === "object") {
    return Object.fromEntries(
      Object.entries(obj as Record<string, unknown>)
        .filter(([, v]) => v !== undefined)
        .map(([k, v]) => [k, clean(v)])
    );
  }
  return obj;
}

export function useFirebaseSync() {
  const [user,      setUser]      = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, u => {
      setUser(u);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const signIn = useCallback(async () => {
    const provider = new GoogleAuthProvider();
    await signInWithPopup(auth, provider);
  }, []);

  const signOut = useCallback(async () => {
    await fbSignOut(auth);
  }, []);

  // Debounced cloud save — 2s po poslední změně
  const cloudSave = useCallback((state: AppState) => {
    if (!auth.currentUser) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      try {
        await setDoc(doc(db, "masaze", auth.currentUser!.uid), clean(state));
      } catch (e) {
        console.error("[Firebase] save error", e);
      }
    }, 2000);
  }, []);

  // Okamžité uložení bez debounce
  const cloudSaveNow = useCallback(async (state: AppState): Promise<void> => {
    if (!auth.currentUser) return;
    try {
      await setDoc(doc(db, "masaze", auth.currentUser.uid), clean(state));
    } catch (e) {
      console.error("[Firebase] save error", e);
    }
  }, []);

  // Jednorázové načtení dat z Firestore (voláme po přihlášení)
  const cloudLoad = useCallback(async (): Promise<AppState | null> => {
    if (!auth.currentUser) return null;
    try {
      const snap = await getDoc(doc(db, "masaze", auth.currentUser.uid));
      if (snap.exists()) return snap.data() as AppState;
    } catch (e) {
      console.error("[Firebase] load error", e);
    }
    return null;
  }, []);

  return { user, authReady, signIn, signOut, cloudSave, cloudSaveNow, cloudLoad };
}
