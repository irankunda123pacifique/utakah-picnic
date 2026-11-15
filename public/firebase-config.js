/**
 * UTAKAH Firebase Configuration
 * Public SDK config — safe to include in browser code.
 * Firebase Admin SDK credentials are NEVER in this file.
 *
 * Firebase compat SDK is loaded via <script> tags before this file.
 */

// The apiKey is case-sensitive: a single mistyped character makes every
// Authentication call fail with "API key not valid". If sign-in ever breaks,
// re-copy the whole config from Firebase console → Project settings → Web apps.
const firebaseConfig = {
  apiKey: "AIzaSyCiGelBvUnRAxYntuq4ydsXOX48f2HEvKs",
  authDomain: "utakah-picnic.firebaseapp.com",
  projectId: "utakah-picnic",
  storageBucket: "utakah-picnic.firebasestorage.app",
  messagingSenderId: "647122138027",
  appId: "1:647122138027:web:c365851bda302900e558ee",
  measurementId: "G-NBWSJW87ZX"
};

// Initialise Firebase (guard against double-init if script is loaded twice)
if (!firebase.apps.length) {
  firebase.initializeApp(firebaseConfig);
}

// Expose global references for use in all page scripts
window.db   = firebase.firestore();
if (firebase.auth) {
  window.auth = firebase.auth();
}
if (firebase.storage) {
  try { window.storage = firebase.storage(); } catch (e) { console.warn('[UTAKAH] Storage init failed:', e && e.message ? e.message : e); }
}

// Enable Firestore offline persistence (best-effort for PWA)
window.db.enablePersistence({ synchronizeTabs: true }).catch(function (err) {
  if (err.code === 'failed-precondition') {
    console.warn('Firestore persistence disabled: multiple tabs open.');
  } else if (err.code === 'unimplemented') {
    console.warn('Firestore persistence not available in this browser.');
  }
});

console.log('[UTAKAH] Firebase initialised. Project:', firebaseConfig.projectId);
