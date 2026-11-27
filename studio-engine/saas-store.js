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
      if (item && item.id) {
        const prev = map.get(item.id);
        if (prev && prev.paid && !item.paid) {
          map.set(item.id, { ...item, paid: true, paymentRef: prev.paymentRef, paidAt: prev.paidAt, shareToken: prev.shareToken || item.id });
        } else {
          map.set(item.id, item);
        }
      }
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

  function createDraftInvite({ ownerId, ownerRole, designId, language, groom, bride, dateText, venue, pdfName, pdfFile, musicType, musicYoutubeId, musicLabel, audioFile, groomParents, brideParents, ceremonies, rsvpContacts, receptionDate, receptionTime, receptionVenue, receptionDresscode, closingFamily, venuePhotoUrl, preWeddingPhotos }) {
    const id = 'inv-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
    const sess = getSession();
    const invites = readJson(KEYS.INVITES, []);
    const autoLang = language === 'hi' || /[\u0900-\u097F]/.test(`${groom || ''} ${bride || ''} ${venue || ''}`) ? 'hi' : 'en';
    const cleanVenue = toMixedHinglish(venue || '');
    const cleanRecVenue = toMixedHinglish(receptionVenue || '');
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
      venue: cleanVenue || 'Fateh Prakash Palace, Udaipur',
      groomParents: groomParents || '',
      brideParents: brideParents || '',
      ceremonies: Array.isArray(ceremonies) ? ceremonies : [],
      rsvpContacts: Array.isArray(rsvpContacts) ? rsvpContacts : [],
      receptionDate: receptionDate || '',
      receptionTime: receptionTime || '7:00 PM',
      receptionVenue: cleanRecVenue || '',
      receptionDresscode: receptionDresscode || '',
      closingFamily: closingFamily || '',
      venuePhotoUrl: typeof venuePhotoUrl === 'string' ? venuePhotoUrl : '',
      preWeddingPhotos: Array.isArray(preWeddingPhotos) ? preWeddingPhotos.filter((x) => typeof x === 'string' && x.length > 0).slice(0, 10) : [],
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
      if (idx !== -1) {
        // Only patch ownerUid so an already-completed unlockInviteAfterPayment isn't clobbered with paid:false
        list[idx] = { ...cloudItem, ...list[idx], ownerUid: uid };
        writeJson(KEYS.INVITES, list);
      }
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

  function cleanDevanagariLine(s) {
    return String(s || '')
      .replace(/^[£\-<>|।*•.,'"\s]+|[<>|।\-.,\s]+$/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function extractDevanagariDetails(rawText) {
    const out = {};
    const lines = String(rawText || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const full = lines.join('\n');

    // ── ZONE 1: Couple section only (before footer blocks)
    const coupleZone = full.split(/---PAGE2---|आपले\s*विनीत|आपले\s*बिनीत|स्वागतोत्सुक|दर्शनाभिलाषी/)[0] || full;

    // ── BRIDE: चि.सौ.कां. / चि.सो.कां. / कु. / आयु. / वधू
    const bridePatterns = [
      /चि\s*\.?\s*[सश][ौोी]\s*\.?\s*[कख][ााँं]{0,2}\s*\.?\s*([\u0900-\u097F]{2,20})/,
      /(?:वधू|वधु|कन्या|बधू)[\s\S]{0,60}?(?:चि\s*\.?\s*[सश][ौोी]\s*\.?\s*(?:[कख][ााँं]{0,2}\s*\.?)?|कु\s*\.?)\s*([\u0900-\u097F]{2,20})/,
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

    // ── GROOM: चि. <name> (skipping bride-title variants)
    const groomRegex = /(?:^|[\s\n|।4])चि\s*\.\s*(?![सश][ौोी]|कां|का)([\u0900-\u097F]{2,20})/gm;
    let gm;
    while ((gm = groomRegex.exec(coupleZone)) !== null) {
      const cand = cleanDevanagariName(gm[1]);
      if (cand && cand.length >= 2 && cand !== out.bride && !/^(?:सौ|सो|कां|का|सुपौत्र|सुपुत्र|राम|महेश|च)$/.test(cand)) {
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
    if (!out.groom || !out.bride) {
      const sang = coupleZone.match(/([\u0900-\u097F]{2,18})\s+(?:संग|परिणय|weds)\s+([\u0900-\u097F]{2,18})/);
      if (sang) {
        if (!out.groom) out.groom = cleanDevanagariName(sang[1]);
        if (!out.bride) out.bride = cleanDevanagariName(sang[2]);
      }
    }

    // ── PARENTS: explicitly map सुपुत्र/सुपौत्र -> groomParents and सुपुत्री/सुपौत्री -> brideParents
    const suputraM = coupleZone.match(/सुपुत्र(?!ी)\s*[:;\-।.]?\s*([\u0900-\u097F\s.,]+?)(?:\n|$)/);
    const supautraM = coupleZone.match(/सुपौत्र(?!ी)\s*[:;\-।.]?\s*([\u0900-\u097F\s.,]+?)(?:\n|$)/);
    const suputriM = coupleZone.match(/सुपुत्री\s*[:;\-।.]?\s*([\u0900-\u097F\s.,]+?)(?:\n|$)/);
    const supautriM = coupleZone.match(/सुपौत्री\s*[:;\-।.]?\s*([\u0900-\u097F\s.,]+?)(?:\n|$)/);

    if (suputraM && /[\u0900-\u097F]{3,}/.test(suputraM[1])) {
      out.groomParents = cleanDevanagariLine(suputraM[1]);
    } else if (supautraM && /[\u0900-\u097F]{3,}/.test(supautraM[1])) {
      out.groomParents = cleanDevanagariLine(supautraM[1]);
    }
    if (suputriM && /[\u0900-\u097F]{3,}/.test(suputriM[1])) {
      out.brideParents = cleanDevanagariLine(suputriM[1]);
    } else {
      // Check lines between bride name and संग/वर for the real parent line (preferring श्रीमती/last pair after सुपौत्री)
      const brideZone = out.bride ? (coupleZone.split(out.bride)[1] || '').split(/संग|वर|चि\.\s*(?![सश][ौोी])/)[0] : '';
      const parentLineMatches = [...(brideZone || '').matchAll(/((?:सौ\.|श्रीमती|स्व\.|श्री\.?)[\u0900-\u097F., ]{4,45}\s+व\s+(?:सौ\.|श्रीमती|स्व\.|श्री\.?)[\u0900-\u097F., ]{3,38}?)(?=\n|मु\.|ता\.|जि\.|$)/g)].map((m) => cleanDevanagariLine(m[1]));
      if (parentLineMatches.length) {
        out.brideParents = parentLineMatches[parentLineMatches.length - 1];
      } else if (supautriM && /[\u0900-\u097F]{3,}/.test(supautriM[1])) {
        out.brideParents = cleanDevanagariLine(supautriM[1]);
      }
    }

    // Fallback parent lookup inside वर / वधु / निमंत्रक blocks if OCR omitted "सुपुत्र/सुपुत्री" labels
    if (!out.groomParents && out.groom) {
      const groomBlock = (coupleZone.split(out.groom)[1] || '').split(/मु\.|ता\.|यांचा/)[0] || '';
      const pm = groomBlock.match(/((?:सौ\.|श्रीमती|स्व\.|श्री\.)[\u0900-\u097F., ]{4,45}\s+(?:व|एवं|&)\s+(?:सौ\.|श्रीमती|स्व\.|श्री\.)[\u0900-\u097F., ]{3,38}?)(?=\n|मु\.|$)/);
      if (pm) out.groomParents = cleanDevanagariLine(pm[1]);
    }
    if (!out.brideParents) {
      const nimantrak = full.match(/निमंत्रक[\s\S]{0,60}?((?:सौ\.|श्रीमती|स्व\.|श्री\.)[\u0900-\u097F., ]{4,45}\s+(?:व|एवं|&)\s+(?:सौ\.|श्रीमती|स्व\.|श्री\.)[\u0900-\u097F., ]{3,38}?)(?=\n|चि\.|मु\.|$)/);
      if (nimantrak) out.brideParents = cleanDevanagariLine(nimantrak[1]);
    }

    // ── DATE: prioritize "विवाह मुहूर्त" date, or wedding-time line (e.g. "सोमवार, दि. ३०/११/२०२६ रोजी सायं. ०७:५० वा.")
    const muhuratMatch = full.match(/(?:विवाह\s*(?:मुहूर्त|मुहुर्त)|लग्न|शुभ\s*विवाह)[\s\S]{0,80}?([०-९0-9]{1,2}\s*[\/\-\.]\s*[०-९0-9]{1,2}\s*[\/\-\.]\s*[०-९0-9]{4})/);
    const timeDateLine = lines.find((l) => /([०-९0-9]{1,2}\s*[\/\-\.]\s*[०-९0-9]{1,2}\s*[\/\-\.]\s*[०-९0-9]{4})/.test(l) && /(?:सायं|लग्न|मुहूर्त|मुहुर्त|हळदी|वा\.|वाजता)/.test(l));
    const timeDateMatch = timeDateLine ? timeDateLine.match(/([०-९0-9]{1,2}\s*[\/\-\.]\s*[०-९0-9]{1,2}\s*[\/\-\.]\s*[०-९0-9]{4})/) : null;
    const anyDateSlash = full.match(/(?:दि\.?|दिनांक)?\s*([०-९0-9]{1,2}\s*[\/\-\.]\s*[०-९0-9]{1,2}\s*[\/\-\.]\s*[०-९0-9]{4})/);
    const devaMonthDate = full.match(/([०-९0-9]{1,2}\s+(?:जनवरी|फ़रवरी|फरवरी|मार्च|अप्रैल|मई|जून|जुलाई|अगस्त|सितंबर|अक्टूबर|नवंबर|नवम्बर|दिसंबर)\s+[०-९0-9]{4})/);
    if (muhuratMatch) out.dateText = muhuratMatch[1].replace(/\s+/g, '');
    else if (timeDateMatch) out.dateText = timeDateMatch[1].replace(/\s+/g, '');
    else if (devaMonthDate) out.dateText = devaMonthDate[1];
    else if (anyDateSlash) out.dateText = anyDateSlash[1].replace(/\s+/g, '');

    // ── VENUE (handles OCR glyphs like विवाहस्थब्ठ and multi-line Road + City)
    const venueIdx = lines.findIndex((l) => /(?:विवाह\s*स्थ[ळलब्ठ]{1,2}|बिवाह\s*स्थ[ळलब्ठ]{1,2}|विवाह\s*स्थल)/.test(l));
    if (venueIdx !== -1) {
      const parts = [];
      for (let i = venueIdx + 1; i < Math.min(lines.length, venueIdx + 5); i++) {
        const ln = cleanDevanagariLine(lines[i]);
        if (!ln || /^(?:वरिल|वरील|आपले|स्वागत|दर्शनाभिलाषी|आपल्या)/.test(ln)) break;
        parts.push(ln.replace(/,\s*$/, ''));
        if (parts.length >= 3) break;
      }
      if (parts.length) out.venue = parts.join(', ').replace(/,\s*,/g, ',').replace(/,?\s+[A-Za-z]{1,2}$/, '').trim();
    }
    if (!out.venue) {
      const vLineIdx = lines.findIndex((l) => /(?:लॉन्स|लॅन्ड|लँड|पॅलेस|पैलेस|हॉटेल|होटल|मंगल\s*कार्यालय|गार्डन|रिसॉर्ट)/.test(l) && !/मध्येच\s*होणार/.test(l));
      if (vLineIdx !== -1) {
        const parts = [cleanDevanagariLine(lines[vLineIdx]).replace(/,\s*$/, '')];
        const nextLn = cleanDevanagariLine(lines[vLineIdx + 1] || '');
        if (nextLn && !/^(?:वरिल|वरील|आपले|स्वागत|दर्शनाभिलाषी|आपल्या|---)/.test(nextLn) && /(?:रोड|रस्ता|नगर|गोंदिया|मोदिया|पुणे|नागपूर|मुंबई|ता\.|जि\.)/.test(nextLn)) {
          parts.push(nextLn.replace(/,\s*$/, ''));
        }
        out.venue = parts.join(', ').replace(/,\s*,/g, ',').replace(/,?\s+[A-Za-z]{1,2}$/, '').trim();
      }
    }
    if (!out.venue) {
      // Front-cover / host-address fallback (e.g. मु. मुंडीपार (भडंगा), ता. गोरेगांव, जि. गोंदिया)
      const addrLine = lines.find((l) => /(?:मु\.|जि\.)/.test(l) && /[\u0900-\u097F]{2,}/.test(l));
      if (addrLine) {
        out.venue = cleanDevanagariLine(addrLine)
          .replace(/^[०-९0-9\s]+/, '')
          .replace(/,\s*ता\.\s*,/g, ',')
          .replace(/[,\s]+[०-९0-9]+$/, '')
          .trim();
      }
    }
    if (out.venue) out.venue = toMixedHinglish(out.venue);

    // ── CEREMONIES (Handles single-column & side-by-side 2-column OCR rows on Page 2)
    const page2Raw = full.split(/---PAGE2---|(?=वैवाहिक\s*कार्यक्रम)/)[1] || full;
    const page2 = page2Raw.split(/(?:विवाह\s*स्थ[ळलब्ठ]{1,2}|आपले\s*विनीत|दर्शनाभिलाषी)/)[0] || page2Raw;
    const ceremonies = [];
    const seenKeys = new Set();
    const addCeremony = (name, dateText, time) => {
      const cleanName = cleanDevanagariLine(name).replace(/[०-९0-9]{1,2}[\/\-][०-९0-9]{1,2}[\/\-][०-९0-9]{4}.*$/, '').trim();
      const cleanDate = String(dateText || '').replace(/\s+/g, '');
      if (!cleanName || cleanName.length < 3) return;
      const key = cleanName.slice(0, 8) + '|' + cleanDate;
      if (seenKeys.has(key)) return;
      seenKeys.add(key);
      ceremonies.push({
        name: cleanName,
        dateText: cleanDate || out.dateText || '',
        time: cleanDevanagariLine(time || ''),
        venue: out.venue || ''
      });
    };

    // 1. Mandap / Faldan / Bijora / Sangeet block (handles OCR dropping Mandap header and keeping बिजोरा व संगीत संध्या)
    const mandapBlock = page2.match(/(?:मंडप\s*[पुू]जन|फलदान|बिजोरा|संगीत\s*संध्या)[\s\S]{0,120}?([०-९0-9]{1,2}\s*[\/\-]\s*[०-९0-9]{1,2}\s*[\/\-]\s*[०-९0-9]{4})/);
    if (mandapBlock) {
      let titleSlice = mandapBlock[0].split(/(?:रविवार|सोमवार|मंगळवार|बुधवार|गुरुवार|शुक्रवार|शनिवार|दि\.?\s*[०-९0-9])/)[0];
      titleSlice = titleSlice
        .replace(/\([A-Za-z\s]+\)/g, '')
        .replace(/[A-Za-z“"'<>0-9]+/g, '')
        .replace(/\s+ब\s+/g, ' व ')
        .replace(/\s+/g, ' ')
        .trim();
      if (/फलदान/.test(titleSlice) && /बिजोरा|संगीत/.test(titleSlice)) {
        titleSlice = titleSlice.replace(/^.*?(?:मंडप[^\s,]*|फलदान)/, (m) => /मंडप/.test(m) ? m : 'मंडपपुजन, ' + m);
      }
      addCeremony(titleSlice || 'बिजोरा व संगीत संध्या', mandapBlock[1], '');
    }

    // 2. Vivah Muhurat + Haldi
    const vivahBlock = page2.match(/(?:विवाह\s*(?:मुहूर्त|मुहुर्त))([\s\S]{0,160})/);
    if (vivahBlock) {
      const sub = vivahBlock[1];
      const dt = sub.match(/([०-९0-9]{1,2}\s*[\/\-]\s*[०-९0-9]{1,2}\s*[\/\-]\s*[०-९0-9]{4})/);
      const tm = sub.match(/((?:हळदी\s*व\s*)?(?:सायं|सकाळी|दुपारी|रात्री)?\s*[०-९0-9]{1,2}[:।.][०-९0-9]{2})/);
      addCeremony('विवाह मुहूर्त व हळदी', dt ? dt[1] : (out.dateText || ''), tm ? tm[1] : 'सायं ७:५०');
    }

    // 3. Chaumas Bidai / Vidai (prefer morning/last time on row so Vivah's evening time isn't reused)
    const bidaiIdx = page2.search(/(?:चौमास\s*)?(?:बिदाई|विदाई)/);
    if (bidaiIdx !== -1) {
      const tail = page2.slice(bidaiIdx, bidaiIdx + 170);
      const datesInTail = [...tail.matchAll(/([०-९0-9]{1,2}\s*[\/\-]\s*[०-९0-9]{1,2}\s*[\/\-]\s*[०-९0-9]{4})/g)].map((m) => m[1]);
      const bidaiDate = datesInTail.length >= 2 ? datesInTail[datesInTail.length - 1] : (datesInTail[0] || '');
      const morningTm = tail.match(/((?:सकाळी|प्रातः)\s*[०-९0-9]{1,2}[:।.][०-९0-9]{2}(?:\s*वाजता)?)/);
      const allTms = [...tail.matchAll(/((?:सकाळी|सायं|दुपारी)?\s*[०-९0-9]{1,2}[:।.][०-९0-9]{2}(?:\s*वाजता)?)/g)].map((m) => m[1]);
      const bidaiTime = morningTm ? morningTm[1] : (allTms.length >= 2 ? allTms[allTms.length - 1] : 'सकाळी ८:००');
      addCeremony('चौमास बिदाई', bidaiDate, bidaiTime);
    }

    // 4. Reception / Additional ceremonies (strictly inside page2 with word boundaries)
    const page2Lines = page2.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const extraRe = /(?:^|\s)(?:रिसेप्शन|स्वागत\s*समारोह|मेहंदी|मेहेंदी|सगाई|तिलक|वरात|बारात)(?=\s|$|[,.])/;
    for (let i = 0; i < page2Lines.length; i++) {
      if (extraRe.test(page2Lines[i]) && !/(?:---PAGE)/.test(page2Lines[i])) {
        const block = page2Lines[i] + ' ' + (page2Lines[i + 1] || '');
        const dt = block.match(/([०-९0-9]{1,2}\s*[\/\-]\s*[०-९0-9]{1,2}\s*[\/\-]\s*[०-९0-9]{4})/);
        const tm = block.match(/([०-९0-9]{1,2}[:।.][०-९0-9]{2})/);
        addCeremony(page2Lines[i], dt ? dt[1] : '', tm ? tm[1] : '');
      }
    }

    if (ceremonies.length) {
      out.ceremonies = ceremonies;
      const lastC = ceremonies.find((c) => /विवाह/.test(c.name)) || ceremonies[ceremonies.length - 1];
      if (lastC) {
        out.receptionDate = lastC.dateText || out.dateText || '';
        if (lastC.time) out.receptionTime = lastC.time;
        out.receptionVenue = out.venue || '';
      }
    }

    // ── RSVP CONTACTS: scan for 10-digit phone numbers (with optional +91 or space)
    const rsvpContacts = [];
    const phoneRegex = /([A-Za-z\u0900-\u097F][A-Za-z\u0900-\u097F.\s]{2,28}?)\s*(?:[·•:\-\s])\s*(?:\+91[\s\-]*)?([6-9]\d{4}[\s\-]?\d{5})\b/g;
    let pm;
    while ((pm = phoneRegex.exec(full)) !== null) {
      const name = cleanDevanagariLine(pm[1]).replace(/^(?:RSVP|संपर्क|मो\.?)\s*:?\s*/i, '').trim();
      const digits = pm[2].replace(/\D/g, '');
      if (name && name.length >= 3 && digits.length === 10) {
        rsvpContacts.push({ name, phone: `+91 ${digits.slice(0, 5)} ${digits.slice(5)}` });
      }
    }
    if (rsvpContacts.length) out.rsvpContacts = rsvpContacts;

    // ── CLOSING FAMILY: extract valid surnames (ignoring "आणि/ऑणि/समस्त" stop words)
    const stopWords = /^(?:आणि|ऑणि|आणी|समस्त|सर्व|तसेच|आपले|सपरिवार)$/;
    const surnames = [];
    const gSur = (out.groomParents || '').match(/([\u0900-\u097F]{2,15})\s*$/);
    if (gSur && !stopWords.test(gSur[1])) surnames.push(gSur[1]);
    const bSur = (out.brideParents || '').match(/([\u0900-\u097F]{2,15})\s*$/);
    if (bSur && !stopWords.test(bSur[1]) && !surnames.includes(bSur[1])) surnames.push(bSur[1]);
    const samastRe = /(?:आणि\s*|ऑणि\s*)?(?:समस्त\s+)?([\u0900-\u097F]{2,16})\s*(?:परिवार|कुटुंब|फैमिली)/g;
    let sm;
    while ((sm = samastRe.exec(full)) !== null) {
      const cand = sm[1];
      if (cand && !stopWords.test(cand) && !surnames.includes(cand)) {
        surnames.push(cand);
      }
    }
    if (surnames.length >= 2) out.closingFamily = `${surnames[0]} एवं ${surnames[1]} परिवार`;
    else if (surnames.length === 1) out.closingFamily = `समस्त ${surnames[0]} परिवार`;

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

    // 1. Couple names
    const pairRegex = /((?:(?:Mr\.?|Mrs\.?|Ms\.?|Shri|Smt\.?)\s+)?[A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,2})\s+(weds|weding|with|&amp;|&|and)\s+((?:(?:Mr\.?|Mrs\.?|Ms\.?|Shri|Smt\.?)\s+)?[A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,2})/gi;
    const candidates = [];
    let m;
    while ((m = pairRegex.exec(txt)) !== null) {
      const leftRaw = m[1].trim();
      const conn = m[2].toLowerCase();
      const rightRaw = m[3].trim();
      if (hasHonorificOrParentPrefix(leftRaw, txt, m.index) || hasHonorificOrParentPrefix(rightRaw, '', 0)) continue;
      if (/^(?:love|laughter|ceremonies|functions|welcome|joy|family|friends)$/i.test(leftRaw) ||
          /^(?:love|laughter|ceremonies|functions|a|their|your|warm|memories|blessings)$/i.test(rightRaw)) continue;
      const groom = cleanPersonName(leftRaw);
      const bride = cleanPersonName(rightRaw);
      if (!groom || !bride) continue;
      let score = (conn === 'weds' || conn === 'with') ? 50 : ((conn === '&' || conn === '&amp;') ? 20 : 10);
      if (m.index < 180) score += 20;
      candidates.push({ groom, bride, score });
    }
    if (candidates.length) {
      candidates.sort((a, b) => b.score - a.score);
      if (!out.groom) out.groom = candidates[0].groom;
      if (!out.bride) out.bride = candidates[0].bride;
    }

    // 2. Parents ("Son of ..." / "their son ..." / "Daughter of ...")
    const gParM = txt.match(/(?:Son\s+of|S\/o|their\s+son)\s+((?:Mr\.?|Shri)\s+[A-Za-z.\s&]+?(?:Mrs\.?|Smt\.?)\s+[A-Za-z.\s]+?)(?=\s+(?:with|weds|&|and|ceremonies|at|on|[A-Z][a-z]+\s+Daughter|$))/i);
    if (gParM && !out.groomParents) out.groomParents = gParM[1].trim();
    const bParM = txt.match(/(?:Daughter\s+of|D\/o|their\s+daughter)\s+((?:Mr\.?|Shri)\s+[A-Za-z.\s&]+?(?:Mrs\.?|Smt\.?)\s+[A-Za-z.\s]+?)(?=\s+(?:cordially|request|invite|ceremonies|at|on|$))/i);
    if (bParM && !out.brideParents) out.brideParents = bParM[1].trim();

    // 3. Date extraction
    const dateMatch = txt.match(/(?:\b(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)[a-z]*,?\s*)?\b(\d{1,2})(?:st|nd|rd|th)?\s+(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+(\d{4})\b/i);
    if (dateMatch && !out.dateText) {
      out.dateText = `${dateMatch[1]} ${dateMatch[2]} ${dateMatch[3]}`;
    }

    // 4. Venue extraction
    if (!out.venue) {
      const namedVenue = txt.match(/\b([A-Z][A-Za-z0-9' .-]{2,42}\b(?:LAWNS?|PALACE|HOTEL|RESORT|BANQUETS?|MANDAP|GARDENS?|HALL|CLUB|RESIDENCY|MANOR|HAVELI|BHAVAN|COURTYARD))(?:\s*,\s*([A-Z][A-Za-z0-9 ,.-]{2,42}?))?(?=\s+(?:Venue|AM|PM|Functions|\d{1,2}\s*(?:AM|PM)|$))/i);
      if (namedVenue) {
        const base = namedVenue[1].replace(/^(?:at|from|on|the|\d{1,2}(?:st|nd|rd|th)?|DECEMBER|JANUARY|FEBRUARY|MARCH|APRIL|MAY|JUNE|JULY|AUGUST|SEPTEMBER|OCTOBER|NOVEMBER|MONDAY|TUESDAY|WEDNESDAY|THURSDAY|FRIDAY|SATURDAY|SUNDAY|\d{4}|\s)+/i, '').trim();
        const loc = (namedVenue[2] || '').replace(/\s+(?:Venue|Functions|AM|PM)$/i, '').trim();
        out.venue = loc ? `${base}, ${loc}` : base;
      } else {
        const venueMatch = txt.match(/(?:Venue)\s*[:\-]?\s*([A-Za-z0-9 ,.-]{6,55})/i);
        if (venueMatch) out.venue = venueMatch[1].trim();
      }
    }

    // 5. English RSVP contacts (supports space, :, -, middle dot ·, bullet •)
    if (!out.rsvpContacts) {
      const rsvpContacts = [];
      const engPhoneRe = /([A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,2})\s*[·•:\-\s]+\s*(?:\+91[\s\-]*)?([6-9]\d{4}[\s\-]?\d{5})\b/g;
      let ep;
      while ((ep = engPhoneRe.exec(txt)) !== null) {
        const digits = ep[2].replace(/\D/g, '');
        if (digits.length === 10) rsvpContacts.push({ name: ep[1].replace(/\s+/g, ' ').trim(), phone: `+91 ${digits.slice(0, 5)} ${digits.slice(5)}` });
      }
      if (rsvpContacts.length) out.rsvpContacts = rsvpContacts;
    }

    // 6. English Ceremonies (look 1–4 lines ahead of each ceremony heading for its date & time)
    if (!out.ceremonies) {
      const rawLines = String(rawText || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      const engCerRe = /^(?:[\u2022\-*]?\s*)?(Carnival\s*(?:&|and)\s*Haldi|Haldi|Mehendi|Sangeet(?:\s*Night)?|Sakharpuda|Mandap(?:\s*Poojan)?|Band\s*Baja\s*Barat|Baraat|Varmala\s*Ceremony(?:\s*(?:&|and)\s*Reception)?|Reception|Engagement)\b/i;
      const ceremonies = [];
      for (let i = 0; i < rawLines.length; i++) {
        const ln = rawLines[i];
        if (engCerRe.test(ln) && ln.length < 70) {
          const block = rawLines.slice(i, Math.min(rawLines.length, i + 5)).join(' ');
          const dt = block.match(/(\d{1,2})\s+(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+(\d{4})/i);
          const tm = block.match(/(\d{1,2}(?::\d{2})?\s*(?:P\s*M|A\s*M|PM|AM)(?:\s*onwards)?)/i);
          const timeClean = tm ? tm[1].replace(/P\s*M/i, 'PM').replace(/A\s*M/i, 'AM') : '';
          const dateClean = dt ? `${dt[1]} ${dt[2]} ${dt[3]}` : (out.dateText || '');
          const nameClean = ln.replace(/\s+/g, ' ').trim();
          if (!ceremonies.some((c) => c.name.toLowerCase() === nameClean.toLowerCase())) {
            ceremonies.push({ name: nameClean, dateText: dateClean, time: timeClean, venue: out.venue || '' });
          }
        }
      }
      if (ceremonies.length) {
        out.ceremonies = ceremonies;
        const rec = ceremonies.find((c) => /Reception|Varmala/i.test(c.name)) || ceremonies[ceremonies.length - 1];
        if (rec) {
          out.receptionDate = rec.dateText || out.dateText || '';
          if (rec.time) out.receptionTime = rec.time;
          out.receptionVenue = out.venue || '';
        }
      }
    }

    // 7. Closing family fallback
    if (!out.closingFamily && out.groom && out.bride) {
      const famM = txt.match(/The\s+([A-Za-z]+\s*(?:&|and)\s*[A-Za-z]+\s+Families)/i);
      if (famM) out.closingFamily = `The ${famM[1]}`;
      else {
        const gLast = out.groom.trim().split(/\s+/).pop();
        const bLast = out.bride.trim().split(/\s+/).pop();
        if (out.groom.includes(' ') && out.bride.includes(' ') && gLast && bLast) {
          out.closingFamily = `The ${gLast} & ${bLast} Families`;
        }
      }
    }

    return out;
  }

  function toMixedHinglish(text) {
    let s = String(text || '');
    if (!s || !/[\u0900-\u097F]/.test(s)) return s;
    const rules = [
      // Green Land Lawns — covers all Marathi/Hindi vowel variants on 'ल' (ॅ U+0945, ँ U+0901, ं U+0902, े U+0947, ै U+0948)
      [/(?:ग्रीन|चीन)\s*ल[\u0945\u0901\u0902\u0947\u0948](?:न्)?ड\s*ल[ॉा]न्स/g, 'Green Land Lawns'],
      [/(?:ग्रीन|चीन)\s*ल[\u0945\u0901\u0902\u0947\u0948](?:न्)?ड\s*ल[ॉा]न/g, 'Green Land Lawn'],
      [/जालाराम\s*ल[ॉा]न्स/g, 'Jalaram Lawns'],
      [/फतेह\s*प्रकाश\s*प[ॅै]लेस/g, 'Fateh Prakash Palace'],
      [/बालाघाट\s*रोड/g, 'Balaghat Road'],
      [/ल[ॉा]न्स|लॉन्ज|लान्स/g, 'Lawns'],
      [/ल[ॉा]न\b/g, 'Lawn'],
      [/प[ॅै]लेस|पैलेस/g, 'Palace'],
      [/ह[ॉो]टेल/g, 'Hotel'],
      [/रिस[ॉो]र्ट/g, 'Resort'],
      [/ब[ँं]क्वेट|बैंक्वेट/g, 'Banquet'],
      [/गार्डन/g, 'Garden'],
      [/रोड/g, 'Road'],
      [/ह[ॉा]ल/g, 'Hall'],
      [/स्टेशन/g, 'Station'],
      [/कॉम्प्लेक्स/g, 'Complex'],
      [/गोंदिया|मोदिया|गोंडिया/g, 'Gondia'],
      [/गोरेगांव|गोरेगाँव/g, 'Goregaon'],
      [/नागपूर|नागपुर/g, 'Nagpur'],
      [/उदयपुर/g, 'Udaipur'],
      [/रायपुर/g, 'Raipur'],
      [/बालाघाट/g, 'Balaghat'],
      [/पुणे/g, 'Pune'],
      [/मुंबई/g, 'Mumbai'],
      [/इंदौर/g, 'Indore'],
      [/भोपाल/g, 'Bhopal'],
      [/जयपुर/g, 'Jaipur'],
      [/दिल्ली/g, 'Delhi'],
      [/रिसेप्शन/g, 'Reception'],
      [/कार्निवल/g, 'Carnival'],
      [/पार्टी/g, 'Party'],
      [/डीजे/g, 'DJ']
    ];
    for (const [rx, en] of rules) s = s.replace(rx, en);
    return s.replace(/\s+/g, ' ').replace(/\s*,\s*/g, ', ').trim();
  }

  function parseInviteDate(dateText) {
    if (!dateText) return null;
    const ascii = String(dateText).replace(/[०-९]/g, (d) => '०१२३४५६७८९'.indexOf(d)).trim();
    const slash = ascii.match(/(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{4})/);
    if (slash) return new Date(Number(slash[3]), Number(slash[2]) - 1, Number(slash[1]), 11, 0, 0);
    const months = {
      jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11,
      'जनवरी': 0, 'फ़रवरी': 1, 'फरवरी': 1, 'मार्च': 2, 'अप्रैल': 3, 'मई': 4, 'जून': 5,
      'जुलाई': 6, 'अगस्त': 7, 'सितंबर': 8, 'अक्टूबर': 9, 'नवंबर': 10, 'नवम्बर': 10, 'दिसंबर': 11
    };
    const eng = ascii.match(/(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z\u0900-\u097F]{2,12})\s+(\d{4})/i);
    if (eng) {
      const rawMon = eng[2].toLowerCase();
      const mo = months[rawMon] ?? months[rawMon.slice(0, 3)];
      if (mo !== undefined) return new Date(Number(eng[3]), mo, Number(eng[1]), 11, 0, 0);
    }
    return null;
  }

  function formatInviteDateLong(d, isHindi) {
    if (!d || isNaN(d.getTime())) return '';
    if (isHindi) {
      const dHi = ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'];
      const mHi = ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'];
      return `${dHi[d.getDay()]}, ${d.getDate()} ${mHi[d.getMonth()]} ${d.getFullYear()}`;
    }
    const dEn = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const mEn = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const n = d.getDate();
    const ord = n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th');
    return `${dEn[d.getDay()]}, ${ord} ${mEn[d.getMonth()]} ${d.getFullYear()}`;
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
    toMixedHinglish,
    parseInviteDate,
    formatInviteDateLong,
    isHindiInvite,
    ensureHindiFonts,
    async getAuthIdToken() {
      const fb = await getFb();
      await authInFlight;
      if (!fb?.auth?.currentUser) return null;
      return fb.auth.currentUser.getIdToken().catch(() => null);
    },
    async waitForInviteSync(inviteId) {
      const p = inviteWriteMap.get(inviteId);
      if (p) await p.catch(() => null);
    }
  };
})(window);
