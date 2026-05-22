import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyA2UaPzlZymDjleuIyAkGgWwl28Bv-GQa8",
  authDomain: "coursework-8410e.firebaseapp.com",
  projectId: "coursework-8410e",
  storageBucket: "coursework-8410e.firebasestorage.app",
  messagingSenderId: "857626879370",
  appId: "1:857626879370:web:3fa54b3be7a4124d72d473"
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);