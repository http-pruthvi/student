import { initializeApp } from "firebase/app";
import { getAnalytics, isSupported } from "firebase/analytics";
import { getStorage } from "firebase/storage";
import { getFirestore } from "firebase/firestore";

// Your web app's Firebase configuration
const firebaseConfig = {
    apiKey: "AIzaSyB5Xx88GQhFP7-C9OhbU76iI7h7Rw-0reE",
    authDomain: "student-9cad6.firebaseapp.com",
    projectId: "student-9cad6",
    storageBucket: "student-9cad6.firebasestorage.app",
    messagingSenderId: "283315986530",
    appId: "1:283315986530:web:76412d2ed2a64db458f13b",
    measurementId: "G-2Q0L9BMSM8"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const storage = getStorage(app);
const db = getFirestore(app);

// Initialize Analytics conditionally (only on client side and if supported)
let analytics;
if (typeof window !== 'undefined') {
    isSupported().then(supported => {
        if (supported) {
            analytics = getAnalytics(app);
        }
    });
}

export { app, analytics, storage, db };
