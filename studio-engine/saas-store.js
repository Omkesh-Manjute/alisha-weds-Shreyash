/**
 * Royal E-Invites — Shared SaaS Store (Firebase Auth + Firestore + Storage + Local Cache)
 * Manages Role-Based Auth (User / B2B Partner / Admin), PDF Draft Invites,
 * Payment Gate (Pay-to-Unlock Share Link), and Live Guest RSVP Records.
 */
(function (global) {
  'use strict';

  const KEYS = {
    USERS: 'royal_saas_users_v1',
    PARTNERS: 'royal_b2b_accounts_v1',
    INVITES: 'royal_saas_invites_v1',
    RSVPS: 'royal_saas_rsvps_v1',
    VISITORS: 'royal_saas_visitors_v1',
    SESSION: 'royal_saas_session_v1',
    B2B_LEGACY_SESSION: 'royal_b2b_session_v1'
  };

  function readJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function writeJson(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch (e) {}
  }

  function hashSecret(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(16);
  }

  const ADMIN_ID = 'admin';
  const ADMIN_PIN_HASH = hashSecret('admin:royal2026');

  function toAuthEmail(contact, role) {
    const clean = String(contact || '').trim().toLowerCase();
    if (role === 'admin' || clean === ADMIN_ID) return 'admin@royaleinvites.in';
    if (role === 'partner') {
      const digits = clean.replace(/\D/g, '');
      return `partner.${digits}@partners.royaleinvites.in`;
    }
    if (clean.includes('@')) return clean;
    const digits = clean.replace(/\D/g, '') || clean.replace(/[^a-z0-9]/g, '');
    return `${digits}@users.royaleinvites.in`;
  }

  function toFirebaseSecret(pin) {
    const s = String(pin || '');
    return s.length < 6 ? `${s}_r26` : s;
  }

  async function getFb() {
    if (!global.ROYAL_FIREBASE || typeof global.ROYAL_FIREBASE.ready !== 'function') return null;
    const st = await global.ROYAL_FIREBASE.ready();
    return st && st.status === 'ready' ? st : null;
  }

  let authInFlight = Promise.resolve();
  const inviteWriteMap = new Map();

  function trackAuth(promise) {
    authInFlight = promise.catch(() => null);
    return authInFlight;
  }

  function mergeById(primary, secondary) {
    const map = new Map();
    [...(secondary || []), ...(primary || [])].forEach((item) => {
      if (item && item.id) map.set(item.id, item);
    });
    return Array.from(map.values()).sort((a, b) => (b.createdAt || b.submittedAt || 0) - (a.createdAt || a.submittedAt || 0));
  }

  async function ensureFirebaseAuthSession(email, secret, allowAutoCreate, preferCreate) {
    const fb = await getFb();
    if (!fb) return null;
    const { auth, sdk } = fb;
    if (auth.currentUser && auth.currentUser.email && auth.currentUser.email.toLowerCase() === email.toLowerCase()) {
      return { fb, user: auth.currentUser };
    }
    if (preferCreate && allowAutoCreate) {
      try {
        const cred = await sdk.auth.createUserWithEmailAndPassword(auth, email, secret);
        return { fb, user: cred.user };
      } catch (e) {
        if (e && e.code === 'auth/email-already-in-use') {
          try {
            const cred = await sdk.auth.signInWithEmailAndPassword(auth, email, secret);
            return { fb, user: cred.user };
          } catch (err2) {
            return null;
          }
        }
        return null;
      }
    }
    try {
      const cred = await sdk.auth.signInWithEmailAndPassword(auth, email, secret);
      return { fb, user: cred.user };
    } catch (e) {
      if (allowAutoCreate && e && (e.code === 'auth/user-not-found' || e.code === 'auth/invalid-credential')) {
        try {
          const cred = await sdk.auth.createUserWithEmailAndPassword(auth, email, secret);
          return { fb, user: cred.user };
        } catch (err2) {
          return null;
        }
      }
      return null;
    }
  }

  async function ensureGuestAuth() {
    const fb = await getFb();
    if (!fb) return null;
    if (fb.auth.currentUser) return { fb, user: fb.auth.currentUser };
    try {
      const cred = await fb.sdk.auth.signInAnonymously(fb.auth);
      return { fb, user: cred.user };
    } catch (e) {
      return null;
    }
  }

  async function uploadAssetToStorage(folder, file) {
    if (!file || !global.ROYAL_FIREBASE_CONFIG?.storageEnabled) return null;
    const fb = await getFb();
    if (!fb || !fb.auth.currentUser) return null;
    try {
      const uid = fb.auth.currentUser.uid;
      const safeName = `${Date.now()}-${String(file.name || 'file').replace(/[^a-zA-Z0-9._-]/g, '_')}`;
      const path = `${folder}/${uid}/${safeName}`;
      const sRef = fb.sdk.storage.ref(fb.storage, path);
      const uploadTask = fb.sdk.storage.uploadBytes(sRef, file).then(() => fb.sdk.storage.getDownloadURL(sRef));
      const timeoutTask = new Promise((_, rej) => setTimeout(() => rej(new Error('storage-timeout')), 3500));
      const url = await Promise.race([uploadTask, timeoutTask]);
      return { path, url, name: file.name };
    } catch (e) {
      return null;
    }
  }

  function getSession() {
    const sess = readJson(KEYS.SESSION, null);
    if (sess && sess.role && sess.id) return sess;
    try {
      const b2bPhone = localStorage.getItem(KEYS.B2B_LEGACY_SESSION);
      if (b2bPhone) {
        const partners = readJson(KEYS.PARTNERS, {});
        if (partners[b2bPhone]) {
          return { role: 'partner', id: b2bPhone, name: partners[b2bPhone].name, uid: partners[b2bPhone].uid || null };
        }
      }
    } catch (e) {}
    return null;
  }

  function setSession(sessionObj) {
    if (!sessionObj) {
      try {
        localStorage.removeItem(KEYS.SESSION);
        localStorage.removeItem(KEYS.B2B_LEGACY_SESSION);
      } catch (e) {}
      getFb().then((fb) => {
        if (fb && fb.auth.currentUser) fb.sdk.auth.signOut(fb.auth).catch(() => {});
      });
      return;
    }
    writeJson(KEYS.SESSION, sessionObj);
    if (sessionObj.role === 'partner') {
      try { localStorage.setItem(KEYS.B2B_LEGACY_SESSION, sessionObj.id); } catch (e) {}
    }
  }

  function logVisitor({ name, contact, role }) {
    const visId = 'vis-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 5);
    const entry = {
      id: visId,
      name: String(name || 'Guest').trim(),
      contact: String(contact || '').trim(),
      role: role || 'user',
      visitedAt: Date.now()
    };
    const visitors = readJson(KEYS.VISITORS, []);
    visitors.unshift(entry);
    writeJson(KEYS.VISITORS, visitors.slice(0, 200));

    getFb().then(async (fb) => {
      await authInFlight;
      if (!fb || !fb.auth.currentUser) return;
      const docRef = fb.sdk.firestore.doc(fb.db, 'visitors', visId);
      fb.sdk.firestore.setDoc(docRef, { ...entry, uid: fb.auth.currentUser.uid }).catch(() => {});
    });
  }

  function extractYoutubeId(input) {
    const raw = String(input || '').trim();
    if (!raw) return '';
    if (/^[a-zA-Z0-9_-]{11}$/.test(raw)) return raw;
    try {
      const u = new URL(raw);
      if (u.hostname.includes('youtu.be')) {
        return u.pathname.replace(/^\//, '').slice(0, 11);
      }
      if (u.searchParams.get('v')) return u.searchParams.get('v').slice(0, 11);
      const m = u.pathname.match(/\/(?:embed|shorts|live)\/([a-zA-Z0-9_-]{11})/);
      if (m) return m[1];
    } catch (e) {}
    return '';
  }

  function registerUser({ name, contact, pin }) {
    const key = String(contact || '').trim().toLowerCase();
    if (!name || !key || !pin || pin.length < 4) {
      return { ok: false, error: 'Enter your name, mobile/email, and a 4+ character PIN.' };
    }
    const users = readJson(KEYS.USERS, {});
    users[key] = {
      id: key,
      role: 'user',
      name: name.trim(),
      contact: contact.trim(),
      pinHash: hashSecret(`${key}:${pin}`),
      createdAt: Date.now()
    };
    writeJson(KEYS.USERS, users);
    const sess = { role: 'user', id: key, name: users[key].name };
    setSession(sess);

    // Non-blocking Firebase Auth + Firestore sync
    trackAuth(ensureFirebaseAuthSession(toAuthEmail(contact, 'user'), toFirebaseSecret(pin), true, true).then(async (res) => {
      if (!res) {
        logVisitor({ name: users[key].name, contact: users[key].contact, role: 'user' });
        return null;
      }
      const uid = res.user.uid;
      const cur = readJson(KEYS.USERS, {});
      if (cur[key]) { cur[key].uid = uid; writeJson(KEYS.USERS, cur); }
      const curSess = getSession();
      if (curSess && curSess.id === key) { curSess.uid = uid; writeJson(KEYS.SESSION, curSess); }
      await res.fb.sdk.firestore.setDoc(res.fb.sdk.firestore.doc(res.fb.db, 'users', uid), {
        uid,
        role: 'user',
        name: users[key].name,
        contact: users[key].contact,
        createdAt: users[key].createdAt
      }, { merge: true }).catch(() => {});
      logVisitor({ name: users[key].name, contact: users[key].contact, role: 'user' });
      return res;
    }));

    return { ok: true, account: users[key], session: sess };
  }

  function loginUser({ contact, pin }) {
    const key = String(contact || '').trim().toLowerCase();
    const users = readJson(KEYS.USERS, {});
    const acc = users[key];
    if (!acc || acc.pinHash !== hashSecret(`${key}:${pin}`)) {
      return { ok: false, error: 'Invalid mobile/email or PIN. New user? Switch to Quick Sign Up.' };
    }
    const sess = { role: 'user', id: key, name: acc.name, uid: acc.uid || null };
    setSession(sess);

    trackAuth(ensureFirebaseAuthSession(toAuthEmail(contact, 'user'), toFirebaseSecret(pin), true).then((res) => {
      if (res) {
        const uid = res.user.uid;
        const curSess = getSession();
        if (curSess && curSess.id === key) { curSess.uid = uid; writeJson(KEYS.SESSION, curSess); }
        syncFromCloud();
      }
      logVisitor({ name: acc.name, contact: acc.contact, role: 'user' });
      return res;
    }));

    return { ok: true, account: acc, session: sess };
  }

  function syncPartnerCloud({ mode, partner, pin, file }) {
    const phone = partner.phone;
    return trackAuth(ensureFirebaseAuthSession(toAuthEmail(phone, 'partner'), toFirebaseSecret(pin), mode === 'signup', mode === 'signup').then(async (res) => {
      if (!res) {
        logVisitor({ name: partner.name, contact: phone, role: 'partner' });
        return null;
      }
      const uid = res.user.uid;
      const partners = readJson(KEYS.PARTNERS, {});
      if (partners[phone]) { partners[phone].uid = uid; writeJson(KEYS.PARTNERS, partners); }
      const sess = getSession();
      if (sess && sess.role === 'partner' && sess.id === phone) { sess.uid = uid; writeJson(KEYS.SESSION, sess); }

      if (mode === 'signup') {
        const docPayload = {
          uid,
          role: 'partner',
          name: partner.name,
          phone: partner.phone,
          business: partner.business || '',
          partnerRole: partner.role || 'Card Printer',
          maskedAadhaar: partner.maskedAadhaar,
          docName: partner.docName || '',
          docKind: partner.docKind || 'Image',
          docUrl: '',
          docStoragePath: '',
          orders: Array.isArray(partner.orders) ? partner.orders : [],
          createdAt: partner.createdAt || Date.now()
        };
        await res.fb.sdk.firestore.setDoc(res.fb.sdk.firestore.doc(res.fb.db, 'partners', uid), docPayload, { merge: true }).catch(() => {});

        if (file) {
          uploadAssetToStorage('kyc', file).then((uploaded) => {
            if (!uploaded) return;
            res.fb.sdk.firestore.updateDoc(res.fb.sdk.firestore.doc(res.fb.db, 'partners', uid), {
              docUrl: uploaded.url,
              docStoragePath: uploaded.path
            }).catch(() => {});
          });
        }
      }

      logVisitor({ name: partner.name, contact: phone, role: 'partner' });
      if (mode === 'login') syncFromCloud();
      return res;
    }));
  }

  function loginAdmin({ adminId, pin }) {
    const id = String(adminId || '').trim().toLowerCase();
    if (id !== ADMIN_ID || hashSecret(`${ADMIN_ID}:${pin}`) !== ADMIN_PIN_HASH) {
      return { ok: false, error: 'Invalid Admin ID or security PIN.' };
    }
    const sess = { role: 'admin', id: ADMIN_ID, name: 'Studio Admin' };
    setSession(sess);

    trackAuth(ensureFirebaseAuthSession('admin@royaleinvites.in', pin, true).then((res) => {
      if (res) {
        const curSess = getSession();
        if (curSess && curSess.role === 'admin') { curSess.uid = res.user.uid; writeJson(KEYS.SESSION, curSess); }
        syncFromCloud();
      }
      return res;
    }));

    return { ok: true, session: sess };
  }

  function getCurrentAccount() {
    const sess = getSession();
    if (!sess) return null;
    if (sess.role === 'admin') return { id: ADMIN_ID, role: 'admin', name: 'Studio Admin', uid: sess.uid || null };
    if (sess.role === 'partner') {
      const partners = readJson(KEYS.PARTNERS, {});
      return partners[sess.id] ? { ...partners[sess.id], id: sess.id, role: 'partner' } : null;
    }
    const users = readJson(KEYS.USERS, {});
    return users[sess.id] ? { ...users[sess.id], role: 'user' } : null;
  }

  function createDraftInvite({ ownerId, ownerRole, designId, language, groom, bride, dateText, venue, pdfName, pdfFile, musicType, musicYoutubeId, musicLabel, audioFile }) {
    const id = 'inv-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
    const sess = getSession();
    const invites = readJson(KEYS.INVITES, []);
    const autoLang = language === 'hi' || /[\u0900-\u097F]/.test(`${groom || ''} ${bride || ''} ${venue || ''}`) ? 'hi' : 'en';
    const item = {
      id,
      ownerUid: sess?.uid || null,
      ownerId,
      ownerRole,
      designId: designId || 'design-23',
      language: autoLang,
      groom: groom || 'Rohan Verma',
      bride: bride || 'Ishita Kapoor',
      dateText: dateText || 'Friday, 12 February 2027',
      venue: venue || 'Fateh Prakash Palace, Udaipur',
      pdfName: pdfName || '',
      pdfUrl: '',
      musicType: musicType || 'preset',
      musicYoutubeId: musicYoutubeId || 'qbgXpKVZVnE',
      musicLabel: musicLabel || 'Design 01 Royal Song',
      musicUrl: '',
      paid: false,
      amount: 999,
      shareToken: null,
      createdAt: Date.now()
    };
    invites.unshift(item);
    writeJson(KEYS.INVITES, invites);

    const writePromise = getFb().then(async (fb) => {
      await authInFlight;
      if (!fb || !fb.auth.currentUser) return null;
      const uid = fb.auth.currentUser.uid;
      const cloudItem = { ...item, ownerUid: uid };
      const list = readJson(KEYS.INVITES, []);
      const idx = list.findIndex((x) => x.id === id);
      if (idx !== -1) { list[idx] = { ...list[idx], ...cloudItem }; writeJson(KEYS.INVITES, list); }
      await fb.sdk.firestore.setDoc(fb.sdk.firestore.doc(fb.db, 'invites', id), cloudItem).catch(() => {});

      if (pdfFile || audioFile) {
        Promise.all([
          pdfFile ? uploadAssetToStorage('invites', pdfFile) : null,
          audioFile ? uploadAssetToStorage('invites', audioFile) : null
        ]).then(([upPdf, upAudio]) => {
          const patch = {};
          if (upPdf) { patch.pdfUrl = upPdf.url; patch.pdfStoragePath = upPdf.path; }
          if (upAudio) { patch.musicUrl = upAudio.url; patch.musicStoragePath = upAudio.path; }
          if (Object.keys(patch).length) {
            fb.sdk.firestore.updateDoc(fb.sdk.firestore.doc(fb.db, 'invites', id), patch).catch(() => {});
          }
        });
      }
      return cloudItem;
    });
    inviteWriteMap.set(id, writePromise);

    return item;
  }

  function unlockInviteAfterPayment(inviteId, paymentRef) {
    const sess = getSession();
    if (!sess) return null;
    const invites = readJson(KEYS.INVITES, []);
    const idx = invites.findIndex((i) => i.id === inviteId);
    if (idx === -1) return null;
    if (sess.role !== 'admin' && invites[idx].ownerId !== sess.id) return null;

    invites[idx].paid = true;
    invites[idx].paymentRef = paymentRef || ('CF-' + Date.now().toString(36).toUpperCase());
    invites[idx].paidAt = Date.now();
    invites[idx].shareToken = invites[idx].id;
    writeJson(KEYS.INVITES, invites);

    const pendingWrite = inviteWriteMap.get(inviteId) || Promise.resolve();
    const unlockPromise = pendingWrite.then(() => getFb()).then(async (fb) => {
      await authInFlight;
      if (!fb || !fb.auth.currentUser) return null;
      await fb.sdk.firestore.updateDoc(fb.sdk.firestore.doc(fb.db, 'invites', inviteId), {
        paid: true,
        paymentRef: invites[idx].paymentRef,
        paidAt: invites[idx].paidAt,
        shareToken: invites[idx].shareToken
      }).catch(() => {});
      return invites[idx];
    });
    inviteWriteMap.set(inviteId, unlockPromise);

    return invites[idx];
  }

  function getInvitesForCurrentRole() {
    const sess = getSession();
    if (!sess) return [];
    const invites = readJson(KEYS.INVITES, []);
    if (sess.role === 'admin') return invites;
    return invites.filter((i) => i.ownerId === sess.id && i.ownerRole === sess.role);
  }

  function getInviteById(inviteId) {
    if (!inviteId) return null;
    const invites = readJson(KEYS.INVITES, []);
    return invites.find((i) => i.id === inviteId) || null;
  }

  async function fetchInviteByIdAsync(inviteId) {
    const local = getInviteById(inviteId);
    if (local) return local;
    const fb = await getFb();
    if (!fb || !inviteId) return null;
    try {
      const snap = await fb.sdk.firestore.getDoc(fb.sdk.firestore.doc(fb.db, 'invites', inviteId));
      if (snap.exists()) {
        const item = snap.data();
        const list = readJson(KEYS.INVITES, []);
        list.unshift(item);
        writeJson(KEYS.INVITES, mergeById(list, []));
        return item;
      }
    } catch (e) {}
    return null;
  }

  function buildInviteUrl(invite, basePrefix) {
    if (!invite || !invite.paid) return null;
    const prefix = basePrefix || './';
    return `${prefix}${invite.designId}/?invite=${encodeURIComponent(invite.id)}`;
  }

  function buildDraftPreviewUrl(invite, basePrefix) {
    if (!invite) return null;
    const prefix = basePrefix || './';
    return `${prefix}${invite.designId}/?preview=${encodeURIComponent(invite.id)}`;
  }

  function recordRsvp({ inviteId, designId, guestName, response, guestsCount, note }) {
    const cleanName = String(guestName || '').trim();
    if (!cleanName) return null;
    const inv = inviteId ? getInviteById(inviteId) : null;
    const rsvpId = 'rsvp-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 5);
    const row = {
      id: rsvpId,
      inviteId: inviteId || null,
      designId: designId || inv?.designId || 'design-1',
      ownerUid: inv?.ownerUid || null,
      ownerId: inv?.ownerId || null,
      ownerRole: inv?.ownerRole || null,
      coupleLabel: inv ? `${inv.groom} & ${inv.bride}` : (designId || 'Studio Demo'),
      guestName: cleanName,
      response: response || 'Attending',
      guestsCount: Number(guestsCount) > 0 ? Number(guestsCount) : 1,
      note: String(note || '').trim(),
      submittedAt: Date.now()
    };
    const rsvps = readJson(KEYS.RSVPS, []);
    rsvps.unshift(row);
    writeJson(KEYS.RSVPS, rsvps);

    ensureGuestAuth().then(async (authCtx) => {
      if (!authCtx) return;
      const { fb } = authCtx;
      if (inviteId) {
        await (inviteWriteMap.get(inviteId) || Promise.resolve());
        const latestInv = getInviteById(inviteId) || await fetchInviteByIdAsync(inviteId);
        if (latestInv) {
          row.ownerUid = latestInv.ownerUid || null;
          row.ownerId = latestInv.ownerId || null;
          row.ownerRole = latestInv.ownerRole || null;
          row.coupleLabel = `${latestInv.groom} & ${latestInv.bride}`;
        }
      }
      fb.sdk.firestore.setDoc(fb.sdk.firestore.doc(fb.db, 'rsvps', rsvpId), row).catch(() => {});
    });

    return row;
  }

  function getRsvpsForCurrentRole() {
    const sess = getSession();
    if (!sess) return [];
    const rsvps = readJson(KEYS.RSVPS, []);
    if (sess.role === 'admin') return rsvps;
    const myInviteIds = new Set(getInvitesForCurrentRole().map((i) => i.id));
    return rsvps.filter((r) => (r.ownerId && r.ownerId === sess.id) || (r.inviteId && myInviteIds.has(r.inviteId)));
  }

  function getAdminOverview() {
    const sess = getSession();
    if (!sess || sess.role !== 'admin') return null;
    const users = Object.values(readJson(KEYS.USERS, {}));
    const partners = Object.values(readJson(KEYS.PARTNERS, {}));
    const invites = readJson(KEYS.INVITES, []);
    const rsvps = readJson(KEYS.RSVPS, []);
    const visitors = readJson(KEYS.VISITORS, []);
    return { users, partners, invites, rsvps, visitors };
  }

  async function syncFromCloud() {
    const sess = getSession();
    if (!sess) return null;
    const fb = await getFb();
    await authInFlight;
    await Promise.all([...inviteWriteMap.values()].map((p) => p.catch(() => null)));
    if (!fb || !fb.auth.currentUser) return null;
    const { db, sdk, auth } = fb;
    const uid = auth.currentUser.uid;
    try {
      if (sess.role === 'admin') {
        const [uSnap, pSnap, iSnap, rSnap, vSnap] = await Promise.all([
          sdk.firestore.getDocs(sdk.firestore.collection(db, 'users')),
          sdk.firestore.getDocs(sdk.firestore.collection(db, 'partners')),
          sdk.firestore.getDocs(sdk.firestore.collection(db, 'invites')),
          sdk.firestore.getDocs(sdk.firestore.collection(db, 'rsvps')),
          sdk.firestore.getDocs(sdk.firestore.collection(db, 'visitors'))
        ]);
        const usersMap = readJson(KEYS.USERS, {});
        uSnap.forEach((d) => { const data = d.data(); usersMap[data.contact?.toLowerCase() || d.id] = { ...(usersMap[data.contact?.toLowerCase()] || {}), ...data }; });
        writeJson(KEYS.USERS, usersMap);

        const partnersMap = readJson(KEYS.PARTNERS, {});
        pSnap.forEach((d) => { const data = d.data(); partnersMap[data.phone || d.id] = { ...(partnersMap[data.phone] || {}), ...data }; });
        writeJson(KEYS.PARTNERS, partnersMap);

        writeJson(KEYS.INVITES, mergeById(iSnap.docs.map((d) => d.data()), readJson(KEYS.INVITES, [])));
        writeJson(KEYS.RSVPS, mergeById(rSnap.docs.map((d) => d.data()), readJson(KEYS.RSVPS, [])));
        writeJson(KEYS.VISITORS, mergeById(vSnap.docs.map((d) => d.data()), readJson(KEYS.VISITORS, [])));
      } else {
        const [iSnap, rSnap] = await Promise.all([
          sdk.firestore.getDocs(sdk.firestore.query(sdk.firestore.collection(db, 'invites'), sdk.firestore.where('ownerUid', '==', uid))),
          sdk.firestore.getDocs(sdk.firestore.query(sdk.firestore.collection(db, 'rsvps'), sdk.firestore.where('ownerUid', '==', uid)))
        ]);
        writeJson(KEYS.INVITES, mergeById(iSnap.docs.map((d) => d.data()), readJson(KEYS.INVITES, [])));
        writeJson(KEYS.RSVPS, mergeById(rSnap.docs.map((d) => d.data()), readJson(KEYS.RSVPS, [])));
      }
      global.dispatchEvent(new CustomEvent('royal-saas-synced', { detail: { role: sess.role } }));
    } catch (e) {}
    return true;
  }

  function cleanPersonName(raw) {
    return String(raw || '')
      .replace(/^(?:Mr\.?|Mrs\.?|Ms\.?|Miss|Shri|Smt\.?|Dr\.?|Late|Er\.?|Er)\s+/i, '')
      .replace(/^(?:S\/o|D\/o|W\/o|Son\s+of|Daughter\s+of)\s+/i, '')
      .replace(/\s+(?:Daughter|Son|S\/o|D\/o|Mr|Mrs|Shri|Smt|cordially|invite).*$/i, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function hasHonorificOrParentPrefix(rawSegment, fullText, matchIndex) {
    const s = String(rawSegment || '').trim();
    if (/^(?:Mr\.?|Mrs\.?|Ms\.?|Shri|Smt\.?|Late)\b/i.test(s)) return true;
    const before = fullText.slice(Math.max(0, matchIndex - 38), matchIndex);
    if (/(?:daughter\s+of|son\s+of|their\s+son|their\s+daughter|parents|s\/o|d\/o|late)\s*(?:mr\.?|mrs\.?|shri|smt\.?)?\s*$/i.test(before)) {
      return true;
    }
    return false;
  }

  function isHindiInvite(inv) {
    if (!inv) return false;
    return inv.language === 'hi' || /[\u0900-\u097F]/.test(`${inv.groom || ''} ${inv.bride || ''} ${inv.venue || ''} ${inv.dateText || ''}`);
  }

  function ensureHindiFonts() {
    if (document.getElementById('royal-hindi-fonts')) return;
    const link = document.createElement('link');
    link.id = 'royal-hindi-fonts';
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;500;600;700&family=Noto+Serif+Devanagari:wght@500;600;700&display=swap';
    document.head.appendChild(link);
  }

  function cleanDevanagariName(raw) {
    return String(raw || '')
      .replace(/^(?:चि\.?\s*[सश][ौोी]\.?\s*[कख][ााँं]{0,2}\.?|चि\.?\s*सौ\.?|चि\.?|कु\.?|आयु\.?|सौ\.?|श्री\.?|श्रीमती\.?|स्व\.?|वर|वधू)\s*/gi, '')
      .replace(/[|।,.:;<>~\-]+$/g, '')
      .trim();
  }

  function extractDevanagariDetails(rawText) {
    const out = {};
    const lines = String(rawText || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const full = lines.join('\n');

    // Focus couple scan before footer/relatives blocks ("आपले विनीत", "स्वागतोत्सुक", "दर्शनाभिलाषी", "---PAGE2---")
    const coupleZone = full.split(/---PAGE2---|आपले\s*विनीत|आपले\s*बिनीत|स्वागतोत्सुक|दर्शनाभिलाषी/)[0] || full;

    // Bride pattern: handles OCR variations like चि.सौ.कां. / चि.सो.कां. / चि. सौ. का. / आयु. / वधू
    const bridePatterns = [
      /चि\s*\.?\s*[सश][ौोी]\s*\.?\s*[कख][ााँं]{0,2}\s*\.?\s*([\u0900-\u097F]{2,20})/,
      /(?:वधू|कन्या|बधू)[\s\S]{0,60}?(?:चि\s*\.?\s*[सश][ौोी]\s*\.?\s*(?:[कख][ााँं]{0,2}\s*\.?)?|कु\s*\.?)\s*([\u0900-\u097F]{2,20})/,
      /आयु\s*\.?\s*([\u0900-\u097F]{2,20})/
    ];
    for (const re of bridePatterns) {
      const m = coupleZone.match(re);
      if (m) {
        const cand = cleanDevanagariName(m[1]);
        if (cand && cand.length >= 2 && !/^(?:किव|रोजी|सुपौत्री|सुपुत्री|सुपौत्र|सुपुत्र)$/.test(cand)) {
          out.bride = cand;
          break;
        }
      }
    }

    // Groom pattern: चि. <name> (strictly skipping सौ/सो/सी/कां bride titles and trailing honorifics)
    const groomRegex = /(?:^|[\s\n|।4])चि\s*\.\s*(?![सश][ौोी]|कां|का)([\u0900-\u097F]{2,20})/gm;
    let gm;
    while ((gm = groomRegex.exec(coupleZone)) !== null) {
      const cand = cleanDevanagariName(gm[1]);
      if (cand && cand.length >= 2 && cand !== out.bride && !/^(?:सौ|सो|कां|का|सुपौत्र|सुपुत्र|राम|महेश)$/.test(cand)) {
        out.groom = cand;
        break;
      }
    }
    if (!out.groom) {
      const varSection = coupleZone.match(/(?:वर|दूल्हा)[\s\S]{0,65}?चि\s*\.?\s*([\u0900-\u097F]{2,20})/);
      if (varSection) {
        const cand = cleanDevanagariName(varSection[1]);
        if (cand && cand !== out.bride) out.groom = cand;
      }
    }

    // Fallback "<Name> संग <Name>" or "<Name> परिणय <Name>"
    if (!out.groom || !out.bride) {
      const sang = coupleZone.match(/([\u0900-\u097F]{2,18})\s+(?:संग|परिणय|weds)\s+([\u0900-\u097F]{2,18})/);
      if (sang) {
        if (!out.groom) out.groom = cleanDevanagariName(sang[1]);
        if (!out.bride) out.bride = cleanDevanagariName(sang[2]);
      }
    }

    // Date extraction: prioritize "विवाह मुहूर्त" date, else any दि. DD/MM/YYYY or Devanagari month
    const muhuratMatch = full.match(/(?:विवाह\s*(?:मुहूर्त|मुहुर्त)|लग्न|शुभ\s*विवाह)[\s\S]{0,65}?([०-९0-9]{1,2}\s*[\/\-\.]\s*[०-९0-9]{1,2}\s*[\/\-\.]\s*[०-९0-9]{4})/);
    const anyDateSlash = full.match(/(?:दि\.?|दिनांक)?\s*([०-९0-9]{1,2}\s*[\/\-\.]\s*[०-९0-9]{1,2}\s*[\/\-\.]\s*[०-९0-9]{4})/);
    const devaMonthDate = full.match(/([०-९0-9]{1,2}\s+(?:जनवरी|फ़रवरी|फरवरी|मार्च|अप्रैल|मई|जून|जुलाई|अगस्त|सितंबर|अक्टूबर|नवंबर|नवम्बर|दिसंबर)\s+[०-९0-9]{4})/);
    if (muhuratMatch) out.dateText = muhuratMatch[1].replace(/\s+/g, '');
    else if (devaMonthDate) out.dateText = devaMonthDate[1];
    else if (anyDateSlash) out.dateText = anyDateSlash[1].replace(/\s+/g, '');

    // Venue extraction: lines immediately following विवाहस्थळ / बिवाहस्थळ / स्थल
    const venueIdx = lines.findIndex((l) => /(?:विवाह\s*स्थळ|बिवाह\s*स्थळ|विवाह\s*स्थल|बिवाहस्थळ|विवाहस्थळ)/.test(l));
    if (venueIdx !== -1) {
      const parts = [];
      for (let i = venueIdx + 1; i < Math.min(lines.length, venueIdx + 4); i++) {
        const ln = lines[i].replace(/^[£\-<>"'\s]+|[<>|।]+$/g, '').trim();
        if (!ln || /^(?:वरिल|वरील|आपले|स्वागत|दर्शनाभिलाषी)/.test(ln)) break;
        parts.push(ln.replace(/,\s*$/, ''));
        if (parts.length >= 2) break;
      }
      if (parts.length) out.venue = parts.join(', ').replace(/,\s*,/g, ',').replace(/,?\s+[A-Za-z]{1,2}$/, '').trim();
    }
    if (!out.venue) {
      const venueLine = lines.find((l) => /(?:लॉन्स|लॅन्ड|पॅलेस|पैलेस|हॉटेल|होटल|मंगल\s*कार्यालय|गार्डन|रिसॉर्ट)/.test(l));
      if (venueLine) out.venue = venueLine.replace(/^[>\-"\s]+/, '').replace(/,?\s+[A-Za-z]{1,2}$/, '').trim();
    }

    return out;
  }

  function extractInviteDetailsFromText(rawText) {
    const txt = String(rawText || '').replace(/\s+/g, ' ').trim();
    if (!txt) return {};
    const out = {};
    const hasDevanagari = /[\u0900-\u097F]/.test(txt);
    if (hasDevanagari) {
      out.language = 'hi';
      Object.assign(out, extractDevanagariDetails(rawText));
      if (out.groom && out.bride && out.dateText && out.venue) return out;
    } else {
      out.language = 'en';
    }

    // 1. Prioritize explicit wedding connectors ("weds" / "with"), skipping parent pairs (Mr/Mrs/Son of/Daughter of)
    const pairRegex = /((?:(?:Mr\.?|Mrs\.?|Ms\.?|Shri|Smt\.?)\s+)?[A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,2})\s+(weds|weding|with|&amp;|&|and)\s+((?:(?:Mr\.?|Mrs\.?|Ms\.?|Shri|Smt\.?)\s+)?[A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,2})/gi;
    const candidates = [];
    let m;
    while ((m = pairRegex.exec(txt)) !== null) {
      const leftRaw = m[1].trim();
      const conn = m[2].toLowerCase();
      const rightRaw = m[3].trim();
      if (hasHonorificOrParentPrefix(leftRaw, txt, m.index) || hasHonorificOrParentPrefix(rightRaw, '', 0)) {
        continue;
      }
      if (/^(?:love|laughter|ceremonies|functions|welcome|joy|family|friends)$/i.test(leftRaw) ||
          /^(?:love|laughter|ceremonies|functions|a|their|your|warm|memories|blessings)$/i.test(rightRaw)) {
        continue;
      }
      const groom = cleanPersonName(leftRaw);
      const bride = cleanPersonName(rightRaw);
      if (!groom || !bride) continue;
      let score = 0;
      if (conn === 'weds' || conn === 'with') score += 50;
      else if (conn === '&' || conn === '&amp;') score += 20;
      else score += 10;
      if (m.index < 180) score += 20;
      candidates.push({ groom, bride, score });
    }
    if (candidates.length) {
      candidates.sort((a, b) => b.score - a.score);
      out.groom = candidates[0].groom;
      out.bride = candidates[0].bride;
    }

    // 2. Date extraction (handles split ordinal suffixes like "4 December 2026 th")
    const dateMatch = txt.match(/(?:\b(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)[a-z]*,?\s*)?\b(\d{1,2})(?:st|nd|rd|th)?\s+(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+(\d{4})\b/i);
    if (dateMatch) {
      out.dateText = `${dateMatch[1]} ${dateMatch[2]} ${dateMatch[3]}`;
    }

    // 3. Venue extraction: prefer named venue suffix (Lawns/Palace/Hotel/Resort/Banquet/Hall) + city/pin
    const namedVenue = txt.match(/\b([A-Z][A-Za-z0-9' .-]{2,42}\b(?:LAWNS?|PALACE|HOTEL|RESORT|BANQUETS?|MANDAP|GARDENS?|HALL|CLUB|RESIDENCY|MANOR|HAVELI|BHAVAN|COURTYARD))(?:\s*,\s*([A-Z][A-Za-z0-9 ,.-]{2,42}?))?(?=\s+(?:Venue|AM|PM|Functions|\d{1,2}\s*(?:AM|PM)|$))/i);
    if (namedVenue) {
      const base = namedVenue[1].replace(/^(?:at|from|on|the|\d{1,2}(?:st|nd|rd|th)?|DECEMBER|JANUARY|FEBRUARY|MARCH|APRIL|MAY|JUNE|JULY|AUGUST|SEPTEMBER|OCTOBER|NOVEMBER|MONDAY|TUESDAY|WEDNESDAY|THURSDAY|FRIDAY|SATURDAY|SUNDAY|\d{4}|\s)+/i, '').trim();
      const loc = (namedVenue[2] || '').replace(/\s+(?:Venue|Functions|AM|PM)$/i, '').trim();
      out.venue = loc ? `${base}, ${loc}` : base;
    } else {
      const venueMatch = txt.match(/(?:Venue)\s*[:\-]?\s*([A-Za-z0-9 ,.-]{6,55})/i);
      if (venueMatch) out.venue = venueMatch[1].trim();
    }

    return out;
  }

  global.ROYAL_SAAS = {
    KEYS,
    getSession,
    setSession,
    logVisitor,
    extractYoutubeId,
    getCurrentAccount,
    registerUser,
    loginUser,
    syncPartnerCloud,
    loginAdmin,
    createDraftInvite,
    unlockInviteAfterPayment,
    getInvitesForCurrentRole,
    getInviteById,
    fetchInviteByIdAsync,
    buildInviteUrl,
    buildDraftPreviewUrl,
    recordRsvp,
    getRsvpsForCurrentRole,
    getAdminOverview,
    syncFromCloud,
    extractInviteDetailsFromText,
    isHindiInvite,
    ensureHindiFonts
  };
})(window);
