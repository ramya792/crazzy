import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: "AIzaSyBuQFYV7JkS8gf5G5iUd5LSapKE3O4d5FQ",
  authDomain: "ramya-35618.firebaseapp.com",
  projectId: "ramya-35618",
  storageBucket: "ramya-35618.firebasestorage.app",
  messagingSenderId: "528117218825",
  appId: "1:528117218825:web:3964a5d8ee60747cccc2d8",
  measurementId: "G-LSBRKYQDW8"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
export default app;
