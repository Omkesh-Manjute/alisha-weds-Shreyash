/**
 * Royal E-Invites — Firebase Configuration & Modular Web SDK Loader (v11)
 * Connects the web platform to Firebase Project: royal-einvites-2026
 * Services: Firebase Auth, Cloud Firestore, Firebase Storage
 */
(function (global) {
  'use strict';

  const FIREBASE_CONFIG = {
    apiKey: 'AIzaSyASY72pLqd3FiEwTHfmXO7URRMQxM8hPhk',
    authDomain: 'royal-einvites-2026.firebaseapp.com',
    projectId: 'royal-einvites-2026',
    storageBucket: 'royal-einvites-2026.firebasestorage.app',
    messagingSenderId: '144625937345',
    appId: '1:144625937345:web:6557796c425b9f4e3c5d40',
    // Flip to true after clicking "Get Started" in Firebase Console -> Storage
    storageEnabled: false
  };

  const SDK_VERSION = '11.0.2';
  const CDN_BASE = `https://www.gstatic.com/firebasejs/${SDK_VERSION}`;

  let initPromise = null;
  let state = {
    status: 'initializing', // initializing | ready | fallback
    projectId: FIREBASE_CONFIG.projectId,
    error: null,
    app: null,
    auth: null,
    db: null,
    storage: null,
    sdk: null
  };

  async function init() {
    if (initPromise) return initPromise;
    initPromise = (async () => {
      try {
        const [appMod, authMod, fsMod, stMod] = await Promise.all([
          import(`${CDN_BASE}/firebase-app.js`),
          import(`${CDN_BASE}/firebase-auth.js`),
          import(`${CDN_BASE}/firebase-firestore.js`),
          import(`${CDN_BASE}/firebase-storage.js`)
        ]);

        const app = appMod.getApps().length
          ? appMod.getApp()
          : appMod.initializeApp(FIREBASE_CONFIG);
        const auth = authMod.getAuth(app);
        const db = fsMod.getFirestore(app);
        const storage = stMod.getStorage(app);

        state = {
          status: 'ready',
          projectId: FIREBASE_CONFIG.projectId,
          error: null,
          app,
          auth,
          db,
          storage,
          sdk: {
            auth: authMod,
            firestore: fsMod,
            storage: stMod
          }
        };
      } catch (err) {
        state = {
          status: 'fallback',
          projectId: FIREBASE_CONFIG.projectId,
          error: err && err.message ? err.message : 'Firebase SDK unavailable',
          app: null,
          auth: null,
          db: null,
          storage: null,
          sdk: null
        };
      }
      global.dispatchEvent(new CustomEvent('royal-firebase-status', { detail: getStatus() }));
      return state;
    })();
    return initPromise;
  }

  function getStatus() {
    return {
      status: state.status,
      projectId: state.projectId,
      error: state.error,
      ready: state.status === 'ready',
      uid: state.auth && state.auth.currentUser ? state.auth.currentUser.uid : null
    };
  }

  global.ROYAL_FIREBASE_CONFIG = FIREBASE_CONFIG;
  global.ROYAL_FIREBASE = {
    config: FIREBASE_CONFIG,
    init,
    ready: init,
    getStatus,
    getServices: () => state
  };

  // Start non-blocking initialization immediately
  init();
})(window);
