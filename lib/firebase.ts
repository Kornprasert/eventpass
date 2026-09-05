import { initializeApp, getApps, getApp } from "firebase/app";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyASJ5pZfo9Gl1Yn4FsUVMxv_0EjV_5BeP8",
  authDomain: "eventpass-storage-c8e6d.firebaseapp.com",
  projectId: "eventpass-storage-c8e6d",
  storageBucket: "eventpass-storage-c8e6d.firebasestorage.app",
  messagingSenderId: "997573897553",
  appId: "1:997573897553:web:19d9fc9c124a4044d47770",
};

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
export const storage = getStorage(app);