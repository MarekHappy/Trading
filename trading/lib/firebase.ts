import { initializeApp, getApps } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyAlYJ_4B1H9QtmUhHOAbfo3uVKD-IjM2ao",
  authDomain: "trading-pruvodce.firebaseapp.com",
  projectId: "trading-pruvodce",
  storageBucket: "trading-pruvodce.firebasestorage.app",
  messagingSenderId: "836217576311",
  appId: "1:836217576311:web:32a029bad100ee76035f72",
};

const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db   = getFirestore(app);
