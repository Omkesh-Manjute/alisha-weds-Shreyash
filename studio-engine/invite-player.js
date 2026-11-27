/**
 * Royal E-Invites — Shared 20-Theme Interactive Invitation Player
 * Renders a standalone full-screen / mobile-framed invitation for `window.INVITE_THEME_ID`.
 */
(function () {
  'use strict';

  const data = window.STUDIO_ENGINE_DATA;
  if (!data) return;
  const { DEMO, THEMES } = data;

  const saasQs = new URLSearchParams(window.location.search);
  const inviteParam = saasQs.get('invite') || saasQs.get('preview') || '';
  const customInvite = window.__ROYAL_SERVER_INVITE__ || (inviteParam && window.ROYAL_SAAS ? window.ROYAL_SAAS.getInviteById(inviteParam) : null);
  const isPreviewMode = saasQs.has('preview') || (customInvite && !customInvite.paid);

  function applyCustomInviteToDemo(inv) {
    if (!inv) return;
    const saas = window.ROYAL_SAAS;
    DEMO.groom = inv.groom || DEMO.groom;
    DEMO.bride = inv.bride || DEMO.bride;
    DEMO.groomParents = inv.groomParents || '';
    DEMO.brideParents = inv.brideParents || '';
    DEMO.isHindi = Boolean(saas?.isHindiInvite(inv));
    if (DEMO.isHindi) {
      saas.ensureHindiFonts();
      document.documentElement.lang = 'hi';
    }
    const parsed = saas?.parseInviteDate?.(inv.dateText);
    if (inv.dateText) {
      DEMO.fullDate = (parsed && saas?.formatInviteDateLong?.(parsed, DEMO.isHindi)) || inv.dateText;
      if (parsed) {
        const mNames = DEMO.isHindi
          ? ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर']
          : ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
        const dNames = DEMO.isHindi
          ? ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार']
          : ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        DEMO.weekday = dNames[parsed.getDay()];
        DEMO.dayNum = String(parsed.getDate());
        DEMO.month = mNames[parsed.getMonth()];
        DEMO.year = String(parsed.getFullYear());
        DEMO._parsedMs = parsed.getTime();
      } else {
        DEMO.dayNum = '';
        DEMO.month = inv.dateText;
        DEMO.year = '';
      }
    }
    if (inv.venue) {
      const mixedVenue = saas?.toMixedHinglish ? saas.toMixedHinglish(inv.venue) : inv.venue;
      DEMO.venueName = mixedVenue.split(',')[0].trim() || mixedVenue;
      DEMO.venueAddress = mixedVenue;
      DEMO.venuePhotoUrl = inv.venuePhotoUrl || '';
      DEMO.hideVenuePhoto = !inv.venuePhotoUrl && !/jalaram|fateh\s*prakash/i.test(mixedVenue);
      DEMO.mapsUrl = `https://maps.google.com/?q=${encodeURIComponent(mixedVenue)}`;
      DEMO.mapsEmbedUrl = `https://www.google.com/maps?q=${encodeURIComponent(mixedVenue)}&output=embed`;
    }
    DEMO.hasCustomStory = Array.isArray(inv.preWeddingPhotos) && inv.preWeddingPhotos.length > 0;
    DEMO.hideDefaultStory = true;
    if (DEMO.hasCustomStory) {
      DEMO.story = inv.preWeddingPhotos.slice(0, 10).map((url, idx) => ({
        title: `Moment ${idx + 1}`,
        sub: `${DEMO.groom} & ${DEMO.bride}`,
        image: url,
        grad: '#3b0a14',
        objectPos: 'object-center'
      }));
    }
    if (inv.receptionTime) DEMO.muhurat = (DEMO.isHindi ? 'मुहूर्त: ' : 'Muhurat: ') + inv.receptionTime;
    if (inv.closingFamily) {
      DEMO.closing = (DEMO.isHindi ? 'सस्नेह, ' : 'With love, ') + inv.closingFamily;
    } else if (inv.groom && inv.bride) {
      DEMO.closing = DEMO.isHindi ? `सस्नेह, ${inv.groom} एवं ${inv.bride} परिवार` : `With love, the ${inv.groom.split(' ').pop()} & ${inv.bride.split(' ').pop()} families`;
    }
    if (inv.receptionDate || inv.venue) {
      const rParsed = saas?.parseInviteDate?.(inv.receptionDate || inv.dateText);
      DEMO.reception = {
        date: (rParsed && saas?.formatInviteDateLong?.(rParsed, DEMO.isHindi)) || inv.receptionDate || DEMO.fullDate,
        time: `${inv.receptionTime || '7:00 PM onwards'} • ${DEMO.isHindi ? 'स्नेहभोज एवं समारोह' : 'Dinner & celebration'}`,
        place: inv.receptionVenue || inv.venue || DEMO.venueName,
        dressCode: inv.receptionDresscode || (DEMO.isHindi ? 'पारंपरिक भारतीय परिधान' : 'Festive Indian Attire')
      };
    }
    if (Array.isArray(inv.ceremonies) && inv.ceremonies.length) {
      const fImgs = ['../assets/functions/func-mata.jpg', '../assets/functions/func-haldi.jpg', '../assets/functions/func-mehendi.jpg', '../assets/functions/func-sangeet.jpg', '../assets/functions/func-ghat.jpg', '../assets/functions/func-pheras.jpg'];
      const fCols = ['#d8c7a3', '#eab308', '#65a30d', '#a855f7', '#ea580c', '#991b1b'];
      DEMO.functions = inv.ceremonies.map((c, idx) => {
        const tmpl = DEMO.functions[idx % DEMO.functions.length] || DEMO.functions[0];
        const cp = saas?.parseInviteDate?.(c.dateText);
        const dtStr = (cp && saas?.formatInviteDateLong?.(cp, DEMO.isHindi)) || c.dateText || DEMO.fullDate;
        return {
          id: 'c-' + idx,
          dayIdx: Math.min(2, idx),
          dayLabel: dtStr,
          name: c.name,
          date: dtStr,
          time: c.time || (DEMO.isHindi ? 'शुभ वेला' : '11:00 AM'),
          place: c.venue || inv.venue || DEMO.venueName,
          dress: c.dresscode || (DEMO.isHindi ? 'पारंपरिक परिधान' : 'Festive Indian Attire'),
          color: fCols[idx % fCols.length],
          bg: tmpl.bg,
          image: fImgs[idx % fImgs.length],
          objectPos: 'object-center',
          iconSvg: tmpl.iconSvg
        };
      });
    }
    document.title = `${DEMO.groom} & ${DEMO.bride} — Royal E-Invites`;
  }

  if (customInvite) {
    applyCustomInviteToDemo(customInvite);
  } else if (inviteParam && window.ROYAL_SAAS?.fetchInviteByIdAsync) {
    window.ROYAL_SAAS.fetchInviteByIdAsync(inviteParam).then((inv) => {
      if (inv) {
        applyCustomInviteToDemo(inv);
        if (typeof renderInvite === 'function') renderInvite(activeTheme);
      }
    });
  }

  if (isPreviewMode) {
    const addWm = () => {
      if (document.getElementById('draft-watermark') || document.body.classList.contains('reel-mode')) return;
      const wm = document.createElement('div');
      wm.id = 'draft-watermark';
      wm.style.cssText = 'position:fixed;top:52px;left:50%;transform:translateX(-50%);z-index:9999;padding:6px 14px;border-radius:9999px;background:rgba(59,10,20,0.92);border:1px solid #f6d992;color:#f6d992;font-size:10px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;pointer-events:none;white-space:nowrap;box-shadow:0 6px 18px rgba(0,0,0,0.28);';
      wm.textContent = 'Draft Preview • Pay to Unlock Link';
      document.body.appendChild(wm);
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addWm);
    else addWm();
  }

  const themeId = String(window.INVITE_THEME_ID || '01').padStart(2, '0');
  const activeTheme = THEMES.find((t) => t.id === themeId) || THEMES[0];

  /* -------------------------------------------------------------------
   * SVG UI ICONS (No raw emojis)
   * ------------------------------------------------------------------- */
  const UI_ICONS = {
    hourglass: '<svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M5 3h14M5 21h14M7 3v4.5a5 5 0 0 0 2.2 4.15L12 13.5l2.8-1.85A5 5 0 0 0 17 7.5V3M7 21v-4.5a5 5 0 0 1 2.2-4.15L12 10.5l2.8 1.85A5 5 0 0 1 17 16.5V21" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    champagne: '<svg class="w-7 h-7 mx-auto" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M8 3h4l-.6 6a2.4 2.4 0 0 1-2.4 2.2A2.4 2.4 0 0 1 6.6 9L6 3h2zm1 8.2V20m-2.5 0h5" stroke-linecap="round" stroke-linejoin="round"/><path d="M14 4l3.5-1 .8 5.5a2.3 2.3 0 0 1-1.9 2.6 2.3 2.3 0 0 1-2.6-1.8L14 4zm2.6 7l1.9 8.5m-2.3.5l4.6-1" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    sparkles: '<svg class="w-8 h-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M12 3l1.7 4.8L18.5 9.5l-4.8 1.7L12 16l-1.7-4.8L5.5 9.5l4.8-1.7L12 3z" stroke-linejoin="round"/><path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15z" stroke-linejoin="round"/></svg>'
  };

  /* -------------------------------------------------------------------
   * TOAST & CLIPBOARD
   * ------------------------------------------------------------------- */
  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById('studio-toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2500);
  }

  async function copyToClipboard(text) {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        showToast('Address copied to clipboard');
        return;
      }
      throw new Error('Clipboard unavailable');
    } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        showToast('Address copied to clipboard');
      } catch (err) {
        showToast(text);
      }
      document.body.removeChild(ta);
    }
  }

  /* -------------------------------------------------------------------
   * YOUTUBE MUSIC PLAYER (CUSTOMIZABLE PER INVITE) + RAGA FALLBACK
   * ------------------------------------------------------------------- */
  const YT_VIDEO_ID = window.INVITE_DEFAULT_MUSIC_ID || ((customInvite && customInvite.musicYoutubeId) ? customInvite.musicYoutubeId : 'qbgXpKVZVnE');
  const isFileProtocol = window.location.protocol === 'file:';

  const FallbackSynthAudio = {
    ctx: null,
    master: null,
    playing: false,
    timer: null,
    step: 0,
    notes: [261.63, 293.66, 329.63, 369.99, 392.00, 440.00, 493.88, 523.25],
    phrase: [0, 2, 4, 5, 4, 2, 3, 2, 1, 0, 2, 4, 6, 7, 6, 4],
    start() {
      try {
        if (!this.ctx) {
          const AudioCtx = window.AudioContext || window.webkitAudioContext;
          this.ctx = new AudioCtx();
          this.master = this.ctx.createGain();
          this.master.gain.value = 0.0001;
          this.master.connect(this.ctx.destination);
        }
        if (this.ctx.state === 'suspended') this.ctx.resume();
        if (this.playing) return;
        this.playing = true;
        this.master.gain.cancelScheduledValues(this.ctx.currentTime);
        this.master.gain.exponentialRampToValueAtTime(0.08, this.ctx.currentTime + 1.0);
        this.loop();
      } catch (e) {}
    },
    loop() {
      if (!this.playing || !this.ctx) return;
      const now = this.ctx.currentTime;
      const freq = this.notes[this.phrase[this.step % this.phrase.length]];
      this.step++;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.35, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.45);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + 1.5);
      this.timer = setTimeout(() => this.loop(), 680);
    },
    stop() {
      this.playing = false;
      clearTimeout(this.timer);
      if (this.ctx && this.master) {
        this.master.gain.cancelScheduledValues(this.ctx.currentTime);
        this.master.gain.linearRampToValueAtTime(0.0001, this.ctx.currentTime + 0.35);
      }
    }
  };

  const WeddingAudio = {
    player: null,
    isReady: false,
    playing: false,
    pendingPlay: false,
    hasError: false,
    verifyTimer: null,
    apiLoaded: false,

    initYouTube(skipLoad) {
      if (skipLoad || this.apiLoaded) return;
      this.apiLoaded = true;
      const prevReady = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        if (typeof prevReady === 'function') {
          try { prevReady(); } catch (e) {}
        }
        this.onAPIReady();
      };
      if (typeof YT !== 'undefined' && YT.Player) {
        this.onAPIReady();
        return;
      }
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.onerror = () => { this.hasError = true; };
      document.head.appendChild(tag);
    },

    onAPIReady() {
      if (typeof YT === 'undefined' || !YT.Player || this.player) return;
      const playerVars = {
        autoplay: 0,
        controls: 0,
        disablekb: 1,
        loop: 1,
        playlist: YT_VIDEO_ID,
        playsinline: 1,
        rel: 0,
        modestbranding: 1,
        enablejsapi: 1
      };
      if (!isFileProtocol && window.location.origin && window.location.origin !== 'null') {
        playerVars.origin = window.location.origin;
      }
      this.player = new YT.Player('sim-yt-player', {
        height: '220',
        width: '220',
        videoId: YT_VIDEO_ID,
        playerVars,
        events: {
          onReady: () => {
            this.isReady = true;
            try {
              this.player.setVolume(75);
              if (this.pendingPlay) {
                this.pendingPlay = false;
                this.start(true);
              }
            } catch (e) {}
          },
          onError: () => {
            this.hasError = true;
            this.pendingPlay = false;
            clearTimeout(this.verifyTimer);
            if (this.playing) FallbackSynthAudio.start();
          },
          onStateChange: (event) => {
            if (event.data === YT.PlayerState.PLAYING) {
              clearTimeout(this.verifyTimer);
              this.hasError = false;
              this.playing = true;
              FallbackSynthAudio.stop();
              this.updateUI();
            } else if (event.data === YT.PlayerState.PAUSED) {
              clearTimeout(this.verifyTimer);
              this.playing = false;
              this.updateUI();
            } else if (event.data === YT.PlayerState.ENDED) {
              try {
                this.player.seekTo(0);
                this.player.playVideo();
              } catch (e) {}
            }
          }
        }
      });
    },

    start(fromUserGesture) {
      if (this.hasError) {
        this.playing = true;
        FallbackSynthAudio.start();
        this.updateUI();
        return;
      }
      if (!this.isReady || !this.player) {
        this.pendingPlay = true;
        this.playing = true;
        this.updateUI();
        return;
      }
      try {
        this.player.unMute();
        this.player.setVolume(75);
        this.player.playVideo();
        this.playing = true;
        this.updateUI();
        clearTimeout(this.verifyTimer);
        this.verifyTimer = setTimeout(() => {
          if (!this.player || typeof this.player.getPlayerState !== 'function') return;
          const st = this.player.getPlayerState();
          if (st !== YT.PlayerState.PLAYING && st !== YT.PlayerState.BUFFERING) {
            if (fromUserGesture) FallbackSynthAudio.start();
          }
        }, 2000);
      } catch (e) {
        this.playing = true;
        FallbackSynthAudio.start();
        this.updateUI();
      }
    },

    stop() {
      this.pendingPlay = false;
      this.playing = false;
      clearTimeout(this.verifyTimer);
      FallbackSynthAudio.stop();
      if (this.isReady && this.player) {
        try { this.player.pauseVideo(); } catch (e) {}
      }
      this.updateUI();
    },

    toggle() {
      if (this.playing) {
        this.stop();
        showToast('Music paused');
      } else {
        this.start(true);
        showToast('Playing wedding song...');
      }
    },

    updateUI() {
      const lbl = document.getElementById('sim-sound-label');
      if (lbl) lbl.textContent = this.playing ? 'Sound On' : 'Sound Off';
    }
  };

  /* -------------------------------------------------------------------
   * BUILD SHELL DOM
   * ------------------------------------------------------------------- */
  const inIframe = window.self !== window.top;
  const qs = new URLSearchParams(window.location.search);
  const isThumbMode = qs.get('thumb') === '1';
  const isReelMode = qs.get('reel') === '1';
  if (isThumbMode) document.body.classList.add('thumb-mode');
  if (isReelMode) document.body.classList.add('reel-mode');
  document.body.innerHTML = `
    <svg width="0" height="0" style="position:absolute;overflow:hidden" aria-hidden="true">
      <defs>
        <symbol id="ganesh-icon" viewBox="0 0 100 100">
          <path d="M50 8 C46.5 12 46.5 16 50 18.5 C53.5 16 53.5 12 50 8 Z" fill="currentColor"/>
          <path d="M40 22 C43 18.5 57 18.5 60 22 C57 24.5 43 24.5 40 22 Z" fill="currentColor"/>
          <path d="M35 28 C40 23.5 60 23.5 65 28 C61 31 39 31 35 28 Z" fill="currentColor"/>
          <path d="M31 35 C38 30 62 30 69 35 C65 37.5 35 37.5 31 35 Z" fill="currentColor"/>
          <path d="M31 40 C19 36 11 42 13 54 C14.5 62 21 67 27 65 C22 61 21 53 27 48 C29 46 31 43 31 40 Z" fill="currentColor"/>
          <path d="M69 40 C81 36 89 42 87 54 C85.5 62 79 67 73 65 C78 61 79 53 73 48 C71 46 69 43 69 40 Z" fill="currentColor"/>
          <path d="M35 39 C41 36 59 36 65 39 C68 43 67 51 62 56 C57 61 52 66 53 73 C54 78 58 80 62 78 C66 76 67 71 64 68 C61.5 66 58.5 68 59.5 71 C56 72 56 66 60 64 C66 61 73 66 72 75 C71 84 61 90 51 88 C41 86 38 77 41 67 C43 61 45 58 43 54 C38 51 33 46 35 39 Z" fill="currentColor"/>
          <path d="M44 43 Q50 40.5 56 43" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round" fill="none" opacity="0.85"/>
          <circle cx="50" cy="48.5" r="1.5" fill="#ffffff" opacity="0.9"/>
          <path d="M39 51.5 Q42.5 54 46 51.5" stroke="#ffffff" stroke-width="1.7" stroke-linecap="round" fill="none"/>
          <path d="M54 51.5 Q57.5 54 61 51.5" stroke="#ffffff" stroke-width="1.7" stroke-linecap="round" fill="none"/>
        </symbol>
      </defs>
    </svg>
    <div id="sim-yt-wrap" aria-hidden="true"><div id="sim-yt-player"></div></div>
    <div id="studio-toast" role="status" aria-live="polite"></div>
    <div class="invite-viewport" style="background:radial-gradient(circle at 50% 25%, ${activeTheme.bg2}, #1b0b10);">
      <div id="phone-screen" class="invite-shell">
        <div class="invite-controls">
          <div class="invite-controls-group">
            ${inIframe ? '' : `
              <a href="https://royal-einvites.vercel.app/" class="ctrl-pill" title="Open Royal E-Invites">
                <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M15 18l-6-6 6-6" stroke-linecap="round" stroke-linejoin="round"/></svg>
                <span>Catalog</span>
              </a>
            `}
          </div>
          <div class="invite-controls-group">
            <button id="sim-replay" type="button" class="ctrl-pill" title="Replay Opening Animation" aria-label="Replay Opening Animation">
              <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8m0-5v5h5" stroke-linecap="round" stroke-linejoin="round"/></svg>
              <span>Replay</span>
            </button>
            <button id="sim-sound" type="button" class="ctrl-pill" title="Toggle Wedding Melody" aria-label="Toggle Wedding Melody">
              <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>
              <span id="sim-sound-label">Sound Off</span>
            </button>
          </div>
        </div>
        <canvas id="phone-fx-canvas"></canvas>
        <div id="phone-ambient" class="phone-ambient"></div>
        <div id="opening-stage"></div>
        <div id="phone-scroll" class="locked"></div>
      </div>
    </div>
  `;

  /* -------------------------------------------------------------------
   * PETALS & CONFETTI BURST ENGINE
   * ------------------------------------------------------------------- */
  const fxCanvas = document.getElementById('phone-fx-canvas');
  const fxCtx = fxCanvas.getContext('2d');
  const phoneScreen = document.getElementById('phone-screen');
  const phoneAmbient = document.getElementById('phone-ambient');
  const openingStage = document.getElementById('opening-stage');
  const phoneScroll = document.getElementById('phone-scroll');

  let fxParticles = [];
  let fxRaf = null;
  let countdownInterval = null;
  let openingTimers = [];

  function resizePhoneFx() {
    fxCanvas.width = phoneScreen.clientWidth || 390;
    fxCanvas.height = phoneScreen.clientHeight || 760;
  }

  function burstPhoneFx(theme, count = 48) {
    resizePhoneFx();
    const cx = fxCanvas.width / 2;
    const cy = fxCanvas.height * 0.42;
    const colors = [theme.accent, theme.lightGold, theme.gold, '#ffffff', theme.main];
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 1.4 + Math.random() * 4.5;
      fxParticles.push({
        x: cx + (Math.random() - 0.5) * 60,
        y: cy + (Math.random() - 0.5) * 40,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 2.2,
        g: 0.055 + Math.random() * 0.03,
        sz: 4 + Math.random() * 5,
        rot: Math.random() * 6.28,
        vr: (Math.random() - 0.5) * 0.16,
        col: colors[Math.floor(Math.random() * colors.length)],
        life: 0,
        max: 95 + Math.random() * 45,
        rect: Math.random() > 0.5
      });
    }
    if (!fxRaf) tickPhoneFx();
  }

  function tickPhoneFx() {
    fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
    for (let i = fxParticles.length - 1; i >= 0; i--) {
      const p = fxParticles[i];
      p.life++;
      p.vy += p.g;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vr;
      const alpha = Math.max(0, 1 - p.life / p.max);
      fxCtx.save();
      fxCtx.globalAlpha = alpha;
      fxCtx.translate(p.x, p.y);
      fxCtx.rotate(p.rot);
      fxCtx.fillStyle = p.col;
      if (p.rect) fxCtx.fillRect(-p.sz / 2, -p.sz / 3, p.sz, p.sz * 0.65);
      else {
        fxCtx.beginPath();
        fxCtx.ellipse(0, 0, p.sz, p.sz * 0.55, 0, 0, Math.PI * 2);
        fxCtx.fill();
      }
      fxCtx.restore();
      if (p.life >= p.max || p.y > fxCanvas.height + 20) fxParticles.splice(i, 1);
    }
    if (fxParticles.length > 0) fxRaf = requestAnimationFrame(tickPhoneFx);
    else fxRaf = null;
  }

  function clearTimers() {
    openingTimers.forEach((t) => clearTimeout(t));
    openingTimers = [];
    clearInterval(countdownInterval);
  }

  /* -------------------------------------------------------------------
   * BUILD OPENING STAGE
   * ------------------------------------------------------------------- */
  function buildOpeningHTML(t) {
    const useDarkOpening = t.darkTheme || ['shagun-box', 'moonrise', 'theatre-curtains', 'shatter-glass', 'gold-iris', 'oyster-pearl', 'glass-cloche'].includes(t.openingType);
    const bgStyle = useDarkOpening
      ? `radial-gradient(circle at 50% 42%, ${t.main} 0%, ${t.dark} 78%)`
      : `radial-gradient(circle at 50% 42%, ${t.bg1} 0%, ${t.soft} 75%)`;

    const hintTextColor = useDarkOpening ? t.lightGold : t.main;

    const innerCard = `
      <div class="w-48 h-64 rounded-t-full rounded-b-2xl flex flex-col items-center justify-center p-4 text-center shadow-xl border-2"
           style="background:${t.darkTheme ? '#181415' : '#fffdf9'}; border-color:${t.gold};">
        <svg class="w-10 h-10 mb-2" style="color:${t.gold}"><use href="#ganesh-icon"></use></svg>
        <p style="font-family:${t.hFont}; color:${t.darkTheme ? t.lightGold : t.main};" class="text-lg italic tracking-wide">Shubh Vivaah</p>
        <p class="text-[8px] tracking-[0.25em] uppercase mt-1 opacity-75" style="color:${t.gold};">You Are Invited</p>
      </div>
    `;

    let visual = '';
    switch (t.openingType) {
      case 'rose-gate':
        visual = `
          <div class="relative w-60 h-80 flex items-center justify-center">
            <div class="absolute inset-2 rounded-t-[120px] rounded-b-xl flex flex-col items-center justify-center shadow-inner" style="background:radial-gradient(circle,#fff9f5,${t.soft}); border:2px solid ${t.gold};">
              <svg class="w-11 h-11 mb-2" style="color:${t.gold}"><use href="#ganesh-icon"></use></svg>
              <p style="font-family:${t.hFont}; color:${t.main};" class="text-lg italic">Shubh Vivaah</p>
            </div>
            <div class="gate-door-l absolute left-2 top-2 bottom-2 w-[calc(50%-8px)] rounded-tl-[118px] rounded-bl-lg border-r border-yellow-200/40 shadow-lg flex items-center justify-end pr-2"
                 style="background:linear-gradient(145deg,${t.main},${t.dark});">
              <span class="w-2.5 h-2.5 rounded-full" style="background:${t.lightGold}"></span>
            </div>
            <div class="gate-door-r absolute right-2 top-2 bottom-2 w-[calc(50%-8px)] rounded-tr-[118px] rounded-br-lg border-l border-yellow-200/40 shadow-lg flex items-center justify-start pl-2"
                 style="background:linear-gradient(215deg,${t.main},${t.dark});">
              <span class="w-2.5 h-2.5 rounded-full" style="background:${t.lightGold}"></span>
            </div>
            <svg class="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 240 320">
              <path d="M12 310 V120 A108 108 0 0 1 228 120 V310" fill="none" stroke="${t.gold}" stroke-width="4"/>
              ${[20,45,75,110,145,175,205,220].map((x,i)=>`<circle cx="${x}" cy="${i<4?115-i*28:32+(i-4)*28}" r="11" fill="${i%2?t.accent:'#f7d6dc'}" stroke="#fff" stroke-width="1"/>`).join('')}
            </svg>
            <div class="open-medallion relative z-20 w-14 h-14 rounded-full flex items-center justify-center shadow-lg border-2 transition-opacity duration-500" style="background:${t.bg1}; border-color:${t.gold};">
              <svg class="w-8 h-8" style="color:${t.main}"><use href="#ganesh-icon"></use></svg>
            </div>
          </div>`;
        break;

      case 'jharokha':
        visual = `
          <div class="relative w-60 h-80 flex items-center justify-center">
            <div class="absolute inset-2 rounded-t-[120px] rounded-b-lg flex flex-col items-center justify-center" style="background:radial-gradient(circle,#fff9e6,${t.lightGold}); border:3px solid ${t.gold};">
              <svg class="w-11 h-11 mb-2" style="color:${t.main}"><use href="#ganesh-icon"></use></svg>
              <p style="font-family:${t.hFont}; color:${t.dark};" class="text-lg font-semibold">Shubh Vivaah</p>
            </div>
            <div class="gate-door-l absolute left-2 top-2 bottom-4 w-[calc(50%-8px)] rounded-tl-[116px] shadow-lg"
                 style="background:repeating-linear-gradient(45deg,${t.main} 0 8px,${t.dark} 8px 10px); border:2px solid ${t.gold};"></div>
            <div class="gate-door-r absolute right-2 top-2 bottom-4 w-[calc(50%-8px)] rounded-tr-[116px] shadow-lg"
                 style="background:repeating-linear-gradient(-45deg,${t.main} 0 8px,${t.dark} 8px 10px); border:2px solid ${t.gold};"></div>
            <div class="open-medallion relative z-20 w-14 h-14 rounded-full flex items-center justify-center shadow-lg border-2" style="background:#fffdf7; border-color:${t.gold};">
              <svg class="w-8 h-8" style="color:${t.main}"><use href="#ganesh-icon"></use></svg>
            </div>
            <div class="absolute bottom-0 inset-x-0 h-5 rounded-full flex items-center justify-around px-2 shadow-md" style="background:${t.gold};">
              ${Array(9).fill(0).map((_,i)=>`<span class="w-3.5 h-3.5 rounded-full ${i%2?'bg-white':'bg-rose-400'} border border-yellow-100 -mt-3 shadow"></span>`).join('')}
            </div>
          </div>`;
        break;

      case 'lotus-bloom':
        visual = `
          <div class="relative w-64 h-72 flex flex-col items-center justify-center">
            <div class="absolute bottom-8 w-56 h-20 rounded-full opacity-55" style="background:radial-gradient(circle,${t.accent},transparent 70%);"></div>
            <div class="relative w-44 h-44 flex items-end justify-center">
              <div class="absolute bottom-6 w-20 h-20 rounded-full flex items-center justify-center z-10 shadow-lg" style="background:radial-gradient(circle,#fff7d6,${t.lightGold});">
                <svg class="w-11 h-11" style="color:${t.main}"><use href="#ganesh-icon"></use></svg>
              </div>
              ${[-68,-48,-28,-10,10,28,48,68].map((ang,i)=>`
                <div class="lotus-petal absolute bottom-4 w-12 h-32 rounded-t-full rounded-b-xl border border-white/60 shadow-md z-20"
                     style="--ang:${ang}deg; background:linear-gradient(180deg,${i%2?t.accent:'#f7c7dc'} 0%,#ffffff 100%);"></div>
              `).join('')}
            </div>
            <p class="mt-4 text-xl italic" style="font-family:${t.hFont}; color:${t.main};">Shubh Vivaah</p>
            <p class="text-[9px] tracking-[0.22em] uppercase mt-0.5" style="color:${t.gold};">You Are Invited</p>
          </div>`;
        break;

      case 'genda-curtain':
        visual = `
          <div class="relative w-72 h-80 flex items-center justify-center overflow-hidden rounded-2xl">
            ${innerCard}
            <div class="absolute top-0 inset-x-0 h-6 z-30 flex justify-around items-center" style="background:linear-gradient(90deg,#1b5e20,#2e7d32,#1b5e20); border-bottom:2px solid ${t.gold};">
              ${Array(10).fill(0).map(()=>`<span class="w-3 h-4 rounded-b-full bg-green-700 border border-yellow-300/50"></span>`).join('')}
            </div>
            <div class="absolute inset-0 top-5 z-20 flex justify-between px-1 pointer-events-none">
              ${Array(12).fill(0).map((_,i)=>`
                <div class="genda-str ${i<6?'genda-left':'genda-right'} flex flex-col items-center gap-1" style="transition-delay:${Math.abs(5.5-i)*50}ms">
                  ${Array(14).fill(0).map((_,j)=>`<span class="w-4 h-4 rounded-full shadow-sm" style="background:${(i+j)%2?'#f59e0b':'#ea580c'}; border:1px solid #fde68a;"></span>`).join('')}
                </div>
              `).join('')}
            </div>
          </div>`;
        break;

      case 'shagun-box':
        visual = `
          <div class="relative w-64 h-72 flex items-center justify-center">
            <div class="shagun-card absolute z-10">${innerCard}</div>
            <div class="relative z-20 mt-14">
              <div class="shagun-lid relative w-52 h-12 rounded-lg border-2 flex items-center justify-center shadow-xl z-30"
                   style="background:linear-gradient(135deg,${t.main},${t.dark}); border-color:${t.gold};">
                <div class="absolute -top-6 flex items-center gap-1">
                  <span class="w-8 h-5 rounded-full border-4" style="border-color:${t.lightGold}"></span>
                  <span class="w-8 h-5 rounded-full border-4" style="border-color:${t.lightGold}"></span>
                </div>
                <div class="w-6 h-full" style="background:linear-gradient(90deg,${t.gold},${t.lightGold},${t.gold});"></div>
              </div>
              <div class="w-48 mx-auto h-36 -mt-1 rounded-b-xl border-2 border-t-0 flex flex-col items-center justify-center relative shadow-2xl"
                   style="background:linear-gradient(155deg,${t.main},${t.dark}); border-color:${t.gold};">
                <div class="absolute inset-y-0 w-6" style="background:linear-gradient(90deg,${t.gold},${t.lightGold},${t.gold});"></div>
                <p class="relative z-10 text-lg tracking-[0.22em] px-2 py-0.5 rounded font-semibold" style="font-family:${t.hFont}; color:${t.lightGold}; background:${t.dark}cc;">SHAGUN</p>
                <p class="relative z-10 text-[8px] tracking-[0.2em] uppercase mt-1" style="color:${t.lightGold};">With Love &amp; Blessings</p>
              </div>
            </div>
          </div>`;
        break;

      case 'peacock-fan':
        visual = `
          <div class="relative w-72 h-72 flex items-center justify-center">
            <div class="absolute inset-0 flex items-center justify-center">
              ${[-76,-62,-48,-34,-20,-8,0,8,20,34,48,62,76].map((ang,i)=>`
                <div class="peacock-feather absolute bottom-12 w-10 h-44 rounded-t-full flex flex-col items-center pt-3 shadow"
                     style="--fang:${ang}deg; transition-delay:${Math.abs(6-i)*45}ms; background:linear-gradient(180deg,#0f766e,#0b4f6c 60%,transparent);">
                  <div class="w-6 h-8 rounded-full flex items-center justify-center" style="background:${t.gold};">
                    <div class="w-3.5 h-5 rounded-full bg-[#0b4f6c] flex items-center justify-center">
                      <div class="w-2 h-2.5 rounded-full bg-[#1e1b4b]"></div>
                    </div>
                  </div>
                </div>
              `).join('')}
            </div>
            <div class="relative z-20">${innerCard}</div>
          </div>`;
        break;

      case 'veil-lift':
        visual = `
          <div class="relative w-60 h-72 flex items-center justify-center">
            ${innerCard}
            <div class="bridal-veil absolute -inset-2 rounded-t-[110px] rounded-b-xl z-20 flex flex-col items-center justify-between p-4 backdrop-blur-[2px]"
                 style="background:repeating-linear-gradient(90deg,rgba(255,255,255,0.68) 0 12px,rgba(246,240,232,0.5) 12px 24px); border:2px dashed ${t.gold};">
              <div class="flex gap-1.5 mt-1">${Array(5).fill(0).map(()=>`<span class="w-2.5 h-2.5 rounded-full bg-white border border-yellow-600/40 shadow-sm"></span>`).join('')}</div>
              <div class="w-full h-3 border-b-4 border-dotted" style="border-color:${t.gold};"></div>
            </div>
          </div>`;
        break;

      case 'moonrise':
        visual = `
          <div class="relative w-72 h-72 flex items-center justify-center">
            <div class="w-44 h-44 rounded-full flex flex-col items-center justify-center text-center shadow-[0_0_50px_rgba(246,215,154,0.65)]"
                 style="background:radial-gradient(circle at 35% 35%,#fffdf5,${t.lightGold});">
              <svg class="w-10 h-10 mb-1" style="color:${t.main}"><use href="#ganesh-icon"></use></svg>
              <p style="font-family:${t.hFont}; color:${t.main};" class="text-lg">Shubh Vivaah</p>
            </div>
            <div class="moon-cloud cloud-l absolute top-14 left-2 w-36 h-16 rounded-full bg-[#ffe8e0]/95 shadow-lg"></div>
            <div class="moon-cloud cloud-r absolute top-20 right-2 w-36 h-16 rounded-full bg-[#ffdcd2]/95 shadow-lg"></div>
            <div class="moon-cloud cloud-l absolute bottom-16 left-4 w-40 h-16 rounded-full bg-[#ffe5dc]/95 shadow-lg" style="transition-delay:0.12s"></div>
            <div class="moon-cloud cloud-r absolute bottom-14 right-4 w-36 h-16 rounded-full bg-[#ffd8cc]/95 shadow-lg" style="transition-delay:0.12s"></div>
          </div>`;
        break;

      case 'chunri-unfold':
        visual = `
          <div class="relative w-60 h-60 flex items-center justify-center">
            <div class="absolute inset-0 rounded-xl flex flex-col items-center justify-center shadow-lg border-2" style="background:#fffdf8; border-color:${t.gold};">
              <svg class="w-11 h-11 mb-2" style="color:${t.main}"><use href="#ganesh-icon"></use></svg>
              <p style="font-family:${t.hFont}; color:${t.main};" class="text-xl">Shubh Vivaah</p>
            </div>
            <div class="chunri-flap chunri-t absolute inset-0" style="clip-path:polygon(0 0,100% 0,50% 50%); background:radial-gradient(${t.lightGold} 1px,transparent 1px) 0 0/12px 12px, ${t.main};"></div>
            <div class="chunri-flap chunri-b absolute inset-0" style="clip-path:polygon(0 100%,100% 100%,50% 50%); background:radial-gradient(${t.lightGold} 1px,transparent 1px) 0 0/12px 12px, ${t.dark};"></div>
            <div class="chunri-flap chunri-l absolute inset-0" style="clip-path:polygon(0 0,0 100%,50% 50%); background:radial-gradient(${t.lightGold} 1px,transparent 1px) 0 0/12px 12px, ${t.main};"></div>
            <div class="chunri-flap chunri-r absolute inset-0" style="clip-path:polygon(100% 0,100% 100%,50% 50%); background:radial-gradient(${t.lightGold} 1px,transparent 1px) 0 0/12px 12px, ${t.dark};"></div>
            <div class="open-medallion relative z-20 w-14 h-14 rounded-full flex items-center justify-center border-2 shadow-xl" style="background:#fffaf2; border-color:${t.gold};">
              <svg class="w-8 h-8" style="color:${t.main}"><use href="#ganesh-icon"></use></svg>
            </div>
          </div>`;
        break;

      case 'butterflies': {
        const bColors = ['#f4a98c', '#fde047', '#c4b5fd', '#7dd3fc'];
        visual = `
          <div class="relative w-64 h-72 flex items-center justify-center">
            ${innerCard}
            <div class="absolute inset-0 z-20 pointer-events-none">
              ${Array(18).fill(0).map((_,i)=>{
                const x = 18 + (i % 4) * 52 + (Math.random()*14-7);
                const y = 24 + Math.floor(i / 4) * 48;
                const tx = (Math.random() - 0.5) * 320;
                const ty = -100 - Math.random() * 180;
                const c = bColors[i % 4];
                return `<div class="bfly absolute" style="left:${x}px; top:${y}px; --tx:${tx}px; --ty:${ty}px; --rot:${(Math.random()-0.5)*120}deg; transition-delay:${i*35}ms">
                  <svg class="w-7 h-7 drop-shadow" viewBox="0 0 32 32"><ellipse cx="10" cy="13" rx="8" ry="6" fill="${c}"/><ellipse cx="22" cy="13" rx="8" ry="6" fill="${c}"/><ellipse cx="11" cy="21" rx="5" ry="4" fill="${c}" opacity="0.85"/><ellipse cx="21" cy="21" rx="5" ry="4" fill="${c}" opacity="0.85"/><rect x="15" y="9" width="2" height="14" rx="1" fill="#3d6b5a"/></svg>
                </div>`;
              }).join('')}
            </div>
          </div>`;
        break;
      }

      case 'black-envelope':
        visual = `
          <div class="relative w-64 h-64 flex items-center justify-center">
            <div class="env-card absolute z-10">${innerCard}</div>
            <div class="relative z-20 w-60 h-40 rounded-lg shadow-2xl border overflow-visible" style="background:#141311; border-color:${t.gold};">
              <div class="env-flap absolute top-0 left-0 right-0 h-24 z-30" style="clip-path:polygon(0 0,100% 0,50% 100%); background:linear-gradient(180deg,#23201b,#141311); border-top:2px solid ${t.gold};"></div>
              <div class="absolute inset-0 flex items-end justify-center pb-5 z-20">
                <svg class="w-8 h-8" style="color:${t.gold}"><use href="#ganesh-icon"></use></svg>
              </div>
            </div>
          </div>`;
        break;

      case 'theatre-curtains':
        visual = `
          <div class="relative w-72 h-80 flex items-center justify-center overflow-hidden rounded-2xl border" style="border-color:${t.gold}; background:#1b050a;">
            ${innerCard}
            <div class="curtain-l absolute inset-y-0 left-0 w-1/2 z-20 shadow-2xl"
                 style="background:repeating-linear-gradient(90deg,${t.dark} 0 12px,${t.main} 12px 24px); border-bottom:6px dotted ${t.lightGold};"></div>
            <div class="curtain-r absolute inset-y-0 right-0 w-1/2 z-20 shadow-2xl"
                 style="background:repeating-linear-gradient(90deg,${t.main} 0 12px,${t.dark} 12px 24px); border-bottom:6px dotted ${t.lightGold};"></div>
            <div class="absolute top-0 inset-x-0 h-9 z-30 rounded-b-[40%]" style="background:${t.dark}; border-bottom:2px solid ${t.lightGold};"></div>
          </div>`;
        break;

      case 'shatter-glass':
        visual = `
          <div class="relative w-60 h-72 flex items-center justify-center">
            ${innerCard}
            <div class="absolute inset-0 z-20 grid grid-cols-4 grid-rows-5 gap-[1px] pointer-events-none">
              ${Array(20).fill(0).map((_,i)=>{
                const sx = ((i%4)-1.5)*95;
                const sy = (Math.floor(i/4)-2)*85;
                return `<div class="glass-shard backdrop-blur-md border border-white/50"
                             style="--sx:${sx}px; --sy:${sy}px; --srot:${(Math.random()-0.5)*160}deg; background:linear-gradient(135deg,rgba(227,233,242,0.82),rgba(143,176,232,0.5)); transition-delay:${Math.random()*140}ms"></div>`;
              }).join('')}
            </div>
          </div>`;
        break;

      case 'marble-doors':
        visual = `
          <div class="relative w-64 flex items-center justify-center overflow-hidden rounded-xl border-4 shadow-2xl" style="border-color:${t.gold}; height:290px;">
            ${innerCard}
            <div class="marble-l absolute inset-y-0 left-0 w-1/2 z-20 border-r flex items-center justify-end pr-2.5"
                 style="background:linear-gradient(125deg,#ffffff 0%,#ece8e1 52%,#f9f7f3 100%); border-color:${t.gold};">
              <div class="w-1.5 h-14 rounded-full" style="background:${t.gold};"></div>
            </div>
            <div class="marble-r absolute inset-y-0 right-0 w-1/2 z-20 border-l flex items-center justify-start pl-2.5"
                 style="background:linear-gradient(235deg,#ffffff 0%,#ece8e1 52%,#f9f7f3 100%); border-color:${t.gold};">
              <div class="w-1.5 h-14 rounded-full" style="background:${t.gold};"></div>
            </div>
          </div>`;
        break;

      case 'fan-cards':
        visual = `
          <div class="relative w-64 h-72 flex items-center justify-center">
            ${[-34,-17,0,17,34].map((deg,i)=>`
              <div class="fan-card absolute w-44 h-60 rounded-2xl border-2 shadow-xl flex flex-col items-center justify-center p-4"
                   style="--fan:${deg}deg; --fy:${i===2?'-22px':'0px'}; z-index:${i===2?30:10+i}; background:#fff8f7; border-color:${t.gold};">
                ${i===2 ? `<svg class="w-10 h-10 mb-2" style="color:${t.gold}"><use href="#ganesh-icon"></use></svg><p style="font-family:${t.hFont}; color:${t.main};" class="text-lg">Shubh Vivaah</p><p class="text-[8px] tracking-[0.2em] uppercase mt-1" style="color:${t.gold};">You Are Invited</p>` : ''}
              </div>
            `).join('')}
          </div>`;
        break;

      case 'gold-iris':
        visual = `
          <div class="relative w-60 h-60 rounded-full flex items-center justify-center border-[6px] shadow-2xl overflow-hidden" style="border-color:${t.gold}; background:${t.dark};">
            <div class="flex flex-col items-center justify-center text-center">
              <svg class="w-10 h-10 mb-1" style="color:${t.lightGold}"><use href="#ganesh-icon"></use></svg>
              <p style="font-family:${t.hFont}; color:${t.lightGold};" class="text-lg">Shubh Vivaah</p>
            </div>
            <svg class="absolute inset-0 w-full h-full z-20" viewBox="0 0 200 200">
              ${Array(8).fill(0).map((_,i)=>`
                <path class="iris-blade" style="--irot:${i*45-65}deg; transition-delay:${i*45}ms"
                      d="M100 100 L100 0 A100 100 0 0 1 171 29 Z"
                      transform="rotate(${i*45} 100 100)" fill="${i%2?t.main:'#4d2266'}" stroke="${t.gold}" stroke-width="1.2"/>
              `).join('')}
            </svg>
          </div>`;
        break;

      case 'rangoli-draw':
        visual = `
          <div class="relative w-64 h-64 flex items-center justify-center">
            <svg class="rangoli-spin absolute inset-0 w-full h-full" viewBox="0 0 240 240">
              <circle cx="120" cy="120" r="102" fill="none" stroke="${t.gold}" stroke-dasharray="4 6" stroke-width="1.5"/>
              ${Array(12).fill(0).map((_,i)=>{
                const colors = ['#c0392b','#f39c12','#16a085','#e84393','#2980b9'];
                return `<path class="rangoli-path" d="M120 120 Q100 50 120 20 Q140 50 120 120 Z" transform="rotate(${i*30} 120 120)"
                              stroke="${t.gold}" stroke-width="1.5" fill="${colors[i%5]}"/>`;
              }).join('')}
            </svg>
            <div class="relative z-20 w-28 h-28 rounded-full flex flex-col items-center justify-center border-2 shadow-xl" style="background:#fffaf2; border-color:${t.gold};">
              <svg class="w-9 h-9" style="color:${t.main}"><use href="#ganesh-icon"></use></svg>
              <p style="font-family:${t.hFont}; color:${t.main};" class="text-xs font-semibold mt-0.5">Shubh Vivaah</p>
            </div>
          </div>`;
        break;

      case 'oyster-pearl':
        visual = `
          <div class="relative w-64 h-64 flex flex-col items-center justify-center">
            <div class="oyster-pearl relative z-20 w-28 h-28 rounded-full flex flex-col items-center justify-center text-center shadow-[0_0_35px_rgba(255,255,255,0.75)]"
                 style="background:radial-gradient(circle at 35% 30%,#ffffff,#e3f3f2);">
              <svg class="w-8 h-8" style="color:${t.main}"><use href="#ganesh-icon"></use></svg>
              <p style="font-family:${t.hFont}; color:${t.dark};" class="text-xs font-semibold">Shubh Vivaah</p>
            </div>
            <div class="relative -mt-12 w-52 h-28 flex flex-col items-center">
              <div class="oyster-top w-52 h-20 rounded-t-full border-2 shadow-xl z-30"
                   style="background:repeating-linear-gradient(90deg,#d9f0ef 0 10px,#b8dfdf 10px 20px); border-color:${t.lightGold};"></div>
              <div class="w-48 h-12 -mt-3 rounded-b-full border-2 shadow-inner z-10"
                   style="background:linear-gradient(180deg,#8ec9c8,#4a8f96); border-color:${t.lightGold};"></div>
            </div>
          </div>`;
        break;

      case 'wreath-grows':
        visual = `
          <div class="relative w-64 h-64 flex items-center justify-center">
            <div class="absolute inset-4 rounded-full border" style="border-color:${t.main}44;"></div>
            ${Array(20).fill(0).map((_,i)=>{
              const ang = (i / 20) * Math.PI * 2;
              const x = 128 + Math.cos(ang) * 96 - 10;
              const y = 128 + Math.sin(ang) * 96 - 10;
              return `<span class="wreath-leaf absolute w-5 h-5 rounded-full border border-white shadow-sm flex items-center justify-center"
                            style="left:${x}px; top:${y}px; transition-delay:${i*45}ms; background:${i%3===0?'#ffffff':t.main};">
                            ${i%3===0?`<span class="w-2 h-2 rounded-full bg-yellow-400"></span>`:''}
                      </span>`;
            }).join('')}
            <div class="relative z-20 w-32 h-32 rounded-full flex flex-col items-center justify-center border-2 shadow-lg" style="background:#ffffff; border-color:${t.gold};">
              <svg class="w-9 h-9" style="color:${t.gold}"><use href="#ganesh-icon"></use></svg>
              <p style="font-family:${t.hFont}; color:${t.main};" class="text-sm mt-1">Shubh Vivaah</p>
            </div>
          </div>`;
        break;

      case 'glass-cloche':
        visual = `
          <div class="relative w-60 h-72 flex flex-col items-center justify-end pb-4">
            <div class="cloche-dome absolute top-2 w-52 h-60 rounded-t-[110px] z-30 border-2 flex justify-center"
                 style="background:linear-gradient(135deg,rgba(255,255,255,0.28),rgba(255,255,255,0.06)); border-color:rgba(243,221,156,0.75); box-shadow:inset 8px 0 18px rgba(255,255,255,0.22);">
              <span class="w-5 h-5 rounded-full -mt-3 shadow-md" style="background:${t.gold};"></span>
            </div>
            <div class="relative z-20 w-36 h-48 rounded-t-full border-2 flex flex-col items-center justify-center text-center p-3 shadow-lg"
                 style="background:#fffdf7; border-color:${t.gold};">
              <svg class="w-9 h-9 mb-1" style="color:${t.gold}"><use href="#ganesh-icon"></use></svg>
              <p style="font-family:${t.hFont}; color:${t.main};" class="text-base">Shubh Vivaah</p>
              <p class="text-[8px] uppercase tracking-widest mt-1" style="color:${t.gold};">You Are Invited</p>
            </div>
            <div class="relative z-20 w-56 h-5 rounded-full shadow-xl" style="background:linear-gradient(90deg,${t.gold},${t.lightGold},${t.gold});"></div>
            <div class="w-12 h-5 -mt-1 rounded-b-lg" style="background:${t.gold};"></div>
          </div>`;
        break;
    }

    return `
      <div class="w-full h-full flex flex-col items-center justify-center px-5 cursor-pointer select-none" style="background:${bgStyle};" id="opening-tap-target">
        <div class="open-visual-wrap">${visual}</div>
        <div class="mt-8 flex flex-col items-center open-hint-wrap transition-opacity duration-300">
          <span class="relative flex items-center justify-center w-9 h-9 mb-2">
            <span class="pulse-ring absolute inset-0 rounded-full border" style="border-color:${hintTextColor};"></span>
            <span class="w-3 h-3 rounded-full" style="background:${hintTextColor};"></span>
          </span>
          <span class="text-[10px] font-semibold tracking-[0.22em] uppercase text-center" style="color:${hintTextColor};">${t.tapHint}</span>
        </div>
      </div>
    `;
  }

  /* -------------------------------------------------------------------
   * BUILD DATE REVEALS (20 INTERACTIVE MECHANICS)
   * ------------------------------------------------------------------- */
  function buildDateCardInner(t) {
    return `
      <div class="flex flex-col items-center justify-center text-center p-4 h-full">
        <svg class="w-8 h-8 mb-1.5" style="color:${t.gold}"><use href="#ganesh-icon"></use></svg>
        <p class="text-[9px] tracking-[0.26em] uppercase font-semibold" style="color:${t.gold};">${DEMO.weekday}</p>
        <p style="font-family:${t.hFont}; color:${t.darkTheme ? t.lightGold : t.main};" class="text-5xl font-bold leading-none my-1">${DEMO.dayNum}</p>
        <p style="font-family:${t.hFont}; color:${t.darkTheme ? '#ffffff' : t.dark};" class="text-xl italic">${DEMO.month}</p>
        <p class="text-[11px] tracking-[0.28em] mt-0.5" style="color:${t.gold};">${DEMO.year}</p>
        <div class="w-12 h-[1px] my-2.5" style="background:${t.gold}; opacity:0.5;"></div>
        <p class="text-[10px] opacity-85 max-w-[190px] leading-snug" style="color:${t.darkTheme ? '#f5efe6' : t.dark};">${DEMO.muhurat}${DEMO.dateRevealVenue === false ? '' : ` &bull; ${DEMO.venueName}`}</p>
      </div>
    `;
  }

  function buildDateRevealHTML(t) {
    const cardBg = t.darkTheme ? `linear-gradient(155deg,${t.main},${t.dark})` : '#fffdf9';
    const borderC = t.gold;
    const inner = buildDateCardInner(t);

    let interactiveBox = '';
    let tip = 'Tap to reveal the wedding date';

    switch (t.dateType) {
      case 'bloom-rose':
        tip = 'Press & hold (or tap) the rose';
        interactiveBox = `
          <div id="dr-box" class="relative w-64 h-64 mx-auto rounded-full border-2 flex items-center justify-center overflow-hidden shadow-lg cursor-pointer" style="background:${cardBg}; border-color:${borderC};">
            ${inner}
            <div id="dr-cover" class="absolute inset-0 flex items-center justify-center bg-[#f9dde3]/95 transition-opacity duration-700">
              ${Array(16).fill(0).map((_,i)=>`
                <div class="dr-rose-petal absolute w-20 h-28 rounded-full border border-white/40 shadow"
                     style="--ra:${i*22.5}deg; transform:rotate(${i*22.5}deg) translateY(-18px); background:${i%2?'#e08ea0':'#b83b5e'};"></div>
              `).join('')}
              <div class="relative z-10 w-12 h-12 rounded-full bg-[#8a1f3d] border-2 border-[#ecd6ab] flex items-center justify-center text-[9px] text-white font-semibold uppercase">Hold</div>
            </div>
          </div>`;
        break;

      case 'light-diya':
        tip = 'Tap or drag flame to light the diya';
        interactiveBox = `
          <div id="dr-box" class="relative w-64 h-72 mx-auto rounded-t-[130px] rounded-b-2xl border-2 overflow-hidden shadow-lg cursor-pointer" style="background:#0a2e22; border-color:${borderC};">
            <div id="dr-date-layer" class="h-full transition-all duration-1000" style="opacity:0.06; filter:blur(8px);">${buildDateCardInner({...t, darkTheme:true})}</div>
            <div id="dr-diya-glow" class="pointer-events-none absolute inset-0 transition-opacity duration-1000 opacity-0" style="background:radial-gradient(circle at 50% 78%,rgba(255,215,100,0.45),transparent 65%);"></div>
            <div class="absolute bottom-3 inset-x-0 flex flex-col items-center">
              <div id="dr-flame" class="w-4 h-6 rounded-full bg-gradient-to-t from-orange-500 via-yellow-300 to-white opacity-0 transition-all duration-500 shadow-[0_0_16px_#facc15] -mb-1"></div>
              <div class="w-14 h-6 rounded-b-full bg-[#b45309] border-t-2 border-yellow-300 shadow"></div>
            </div>
          </div>`;
        break;

      case 'brush-petals':
        tip = 'Swipe or tap to brush petals away';
        interactiveBox = `
          <div id="dr-box" class="relative w-64 h-72 mx-auto rounded-t-[130px] rounded-b-2xl border-2 overflow-hidden shadow-lg cursor-pointer" style="background:${cardBg}; border-color:${borderC};">
            ${inner}
            <div id="dr-petals-bed" class="absolute inset-0 bg-[#efe2f3]/90 transition-opacity duration-700">
              ${Array(36).fill(0).map((_,i)=>`
                <span class="dr-loose-petal absolute w-9 h-6 rounded-full shadow-sm transition-all duration-500"
                      style="left:${(i%6)*40+4}px; top:${Math.floor(i/6)*44+6}px; transform:rotate(${i*31}deg); background:${i%3===0?'#d79bc0':(i%3===1?'#f3c6df':'#ffffff')};"></span>
              `).join('')}
            </div>
          </div>`;
        break;

      case 'spin-mandala':
        tip = 'Tap or drag to spin the mandala';
        interactiveBox = `
          <div id="dr-box" class="relative w-64 h-64 mx-auto rounded-full border-2 overflow-hidden shadow-lg cursor-pointer flex items-center justify-center" style="background:${cardBg}; border-color:${borderC};">
            ${inner}
            <div id="dr-dial" class="absolute inset-0 rounded-full flex items-center justify-center transition-all duration-1000"
                 style="background:conic-gradient(from 0deg,#f59e0b,#d97706,#0f766e,#f59e0b); border:4px solid #8a2c0d;">
              <div class="w-36 h-36 rounded-full bg-[#0f766e] border-2 border-dashed border-[#f5d98a] flex flex-col items-center justify-center text-[#f5d98a]">
                <span class="text-xs font-bold tracking-widest uppercase">SPIN</span>
                <span class="text-[9px] opacity-80">360&deg;</span>
              </div>
            </div>
          </div>`;
        break;

      case 'place-ring':
        tip = 'Tap ring to place it in the circle';
        interactiveBox = `
          <div id="dr-box" class="relative w-64 h-72 mx-auto rounded-t-[130px] rounded-b-2xl border-2 overflow-hidden shadow-lg cursor-pointer" style="background:${cardBg}; border-color:${borderC}; perspective:900px;">
            ${inner}
            <div class="dr-door-l absolute inset-y-0 left-0 w-1/2 border-r" style="background:${t.main}; border-color:${t.gold};"></div>
            <div class="dr-door-r absolute inset-y-0 right-0 w-1/2 border-l" style="background:${t.main}; border-color:${t.gold};"></div>
            <div id="dr-ring-ui" class="absolute inset-0 flex flex-col items-center justify-center gap-6 z-20 transition-opacity duration-500">
              <div class="w-14 h-14 rounded-full border-2 border-dashed animate-pulse" style="border-color:${t.lightGold};"></div>
              <div class="w-10 h-10 rounded-full border-4 flex items-start justify-center shadow-lg" style="border-color:${t.lightGold};">
                <span class="w-3 h-3 rotate-45 bg-white -mt-2 shadow"></span>
              </div>
            </div>
          </div>`;
        break;

      case 'break-seal':
        tip = 'Tap the wax seal 3 times to break it';
        interactiveBox = `
          <div id="dr-box" class="relative w-64 h-64 mx-auto rounded-2xl border-2 overflow-hidden shadow-lg cursor-pointer" style="background:${cardBg}; border-color:${borderC};">
            ${inner}
            <div id="dr-seal-env" class="absolute inset-0 flex items-center justify-center transition-all duration-700" style="background:${t.main};">
              <div class="absolute top-0 inset-x-0 h-32" style="clip-path:polygon(0 0,100% 0,50% 100%); background:${t.dark}; border-bottom:1px solid ${t.gold};"></div>
              <div id="dr-wax" class="relative z-10 w-16 h-16 rounded-full bg-[#b91c1c] border-2 border-[#f6dc95] flex flex-col items-center justify-center shadow-xl transition-transform">
                <svg class="w-8 h-8 text-[#f6dc95]"><use href="#ganesh-icon"></use></svg>
                <span id="dr-seal-cnt" class="text-[8px] text-white font-bold">3 TAPS</span>
              </div>
            </div>
          </div>`;
        break;

      case 'draw-heart':
        tip = 'Tap or trace the heart to reveal';
        interactiveBox = `
          <div id="dr-box" class="relative w-64 h-72 mx-auto rounded-t-[130px] rounded-b-2xl border-2 overflow-hidden shadow-lg cursor-pointer" style="background:${cardBg}; border-color:${borderC};">
            <div id="dr-heart-date" class="h-full transition-all duration-1000" style="filter:blur(8px); opacity:0.2;">${inner}</div>
            <svg id="dr-heart-svg" class="absolute inset-0 w-full h-full p-8 transition-opacity duration-700" viewBox="0 0 120 120">
              <path d="M60 100 C20 72 12 42 30 28 C44 17 56 28 60 38 C64 28 76 17 90 28 C108 42 100 72 60 100 Z"
                    fill="none" stroke="${t.gold}" stroke-width="2.5" stroke-dasharray="4 4"/>
              <path id="dr-heart-fill" d="M60 100 C20 72 12 42 30 28 C44 17 56 28 60 38 C64 28 76 17 90 28 C108 42 100 72 60 100 Z"
                    fill="none" stroke="#e06377" stroke-width="4" stroke-dasharray="300" stroke-dashoffset="300" style="transition:stroke-dashoffset 1s ease;"/>
            </svg>
          </div>`;
        break;

      case 'release-lanterns':
        tip = 'Tap each glowing lantern to release it';
        interactiveBox = `
          <div id="dr-box" class="relative w-64 h-72 mx-auto rounded-t-[130px] rounded-b-2xl border-2 overflow-hidden shadow-lg" style="background:linear-gradient(180deg,#2e1042,#7c2d48,#f09a7e); border-color:${borderC};">
            <div id="dr-lan-date" class="h-full transition-all duration-700" style="filter:blur(9px); opacity:0.15;">${buildDateCardInner({...t, darkTheme:true})}</div>
            <div class="absolute bottom-4 inset-x-0 flex justify-center gap-5 z-20">
              ${[0,1,2].map(()=>`
                <button type="button" aria-label="Release lantern" class="dr-lantern w-9 h-12 rounded-t-xl rounded-b-md bg-gradient-to-b from-amber-200 via-orange-400 to-amber-600 shadow-[0_0_16px_#fbbf24] transition-all duration-1000 cursor-pointer border border-yellow-100"></button>
              `).join('')}
            </div>
          </div>`;
        break;

      case 'turn-page':
        tip = 'Swipe left or tap to turn the page';
        interactiveBox = `
          <div id="dr-box" class="relative w-64 mx-auto rounded-2xl border-2 overflow-hidden shadow-lg cursor-pointer" style="height:265px; background:${cardBg}; border-color:${borderC}; perspective:1000px;">
            ${inner}
            <div class="dr-page-cover absolute inset-0 rounded-2xl flex flex-col items-center justify-center p-5 text-center border-2"
                 style="background:radial-gradient(${t.lightGold} 1px,transparent 1px) 0 0/12px 12px, ${t.main}; border-color:${t.gold};">
              <svg class="w-10 h-10 mb-2" style="color:${t.lightGold}"><use href="#ganesh-icon"></use></svg>
              <p style="font-family:${t.hFont}; color:${t.lightGold};" class="text-lg">Turn the Page</p>
              <p class="text-[9px] tracking-widest uppercase mt-2 text-white/80">&larr; Swipe Left</p>
            </div>
          </div>`;
        break;

      case 'open-garden':
        tip = 'Slide (or tap) to open the garden';
        interactiveBox = `
          <div id="dr-box" class="max-w-[260px] mx-auto">
            <div class="relative w-64 h-64 mx-auto rounded-t-[130px] rounded-b-2xl border-2 overflow-hidden shadow-lg" style="background:${cardBg}; border-color:${borderC};">
              ${inner}
              <div class="dr-hedge-l absolute inset-y-0 left-0 w-1/2 border-r border-white/40" style="background:repeating-linear-gradient(45deg,#3d6b5a 0 10px,#4f8470 10px 20px);"></div>
              <div class="dr-hedge-r absolute inset-y-0 right-0 w-1/2 border-l border-white/40" style="background:repeating-linear-gradient(-45deg,#3d6b5a 0 10px,#4f8470 10px 20px);"></div>
            </div>
            <input id="dr-garden-slider" type="range" min="0" max="100" value="0" aria-label="Slide to open garden" class="w-full mt-3 accent-[#3d6b5a] cursor-pointer" />
          </div>`;
        break;

      case 'scratch-gold':
        tip = 'Scratch the gold foil (or tap) to reveal';
        interactiveBox = `
          <div id="dr-box" class="relative w-64 h-72 mx-auto rounded-t-[130px] rounded-b-2xl border-2 overflow-hidden shadow-lg select-none" style="background:#fdf8ef; border-color:${borderC};">
            ${buildDateCardInner({...t, darkTheme:false, main:'#1c1a17', dark:'#1c1a17'})}
            <canvas id="dr-scratch-canvas" width="256" height="288" class="absolute inset-0 w-full h-full z-20 cursor-pointer touch-none"></canvas>
          </div>`;
        break;

      case 'pop-champagne':
        tip = 'Tap champagne bottle to pop the cork';
        interactiveBox = `
          <div id="dr-box" class="relative w-64 h-72 mx-auto flex flex-col items-center cursor-pointer">
            <div class="relative w-60 h-56 rounded-t-[120px] rounded-b-2xl border-2 overflow-hidden shadow-lg" style="background:#fffdf9; border-color:${borderC};">
              <div id="dr-champ-date" class="h-full transition-all duration-1000" style="filter:blur(8px); opacity:0.22;">${buildDateCardInner({...t, darkTheme:false, main:'#5c0f22', dark:'#3a0816'})}</div>
            </div>
            <div id="dr-bottle" class="-mt-10 relative z-20 flex flex-col items-center transition-transform">
              <div id="dr-cork" class="w-4 h-5 rounded-t bg-[#d4a373] transition-all duration-700"></div>
              <div class="w-5 h-7 bg-[#c9906b]"></div>
              <div class="w-12 h-14 rounded-t-xl rounded-b-md bg-[#14532d] border border-[#f0cdb4]/50 flex items-center justify-center">
                <span class="w-7 h-5 rounded-sm bg-[#f0cdb4] text-[7px] text-[#3a0816] font-bold flex items-center justify-center">POP</span>
              </div>
            </div>
          </div>`;
        break;

      case 'connect-stars':
        tip = 'Tap the glowing stars (or tap card) to connect';
        interactiveBox = `
          <div id="dr-box" class="relative w-64 h-72 mx-auto rounded-t-[130px] rounded-b-2xl border-2 overflow-hidden shadow-lg cursor-pointer" style="background:radial-gradient(circle at 50% 30%,#17387a,#06132e); border-color:${borderC};">
            <div id="dr-star-date" class="h-full transition-all duration-1000" style="filter:blur(9px); opacity:0.12;">${buildDateCardInner({...t, darkTheme:true})}</div>
            <svg id="dr-star-svg" class="absolute inset-0 w-full h-full z-20" viewBox="0 0 256 288">
              <polyline id="dr-constellation" points="" fill="none" stroke="#e3e9f2" stroke-width="2" stroke-dasharray="4 4"/>
              ${[[46,210],[58,132],[96,74],[160,74],[198,132],[210,210]].map(([x,y],i)=>`
                <circle class="dr-star-pt cursor-pointer" data-si="${i}" cx="${x}" cy="${y}" r="8" fill="${i===0?'#ffffff':'#8fb0e8'}" stroke="#ffffff" stroke-width="1.5"/>
              `).join('')}
            </svg>
          </div>`;
        break;

      case 'turn-hourglass':
        tip = 'Tap the hourglass to turn it over';
        interactiveBox = `
          <div id="dr-box" class="relative w-64 mx-auto flex flex-col items-center cursor-pointer">
            <div class="w-60 h-56 rounded-2xl border-2 overflow-hidden shadow-lg" style="background:#ffffff; border-color:${borderC};">
              <div id="dr-hg-date" class="h-full transition-all duration-1000" style="filter:blur(8px); opacity:0.2;">${inner}</div>
            </div>
            <div id="dr-hourglass" class="-mt-5 z-20 w-12 h-14 rounded-full bg-white border-2 flex items-center justify-center shadow-lg transition-transform duration-700" style="border-color:${t.gold}; color:${t.main};">
              ${UI_ICONS.hourglass}
            </div>
          </div>`;
        break;

      case 'peel-sticker':
        tip = 'Tap or drag the corner to peel sticker';
        interactiveBox = `
          <div id="dr-box" class="relative w-64 h-64 mx-auto rounded-full border-2 overflow-hidden shadow-lg cursor-pointer" style="background:${cardBg}; border-color:${borderC};">
            ${inner}
            <div class="dr-sticker absolute inset-0 rounded-full flex flex-col items-center justify-center shadow-xl"
                 style="background:linear-gradient(135deg,#f2cdbd,#c8896f,#e9a7a7);">
              <p style="font-family:${t.hFont};" class="text-xl text-[#5e2d36]">Peel me</p>
              <p class="text-[8px] tracking-widest uppercase text-[#5e2d36]/80 mt-1">Tap to peel off</p>
              <span class="absolute bottom-5 right-5 w-8 h-8 rounded-tl-xl bg-white/85 shadow-md"></span>
            </div>
          </div>`;
        break;

      case 'flashlight-dark':
        tip = 'Move finger (or tap) to shine golden light';
        interactiveBox = `
          <div id="dr-box" class="relative w-64 h-72 mx-auto rounded-t-[130px] rounded-b-2xl border-2 overflow-hidden shadow-lg cursor-pointer" style="background:#14071d; border-color:${borderC};">
            ${buildDateCardInner({...t, darkTheme:true})}
            <div id="dr-dark-mask" class="absolute inset-0 z-20 transition-opacity duration-700"
                 style="background:radial-gradient(circle 54px at 50% 50%, transparent 0%, rgba(16,5,24,0.96) 100%);"></div>
          </div>`;
        break;

      case 'raise-sun':
        tip = 'Slide or tap sun to raise golden sunrise';
        interactiveBox = `
          <div id="dr-box" class="max-w-[260px] mx-auto">
            <div id="dr-sky" class="relative w-64 h-64 mx-auto rounded-t-[130px] rounded-b-2xl border-2 overflow-hidden shadow-lg transition-all duration-700 cursor-pointer"
                 style="background:linear-gradient(180deg,#2b1510,#7a2a1a); border-color:${borderC};">
              <div id="dr-sun-date" class="h-full transition-all duration-700" style="opacity:0.15; filter:blur(6px);">${buildDateCardInner({...t, darkTheme:true})}</div>
              <div id="dr-sun-orb" class="absolute w-10 h-10 rounded-full bg-gradient-to-br from-yellow-200 to-orange-500 shadow-[0_0_24px_#fbbf24] transition-all duration-500" style="left:16px; bottom:30px;"></div>
            </div>
            <input id="dr-sun-slider" type="range" min="0" max="100" value="0" aria-label="Slide to raise sun" class="w-full mt-3 accent-[#c08a2e] cursor-pointer" />
          </div>`;
        break;

      case 'wave-wash':
        tip = 'Swipe right or tap to wash sand away';
        interactiveBox = `
          <div id="dr-box" class="relative w-64 h-72 mx-auto rounded-t-[130px] rounded-b-2xl border-2 overflow-hidden shadow-lg cursor-pointer" style="background:${cardBg}; border-color:${borderC};">
            ${buildDateCardInner({...t, darkTheme:true})}
            <div id="dr-sand" class="absolute inset-0 z-20 flex flex-col items-center justify-center transition-transform duration-1000"
                 style="background:linear-gradient(180deg,#0e7490 0 22%,#e6d5b8 22% 100%);">
              <p class="mt-10 text-xs font-semibold tracking-widest uppercase text-[#062f37]">Swipe Right &rarr;</p>
            </div>
          </div>`;
        break;

      case 'unfold-card':
        tip = 'Tap PULL tab to unfold the 4-panel card';
        interactiveBox = `
          <div id="dr-box" class="relative w-64 h-64 mx-auto flex items-center justify-center cursor-pointer">
            <div id="dr-fold-wrap" class="w-24 h-60 rounded-xl border-2 overflow-hidden shadow-xl transition-all duration-1000 flex items-center justify-center relative"
                 style="background:${cardBg}; border-color:${borderC};">
              <div id="dr-fold-inner" class="opacity-0 transition-opacity duration-700 w-64">${inner}</div>
              <span id="dr-pull-tab" class="absolute px-3 py-1.5 rounded-full text-[10px] font-bold tracking-widest text-white shadow" style="background:${t.main};">PULL &rarr;</span>
            </div>
          </div>`;
        break;

      case 'strike-gong':
        tip = 'Tap to strike the golden gong';
        interactiveBox = `
          <div id="dr-box" class="relative w-64 mx-auto flex flex-col items-center cursor-pointer">
            <div class="w-60 h-56 rounded-t-[120px] rounded-b-2xl border-2 overflow-hidden shadow-lg" style="background:${cardBg}; border-color:${borderC};">
              <div id="dr-gong-date" class="h-full transition-all duration-1000" style="opacity:0.08; filter:blur(8px);">${buildDateCardInner({...t, darkTheme:true})}</div>
            </div>
            <div id="dr-gong-disc" class="-mt-7 z-20 w-16 h-16 rounded-full border-4 flex items-center justify-center shadow-xl transition-transform duration-500"
                 style="background:radial-gradient(circle,#f3dd9c,#d1a84a,#8a661a); border-color:#5c3a18;">
              <span class="text-[9px] font-bold text-[#3a2208] uppercase">GONG</span>
            </div>
          </div>`;
        break;
    }

    return `
      <section class="px-5 py-12 text-center relative">
        <p class="text-[9.5px] tracking-[0.26em] uppercase font-semibold" style="color:${t.gold};">Save the Date</p>
        <h2 style="font-family:${t.hFont}; color:${t.darkTheme ? t.lightGold : t.main};" class="text-3xl mt-1 mb-5">${t.dateName}</h2>
        ${interactiveBox}
        <p id="dr-tip" class="mt-3 text-[10.5px] font-medium opacity-75" style="color:${t.darkTheme ? '#f5efe6' : t.main};">${tip}</p>

        <div class="mt-6 inline-flex items-baseline gap-2.5 px-4 py-2.5 rounded-2xl border shadow-sm"
             style="background:${t.darkTheme ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.82)'}; border-color:${t.gold}55;">
          <div><span id="sim-cd-d" style="font-family:${t.hFont}; color:${t.darkTheme ? t.lightGold : t.main};" class="text-xl font-bold">00</span><span class="text-[8px] uppercase ml-0.5 opacity-70">Days</span></div>
          <span style="color:${t.gold}">&bull;</span>
          <div><span id="sim-cd-h" style="font-family:${t.hFont}; color:${t.darkTheme ? t.lightGold : t.main};" class="text-xl font-bold">00</span><span class="text-[8px] uppercase ml-0.5 opacity-70">Hrs</span></div>
          <span style="color:${t.gold}">&bull;</span>
          <div><span id="sim-cd-m" style="font-family:${t.hFont}; color:${t.darkTheme ? t.lightGold : t.main};" class="text-xl font-bold">00</span><span class="text-[8px] uppercase ml-0.5 opacity-70">Min</span></div>
          <span style="color:${t.gold}">&bull;</span>
          <div><span id="sim-cd-s" style="font-family:${t.hFont}; color:${t.darkTheme ? t.lightGold : t.main};" class="text-xl font-bold">00</span><span class="text-[8px] uppercase ml-0.5 opacity-70">Sec</span></div>
        </div>

        <div class="mt-4">
          <button id="sim-ics-btn" type="button" class="px-5 py-2 rounded-full border text-[10px] font-semibold tracking-[0.18em] uppercase transition-colors cursor-pointer"
                  style="border-color:${t.gold}; color:${t.darkTheme ? t.lightGold : t.main}; background:${t.darkTheme ? 'rgba(255,255,255,0.05)' : '#ffffff'};">
            + Add to Calendar
          </button>
        </div>
      </section>
    `;
  }

  function wireDateReveal(t) {
    const box = document.getElementById('dr-box');
    const tip = document.getElementById('dr-tip');
    if (!box) return;
    let revealed = false;

    function completeReveal() {
      if (revealed) return;
      revealed = true;
      box.classList.add('dr-revealed');
      if (tip) tip.textContent = `See you on ${DEMO.fullDate}`;
      burstPhoneFx(t, 44);
    }

    switch (t.dateType) {
      case 'bloom-rose':
        box.addEventListener('click', () => {
          completeReveal();
          const cov = document.getElementById('dr-cover');
          if (cov) { cov.style.opacity = '0'; cov.style.pointerEvents = 'none'; }
        });
        break;

      case 'light-diya':
        box.addEventListener('click', () => {
          completeReveal();
          document.getElementById('dr-flame').style.opacity = '1';
          document.getElementById('dr-diya-glow').style.opacity = '1';
          const dl = document.getElementById('dr-date-layer');
          dl.style.opacity = '1'; dl.style.filter = 'blur(0px)';
        });
        break;

      case 'brush-petals': {
        const scatter = () => {
          box.querySelectorAll('.dr-loose-petal').forEach((p) => {
            p.style.transform = `translate(${(Math.random()-0.5)*260}px, ${-80-Math.random()*140}px) rotate(180deg)`;
            p.style.opacity = '0';
          });
          const bed = document.getElementById('dr-petals-bed');
          if (bed) { bed.style.opacity = '0'; bed.style.pointerEvents = 'none'; }
          completeReveal();
        };
        box.addEventListener('click', scatter);
        box.addEventListener('pointermove', (e) => { if (e.buttons) scatter(); });
        break;
      }

      case 'spin-mandala':
        box.addEventListener('click', () => {
          const dial = document.getElementById('dr-dial');
          dial.style.transform = 'rotate(360deg) scale(1.25)';
          dial.style.opacity = '0';
          dial.style.pointerEvents = 'none';
          completeReveal();
        });
        break;

      case 'place-ring':
        box.addEventListener('click', () => {
          const ui = document.getElementById('dr-ring-ui');
          if (ui) { ui.style.opacity = '0'; ui.style.pointerEvents = 'none'; }
          completeReveal();
        });
        break;

      case 'break-seal': {
        let taps = 0;
        box.addEventListener('click', () => {
          taps++;
          const wax = document.getElementById('dr-wax');
          const cnt = document.getElementById('dr-seal-cnt');
          if (taps < 3) {
            wax.style.transform = `scale(${1 + taps*0.08}) rotate(${taps%2?10:-10}deg)`;
            cnt.textContent = `${3 - taps} LEFT`;
            if (tip) tip.textContent = taps === 1 ? 'It cracked! Tap again...' : 'One more tap!';
          } else {
            const env = document.getElementById('dr-seal-env');
            env.style.opacity = '0';
            env.style.transform = 'translateY(40px)';
            env.style.pointerEvents = 'none';
            completeReveal();
          }
        });
        break;
      }

      case 'draw-heart':
        box.addEventListener('click', () => {
          document.getElementById('dr-heart-fill').style.strokeDashoffset = '0';
          setTimeout(() => {
            document.getElementById('dr-heart-svg').style.opacity = '0';
            const hd = document.getElementById('dr-heart-date');
            hd.style.filter = 'blur(0px)'; hd.style.opacity = '1';
            completeReveal();
          }, 700);
        });
        break;

      case 'release-lanterns': {
        let released = 0;
        box.querySelectorAll('.dr-lantern').forEach((btn) => {
          btn.addEventListener('click', () => {
            if (btn.dataset.gone) return;
            btn.dataset.gone = '1';
            btn.style.transform = 'translateY(-280px) scale(0.5)';
            btn.style.opacity = '0';
            released++;
            const ld = document.getElementById('dr-lan-date');
            ld.style.filter = `blur(${Math.max(0, 9 - released * 3)}px)`;
            ld.style.opacity = String(0.15 + released * 0.28);
            if (released >= 3) completeReveal();
          });
        });
        break;
      }

      case 'turn-page':
      case 'peel-sticker':
        box.addEventListener('click', completeReveal);
        break;

      case 'open-garden': {
        const sl = document.getElementById('dr-garden-slider');
        const openH = () => { sl.value = 100; completeReveal(); };
        sl.addEventListener('input', () => { if (Number(sl.value) > 60) completeReveal(); });
        box.addEventListener('click', openH);
        break;
      }

      case 'scratch-gold': {
        const c = document.getElementById('dr-scratch-canvas');
        const ctx = c.getContext('2d');
        const grad = ctx.createLinearGradient(0, 0, c.width, c.height);
        grad.addColorStop(0, '#c8a96a');
        grad.addColorStop(0.5, '#f2dfa8');
        grad.addColorStop(1, '#a8843f');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.fillStyle = '#3a2a0e';
        ctx.font = 'bold 13px Montserrat, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('SCRATCH HERE', c.width / 2, c.height / 2);

        let scratched = 0;
        const scratchAt = (e) => {
          const r = c.getBoundingClientRect();
          const x = (e.clientX - r.left) * (c.width / r.width);
          const y = (e.clientY - r.top) * (c.height / r.height);
          ctx.globalCompositeOperation = 'destination-out';
          ctx.beginPath();
          ctx.arc(x, y, 26, 0, Math.PI * 2);
          ctx.fill();
          scratched++;
          if (scratched > 18) { c.style.opacity = '0'; c.style.pointerEvents = 'none'; completeReveal(); }
        };
        c.addEventListener('pointermove', (e) => { if (e.buttons) scratchAt(e); });
        c.addEventListener('click', () => { c.style.transition = 'opacity 0.6s'; c.style.opacity = '0'; c.style.pointerEvents = 'none'; completeReveal(); });
        break;
      }

      case 'pop-champagne':
        box.addEventListener('click', () => {
          document.getElementById('dr-cork').style.transform = 'translateY(-140px) rotate(45deg)';
          document.getElementById('dr-cork').style.opacity = '0';
          const cd = document.getElementById('dr-champ-date');
          cd.style.filter = 'blur(0px)'; cd.style.opacity = '1';
          completeReveal();
        });
        break;

      case 'connect-stars': {
        const pts = [[46,210],[58,132],[96,74],[160,74],[198,132],[210,210]];
        let nextIdx = 0;
        const poly = document.getElementById('dr-constellation');
        const revealAll = () => {
          poly.setAttribute('points', pts.map((p) => p.join(',')).join(' '));
          const sd = document.getElementById('dr-star-date');
          sd.style.filter = 'blur(0px)'; sd.style.opacity = '1';
          setTimeout(() => { document.getElementById('dr-star-svg').style.opacity = '0'; }, 600);
          completeReveal();
        };
        box.addEventListener('click', () => {
          nextIdx++;
          if (nextIdx < pts.length) {
            poly.setAttribute('points', pts.slice(0, nextIdx + 1).map((p) => p.join(',')).join(' '));
          } else {
            revealAll();
          }
        });
        break;
      }

      case 'turn-hourglass':
        box.addEventListener('click', () => {
          document.getElementById('dr-hourglass').style.transform = 'rotate(180deg)';
          const hd = document.getElementById('dr-hg-date');
          hd.style.filter = 'blur(0px)'; hd.style.opacity = '1';
          completeReveal();
        });
        break;

      case 'flashlight-dark': {
        const mask = document.getElementById('dr-dark-mask');
        box.addEventListener('pointermove', (e) => {
          if (revealed) return;
          const r = box.getBoundingClientRect();
          const x = ((e.clientX - r.left) / r.width) * 100;
          const y = ((e.clientY - r.top) / r.height) * 100;
          mask.style.background = `radial-gradient(circle 68px at ${x}% ${y}%, transparent 0%, rgba(16,5,24,0.95) 100%)`;
        });
        box.addEventListener('click', () => {
          mask.style.opacity = '0';
          mask.style.pointerEvents = 'none';
          completeReveal();
        });
        break;
      }

      case 'raise-sun': {
        const sl = document.getElementById('dr-sun-slider');
        const sky = document.getElementById('dr-sky');
        const orb = document.getElementById('dr-sun-orb');
        const sd = document.getElementById('dr-sun-date');
        const setSun = (val) => {
          const p = val / 100;
          orb.style.left = `${16 + p * 180}px`;
          orb.style.bottom = `${30 + Math.sin(p * Math.PI) * 150}px`;
          sd.style.opacity = String(0.15 + p * 0.85);
          sd.style.filter = `blur(${Math.max(0, 6 - p * 6)}px)`;
          if (p > 0.75) {
            sky.style.background = 'linear-gradient(180deg,#c08a2e,#7a2a1a)';
            completeReveal();
          }
        };
        sl.addEventListener('input', () => setSun(Number(sl.value)));
        sky.addEventListener('click', () => { sl.value = 100; setSun(100); });
        break;
      }

      case 'wave-wash':
        box.addEventListener('click', () => {
          document.getElementById('dr-sand').style.transform = 'translateX(105%)';
          completeReveal();
        });
        break;

      case 'unfold-card':
        box.addEventListener('click', () => {
          const fw = document.getElementById('dr-fold-wrap');
          fw.style.width = '256px';
          document.getElementById('dr-pull-tab').style.display = 'none';
          document.getElementById('dr-fold-inner').style.opacity = '1';
          completeReveal();
        });
        break;

      case 'strike-gong':
        box.addEventListener('click', () => {
          const g = document.getElementById('dr-gong-disc');
          g.style.transform = 'scale(1.16) rotate(8deg)';
          setTimeout(() => { g.style.transform = 'scale(1)'; }, 350);
          const gd = document.getElementById('dr-gong-date');
          gd.style.opacity = '1'; gd.style.filter = 'blur(0px)';
          completeReveal();
        });
        break;
    }
  }

  /* -------------------------------------------------------------------
   * BUILD FUNCTIONS SECTION (10 LAYOUTS)
   * ------------------------------------------------------------------- */
  function buildFunctionsHTML(t) {
    const cardSurface = t.darkTheme ? 'rgba(255,255,255,0.06)' : '#ffffff';
    const textMain = t.darkTheme ? t.lightGold : t.main;
    const textSub = t.darkTheme ? '#e8dfd5' : '#5e3a42';

    let body = '';
    switch (t.funcType) {
      case 'timeline':
        body = `
          <div class="relative pl-6 space-y-3 text-left">
            <div class="absolute left-2 top-2 bottom-2 w-[1.5px]" style="background:${t.gold}; opacity:0.6;"></div>
            ${DEMO.functions.map((f) => `
              <div class="relative rounded-2xl p-3 border flex items-center gap-3" style="background:${cardSurface}; border-color:${t.gold}55;">
                <span class="absolute -left-[22px] w-3 h-3 rounded-full border-2" style="background:${t.bg1}; border-color:${t.gold};"></span>
                <div class="w-14 h-14 rounded-xl shrink-0 overflow-hidden shadow border" style="background:${f.bg}; border-color:${t.gold}44;">
                  <img src="${f.image}" alt="${f.name}" class="w-full h-full object-cover ${f.objectPos || 'object-center'}" />
                </div>
                <div class="min-w-0 flex-1">
                  <p class="text-[8.5px] uppercase tracking-wider font-semibold" style="color:${t.gold};">${f.date} &bull; ${f.time}</p>
                  <h3 style="font-family:${t.hFont}; color:${textMain};" class="text-base leading-tight">${f.name}</h3>
                  <p class="text-[10px] opacity-80 truncate" style="color:${textSub};">${f.place}</p>
                  <div class="flex items-center gap-1.5 mt-1">
                    <span class="w-3 h-3 rounded-full border border-white/60" style="background:${f.color}"></span>
                    <span class="text-[9px] opacity-85" style="color:${textSub};">${f.dress}</span>
                  </div>
                </div>
              </div>
            `).join('')}
          </div>`;
        break;

      case 'flip-grid':
        body = `
          <p class="text-[10px] mb-3 opacity-75" style="color:${t.lightGold};">Tap any card to flip in 3D</p>
          <div class="grid grid-cols-2 gap-3">
            ${DEMO.functions.map((f) => `
              <div class="flip-card-wrap">
                <div class="flip-card-inner">
                  <div class="flip-front border relative flex flex-col items-center justify-end p-3 text-center overflow-hidden" style="background:${f.bg}; border-color:${t.gold};">
                    <img src="${f.image}" alt="${f.name}" class="absolute inset-0 w-full h-full object-cover ${f.objectPos || 'object-center'}" />
                    <div class="absolute inset-0 bg-gradient-to-t from-black/82 via-black/35 to-black/15"></div>
                    <div class="relative z-10 flex flex-col items-center">
                      <p class="text-[8.5px] font-bold uppercase tracking-wider text-amber-200">${f.date}</p>
                      <h3 style="font-family:${t.hFont};" class="text-base font-bold text-white leading-tight">${f.name}</h3>
                      <span class="mt-1.5 px-2 py-0.5 rounded-full bg-white/20 backdrop-blur-xs text-[7.5px] text-white uppercase tracking-wider">Tap to Flip</span>
                    </div>
                  </div>
                  <div class="flip-back border p-3 flex flex-col items-center justify-center text-center" style="background:${t.dark}; border-color:${t.gold};">
                    <p class="text-[9px] font-semibold" style="color:${t.lightGold};">${f.time}</p>
                    <p class="text-[10px] text-white/90 mt-1 leading-snug">${f.place}</p>
                    <div class="mt-2 flex items-center gap-1.5 px-2 py-1 rounded-full bg-white/10">
                      <span class="w-3 h-3 rounded-full" style="background:${f.color}"></span>
                      <span class="text-[8.5px] text-white/90">${f.dress}</span>
                    </div>
                  </div>
                </div>
              </div>
            `).join('')}
          </div>`;
        break;

      case 'day-tabs':
        body = `
          <div class="flex justify-center gap-2 mb-4 flex-wrap">
            ${['Day 1 (10 Feb)', 'Day 2 (11 Feb)', 'Day 3 (12 Feb)'].map((lbl, i) => `
              <button type="button" data-day="${i}" class="day-tab-btn px-3 py-1.5 rounded-full text-[10px] font-semibold border transition-all cursor-pointer"
                      style="border-color:${t.gold}; background:${i===0?t.lightGold:'transparent'}; color:${i===0?t.dark:t.lightGold};">${lbl}</button>
            `).join('')}
          </div>
          <div id="day-tab-cards" class="space-y-3"></div>`;
        break;

      case 'card-deck':
        body = `
          <p class="text-[10px] mb-2 opacity-70" style="color:${textSub};">Tap top card to cycle the deck</p>
          <div id="deck-stage" class="relative w-64 h-64 mx-auto"></div>`;
        break;

      case 'film-strip':
        body = `
          <div class="film-strip">
            ${DEMO.functions.map((f, i) => `
              <div class="shrink-0 w-52 bg-white p-2.5 pb-4 rounded-xl shadow-md border snap-center"
                   style="border-color:${t.gold}55; transform:rotate(${i%2?'-2deg':'2deg'});">
                <div class="h-28 rounded-lg overflow-hidden mb-2" style="background:${f.bg};">
                  <img src="${f.image}" alt="${f.name}" class="w-full h-full object-cover ${f.objectPos || 'object-center'}" />
                </div>
                <p class="text-[8.5px] uppercase tracking-wider font-semibold" style="color:${t.gold};">${f.date} &bull; ${f.time}</p>
                <h3 style="font-family:${t.hFont}; color:${t.main};" class="text-lg mt-0.5">${f.name}</h3>
                <p class="text-[10px] text-gray-600 mt-0.5">${f.place}</p>
                <div class="mt-2 flex items-center gap-1.5 text-[9.5px] text-gray-700">
                  <span class="w-3 h-3 rounded-full" style="background:${f.color}"></span><span>${f.dress}</span>
                </div>
              </div>
            `).join('')}
          </div>`;
        break;

      case 'accordion':
        body = `
          <div class="space-y-2.5 text-left">
            ${DEMO.functions.map((f, i) => `
              <div class="acc-item rounded-2xl border overflow-hidden" style="background:${cardSurface}; border-color:${t.gold}55;">
                <button type="button" class="acc-trigger w-full px-4 py-3 flex items-center justify-between text-left cursor-pointer">
                  <div class="flex items-center gap-2.5">
                    <span class="w-10 h-10 rounded-lg overflow-hidden shrink-0 border" style="background:${f.bg}; border-color:${t.gold}55;">
                      <img src="${f.image}" alt="${f.name}" class="w-full h-full object-cover ${f.objectPos || 'object-center'}" />
                    </span>
                    <div>
                      <h3 style="font-family:${t.hFont}; color:${t.lightGold};" class="text-base leading-tight">${f.name}</h3>
                      <p class="text-[9px] opacity-75 text-white">${f.date} &bull; ${f.time}</p>
                    </div>
                  </div>
                  <span class="text-xs" style="color:${t.gold};">+</span>
                </button>
                <div class="acc-body ${i===0?'':'hidden'} px-4 pb-3 pt-1 border-t border-white/10 text-[10.5px] text-white/85">
                  <p>${f.place}</p>
                  <div class="mt-1.5 flex items-center gap-2">
                    <span class="w-3.5 h-3.5 rounded-full border border-white/60" style="background:${f.color}"></span>
                    <span>Dress Code: ${f.dress}</span>
                  </div>
                </div>
              </div>
            `).join('')}
          </div>`;
        break;

      case 'tickets':
        body = `
          <div class="space-y-3 text-left">
            ${DEMO.functions.map((f) => `
              <div class="rounded-2xl border flex overflow-hidden shadow-sm" style="background:#fffaf2; border-color:${t.gold};">
                <div class="p-3 flex-1">
                  <p class="text-[8.5px] uppercase tracking-widest font-semibold" style="color:${t.gold};">Boarding Pass</p>
                  <h3 style="font-family:${t.hFont}; color:${t.main};" class="text-lg leading-tight">${f.name}</h3>
                  <p class="text-[10px] text-amber-950/75 mt-0.5">${f.place}</p>
                  <div class="mt-1.5 flex items-center gap-1.5 text-[9px] text-amber-950/85">
                    <span class="w-3 h-3 rounded-full" style="background:${f.color}"></span><span>${f.dress}</span>
                  </div>
                </div>
                <div class="w-24 border-l-2 border-dashed p-2 flex flex-col items-center justify-center text-center" style="border-color:${t.gold}; background:${t.soft};">
                  <div class="w-12 h-10 rounded-lg overflow-hidden border border-white shadow-xs">
                    <img src="${f.image}" alt="${f.name}" class="w-full h-full object-cover ${f.objectPos || 'object-center'}" />
                  </div>
                  <p class="text-[9px] font-bold mt-1" style="color:${t.main};">${f.date}</p>
                  <p class="text-[8.5px]" style="color:${t.dark};">${f.time}</p>
                </div>
              </div>
            `).join('')}
          </div>`;
        break;

      case 'envelopes':
        body = `
          <p class="text-[10px] mb-3 opacity-80" style="color:${t.lightGold};">Tap any wax-sealed envelope to open</p>
          <div class="grid grid-cols-2 gap-3">
            ${DEMO.functions.map((f) => `
              <div class="env-fn-card rounded-2xl border p-3 text-center cursor-pointer transition-all" style="background:${cardSurface}; border-color:${t.gold}66;">
                <div class="env-fn-closed">
                  <div class="w-12 h-12 mx-auto rounded-full overflow-hidden border mb-1.5" style="background:${t.dark}; border-color:${t.gold};">
                    <img src="${f.image}" alt="${f.name}" class="w-full h-full object-cover ${f.objectPos || 'object-center'}" />
                  </div>
                  <h3 style="font-family:${t.hFont}; color:${t.lightGold};" class="text-sm">${f.name}</h3>
                  <p class="text-[8.5px] uppercase tracking-wider mt-1 opacity-75 text-white">Tap Seal</p>
                </div>
                <div class="env-fn-open hidden text-left">
                  <p class="text-[8.5px] font-bold uppercase" style="color:${t.lightGold};">${f.date} &bull; ${f.time}</p>
                  <h3 style="font-family:${t.hFont}; color:#ffffff;" class="text-sm mt-0.5">${f.name}</h3>
                  <p class="text-[9.5px] text-white/80 mt-0.5">${f.place}</p>
                  <p class="text-[9px] mt-1" style="color:${t.accent};">${f.dress}</p>
                </div>
              </div>
            `).join('')}
          </div>`;
        break;

      case 'medallions':
        body = `
          <div class="flex flex-wrap justify-center gap-2 mb-4">
            ${DEMO.functions.map((f, i) => `
              <button type="button" data-med="${i}" aria-label="${f.name}" class="med-btn w-12 h-12 rounded-full border-2 flex items-center justify-center transition-all shadow-sm cursor-pointer"
                      style="border-color:${t.gold}; background:${i===0?t.main:'#ffffff'}; color:${i===0?'#ffffff':t.main};">${f.iconSvg}</button>
            `).join('')}
          </div>
          <div id="med-card-slot"></div>`;
        break;

      default:
        body = `
          <div id="sim-carousel-slot" class="relative px-2"></div>
          <div class="flex items-center justify-center gap-4 mt-3">
            <button id="sim-c-prev" type="button" aria-label="Previous event" class="w-8 h-8 rounded-full border flex items-center justify-center text-xs cursor-pointer" style="border-color:${t.gold}; color:${textMain};">&larr;</button>
            <span id="sim-c-ind" class="text-[10px] tracking-widest uppercase" style="color:${t.gold};">1 / 6</span>
            <button id="sim-c-next" type="button" aria-label="Next event" class="w-8 h-8 rounded-full border flex items-center justify-center text-xs cursor-pointer" style="border-color:${t.gold}; color:${textMain};">&rarr;</button>
          </div>`;
        break;
    }

    return `
      <section class="px-5 py-10 text-center relative">
        <p class="text-[9.5px] tracking-[0.26em] uppercase font-semibold" style="color:${t.gold};">Celebrations</p>
        <h2 style="font-family:${t.hFont}; color:${textMain};" class="text-3xl mt-1 mb-5">Wedding Festivities</h2>
        ${body}
      </section>
    `;
  }

  function wireFunctions(t) {
    const textMain = t.darkTheme ? t.lightGold : t.main;
    const textSub = t.darkTheme ? '#e8dfd5' : '#5e3a42';

    if (t.funcType === 'carousel') {
      let cIdx = 0;
      const slot = document.getElementById('sim-carousel-slot');
      const ind = document.getElementById('sim-c-ind');
      const renderC = () => {
        const f = DEMO.functions[cIdx];
        ind.textContent = `${cIdx + 1} / ${DEMO.functions.length}`;
        slot.innerHTML = `
          <div class="w-64 mx-auto rounded-t-[110px] rounded-b-3xl border overflow-hidden shadow-lg transition-all"
               style="background:${t.darkTheme ? t.dark : '#ffffff'}; border-color:${t.gold};">
            <div class="h-32 relative overflow-hidden" style="background:${f.bg};">
              <img src="${f.image}" alt="${f.name}" class="w-full h-full object-cover ${f.objectPos || 'object-center'}" />
              <div class="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent"></div>
              <span class="absolute bottom-2 right-3 w-7 h-7 rounded-full bg-white/90 text-gray-800 flex items-center justify-center shadow-sm">${f.iconSvg || '<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 3c1.8 2.2 2.5 3.8 1.6 5.4-.5.9-1.6 1.4-1.6 1.4s-1.1-.5-1.6-1.4C9.5 6.8 10.2 5.2 12 3zM4 13c0 4 3.6 7 8 7s8-3 8-7H4zM8 20h8" stroke-linecap="round" stroke-linejoin="round"/></svg>'}</span>
            </div>
            <div class="p-4 text-center">
              <p class="text-[9px] uppercase tracking-widest font-semibold" style="color:${t.gold};">${f.date} &bull; ${f.time}</p>
              <h3 style="font-family:${t.hFont}; color:${textMain};" class="text-2xl mt-1">${f.name}</h3>
              <p class="text-[11px] mt-1 opacity-80" style="color:${textSub};">${f.place}</p>
              <div class="mt-3 px-3 py-2 rounded-xl border flex items-center gap-2.5 text-left"
                   style="border-color:${t.gold}44; background:${t.darkTheme ? 'rgba(255,255,255,0.05)' : t.bg1};">
                <span class="w-6 h-6 rounded-lg shrink-0 border border-white" style="background:${f.color};"></span>
                <div>
                  <p class="text-[8px] uppercase tracking-wider font-semibold" style="color:${t.gold};">Dress Code</p>
                  <p class="text-[10.5px]" style="color:${textSub};">${f.dress}</p>
                </div>
              </div>
            </div>
          </div>`;
      };
      renderC();
      document.getElementById('sim-c-prev').addEventListener('click', () => { cIdx = (cIdx - 1 + DEMO.functions.length) % DEMO.functions.length; renderC(); });
      document.getElementById('sim-c-next').addEventListener('click', () => { cIdx = (cIdx + 1) % DEMO.functions.length; renderC(); });
    }

    if (t.funcType === 'flip-grid') {
      phoneScroll.querySelectorAll('.flip-card-wrap').forEach((el) => {
        el.addEventListener('click', () => el.classList.toggle('flipped'));
      });
    }

    if (t.funcType === 'day-tabs') {
      const slot = document.getElementById('day-tab-cards');
      const renderDay = (d) => {
        slot.innerHTML = DEMO.functions.filter((f) => f.dayIdx === d).map((f) => `
          <div class="rounded-2xl border p-3.5 flex items-center gap-3 text-left" style="background:rgba(255,255,255,0.06); border-color:${t.gold}66;">
            <div class="w-14 h-14 rounded-xl shrink-0 overflow-hidden border" style="background:${f.bg}; border-color:${t.gold}55;">
              <img src="${f.image}" alt="${f.name}" class="w-full h-full object-cover ${f.objectPos || 'object-center'}" />
            </div>
            <div>
              <p class="text-[9px] font-semibold uppercase" style="color:${t.lightGold};">${f.time}</p>
              <h3 style="font-family:${t.hFont}; color:#ffffff;" class="text-lg leading-tight">${f.name}</h3>
              <p class="text-[10px] text-white/75">${f.place}</p>
              <p class="text-[9.5px] mt-1" style="color:${t.accent};">Dress: ${f.dress}</p>
            </div>
          </div>
        `).join('');
      };
      renderDay(0);
      phoneScroll.querySelectorAll('.day-tab-btn').forEach((b) => {
        b.addEventListener('click', () => {
          const d = Number(b.dataset.day);
          phoneScroll.querySelectorAll('.day-tab-btn').forEach((x) => {
            const act = x === b;
            x.style.background = act ? t.lightGold : 'transparent';
            x.style.color = act ? t.dark : t.lightGold;
          });
          renderDay(d);
        });
      });
    }

    if (t.funcType === 'card-deck') {
      const stage = document.getElementById('deck-stage');
      const order = [...DEMO.functions];
      const renderDeck = () => {
        stage.innerHTML = order.slice(0, 3).reverse().map((f, revIdx, arr) => {
          const depth = arr.length - 1 - revIdx;
          return `
            <div class="deck-card border p-4 bg-white shadow-lg flex flex-col justify-between text-center"
                 style="border-color:${t.gold}; transform:translateY(${depth*10}px) scale(${1 - depth*0.05}); opacity:${1 - depth*0.18}; z-index:${10 - depth};">
              <div class="h-28 rounded-xl overflow-hidden" style="background:${f.bg};">
                <img src="${f.image}" alt="${f.name}" class="w-full h-full object-cover ${f.objectPos || 'object-center'}" />
              </div>
              <div>
                <p class="text-[9px] uppercase tracking-widest font-semibold" style="color:${t.gold};">${f.date} &bull; ${f.time}</p>
                <h3 style="font-family:${t.hFont}; color:${t.main};" class="text-xl mt-0.5">${f.name}</h3>
                <p class="text-[10px] text-gray-600">${f.place}</p>
                <p class="text-[9.5px] mt-1 font-medium" style="color:${t.gold};">${f.dress}</p>
              </div>
            </div>`;
        }).join('');
      };
      renderDeck();
      stage.addEventListener('click', () => {
        order.push(order.shift());
        renderDeck();
      });
    }

    if (t.funcType === 'accordion') {
      phoneScroll.querySelectorAll('.acc-trigger').forEach((btn) => {
        btn.addEventListener('click', () => {
          btn.nextElementSibling.classList.toggle('hidden');
        });
      });
    }

    if (t.funcType === 'envelopes') {
      phoneScroll.querySelectorAll('.env-fn-card').forEach((card) => {
        card.addEventListener('click', () => {
          card.querySelector('.env-fn-closed').classList.toggle('hidden');
          card.querySelector('.env-fn-open').classList.toggle('hidden');
        });
      });
    }

    if (t.funcType === 'medallions') {
      const slot = document.getElementById('med-card-slot');
      const renderMed = (i) => {
        const f = DEMO.functions[i];
        slot.innerHTML = `
          <div class="rounded-2xl bg-white border p-4 shadow-md text-center" style="border-color:${t.gold};">
            <div class="h-28 rounded-xl overflow-hidden mb-2.5" style="background:${f.bg};">
              <img src="${f.image}" alt="${f.name}" class="w-full h-full object-cover ${f.objectPos || 'object-center'}" />
            </div>
            <p class="text-[9px] uppercase tracking-widest font-semibold" style="color:${t.gold};">${f.date} &bull; ${f.time}</p>
            <h3 style="font-family:${t.hFont}; color:${t.main};" class="text-xl mt-0.5">${f.name}</h3>
            <p class="text-[10.5px] text-gray-600 mt-0.5">${f.place}</p>
            <p class="text-[10px] mt-1.5 font-medium" style="color:${t.main};">Dress Code: ${f.dress}</p>
          </div>`;
      };
      renderMed(0);
      phoneScroll.querySelectorAll('.med-btn').forEach((b) => {
        b.addEventListener('click', () => {
          const i = Number(b.dataset.med);
          phoneScroll.querySelectorAll('.med-btn').forEach((x) => {
            const act = x === b;
            x.style.background = act ? t.main : '#ffffff';
            x.style.color = act ? '#ffffff' : t.main;
          });
          renderMed(i);
        });
      });
    }
  }

  /* -------------------------------------------------------------------
   * RENDER COMPLETE INVITE
   * ------------------------------------------------------------------- */
  function animateTypedNames() {
    (DEMO.brideFirst ? ['sim-bride', 'sim-groom'] : ['sim-groom', 'sim-bride']).forEach((id, groupIdx) => {
      const el = document.getElementById(id);
      if (!el) return;
      const txt = el.textContent.trim();
      el.textContent = '';
      const parts = /[\u0900-\u097F]/.test(txt) ? txt.split(/(\s+)/) : [...txt];
      parts.forEach((ch, i) => {
        if (!ch) return;
        const sp = document.createElement('span');
        sp.className = 'char-pop';
        sp.textContent = /^\s+$/.test(ch) ? '\u00A0' : ch;
        el.appendChild(sp);
        openingTimers.push(setTimeout(() => sp.classList.add('show'), groupIdx * 420 + i * 42));
      });
    });
  }

  function wireStoryCarousel(t) {
    let sIdx = 0;
    const slot = document.getElementById('sim-story-slot');
    const dots = document.getElementById('sim-st-dots');
    const frameClass = {
      circle: 'rounded-full w-52 h-52',
      arch: 'rounded-t-[110px] rounded-b-2xl w-52 h-60',
      oval: 'rounded-[50%] w-48 h-60',
      polaroid: 'rounded-lg bg-white p-2.5 pb-7 w-52',
      gallery: 'rounded-md bg-white p-3 w-52',
      octagon: 'rounded-3xl w-52 h-52',
      'gold-frame': 'rounded-xl w-52 h-56',
      rounded: 'rounded-3xl w-52 h-56'
    }[t.storyFrame] || 'rounded-2xl w-52 h-56';

    const renderStory = () => {
      const item = DEMO.story[sIdx];
      const posCls = item.objectPos || 'object-center';
      slot.innerHTML = `
        <div class="mx-auto border-2 overflow-hidden shadow-lg flex flex-col items-center justify-end relative cursor-pointer ${frameClass}"
             style="border-color:${t.gold}; background:${t.storyFrame==='polaroid'||t.storyFrame==='gallery'?'#ffffff':item.grad};">
          ${t.storyFrame==='polaroid'||t.storyFrame==='gallery'
            ? `<div class="w-full h-44 rounded overflow-hidden" style="background:${item.grad};">
                 <img src="${item.image}" alt="${item.title}" class="w-full h-full object-cover ${posCls}" />
               </div>
               <p class="mt-2 font-serif italic text-xs text-gray-800">${item.title}</p>`
            : `<img src="${item.image}" alt="${item.title}" class="absolute inset-0 w-full h-full object-cover ${posCls}" />
               <div class="relative z-10 w-full pt-5 pb-2.5 bg-gradient-to-t from-black/75 via-black/40 to-transparent text-white">
                 <p style="font-family:${t.hFont};" class="text-sm italic">${item.title}</p>
                 <p class="text-[8.5px] uppercase tracking-widest opacity-85">${item.sub}</p>
               </div>`
          }
        </div>`;
      dots.innerHTML = DEMO.story.map((_, i) =>
        `<button type="button" data-story-idx="${i}" aria-label="Show story photo ${i + 1}" class="h-1.5 rounded-full transition-all cursor-pointer" style="width:${i===sIdx?'16px':'6px'}; background:${i===sIdx?t.gold:t.gold+'44'};"></button>`
      ).join('');
      const thumbBox = document.getElementById('sim-st-thumbs');
      if (thumbBox) {
        thumbBox.innerHTML = DEMO.story.map((st, i) => `
          <button type="button" data-story-idx="${i}" aria-label="Thumbnail ${i + 1}"
                  class="w-9 h-9 rounded-lg overflow-hidden border-2 shrink-0 cursor-pointer transition-all"
                  style="border-color:${i===sIdx?t.gold:t.gold+'44'}; opacity:${i===sIdx?1:0.7};">
            <img src="${st.image}" alt="Pre-wedding ${i + 1}" class="w-full h-full object-cover" />
          </button>`).join('');
        thumbBox.querySelectorAll('button[data-story-idx]').forEach((b) => {
          b.addEventListener('click', () => {
            sIdx = Number(b.dataset.storyIdx);
            renderStory();
          });
        });
      }
      dots.querySelectorAll('button[data-story-idx]').forEach((b) => {
        b.addEventListener('click', () => {
          sIdx = Number(b.dataset.storyIdx);
          renderStory();
        });
      });
    };
    renderStory();
    slot.addEventListener('click', () => { sIdx = (sIdx + 1) % DEMO.story.length; renderStory(); });
    document.getElementById('sim-st-prev').addEventListener('click', () => { sIdx = (sIdx - 1 + DEMO.story.length) % DEMO.story.length; renderStory(); });
    document.getElementById('sim-st-next').addEventListener('click', () => { sIdx = (sIdx + 1) % DEMO.story.length; renderStory(); });
  }

  function wireCountdown() {
    const target = DEMO._parsedMs || new Date('2027-02-12T22:30:00+05:30').getTime();
    const tick = () => {
      const diff = Math.max(0, target - Date.now());
      const d = Math.floor(diff / 86400000);
      const h = Math.floor((diff / 3600000) % 24);
      const m = Math.floor((diff / 60000) % 60);
      const s = Math.floor((diff / 1000) % 60);
      const elD = document.getElementById('sim-cd-d');
      if (!elD) return;
      elD.textContent = String(d).padStart(2, '0');
      document.getElementById('sim-cd-h').textContent = String(h).padStart(2, '0');
      document.getElementById('sim-cd-m').textContent = String(m).padStart(2, '0');
      document.getElementById('sim-cd-s').textContent = String(s).padStart(2, '0');
    };
    tick();
    countdownInterval = setInterval(tick, 1000);
  }

  function renderInvite(t) {
    clearTimers();
    phoneScreen.style.setProperty('--t-bg-1', t.bg1);
    phoneScreen.style.setProperty('--t-bg-2', t.bg2);
    phoneScreen.style.setProperty('--t-text', t.darkTheme ? '#f5efe6' : t.dark);

    const textMain = t.darkTheme ? t.lightGold : t.main;
    const textSub = t.darkTheme ? '#e8dfd5' : '#4a262f';

    phoneAmbient.innerHTML = `
      <svg class="hanging-str absolute -top-1 left-2 w-8 h-20 opacity-85" viewBox="0 0 36 90" aria-hidden="true">
        <line x1="12" y1="0" x2="12" y2="66" stroke="${t.gold}" stroke-width="1"/>
        <circle cx="12" cy="18" r="5" fill="${t.flowerTint}"/>
        <circle cx="12" cy="36" r="4.5" fill="${t.lightGold}"/>
        <circle cx="12" cy="54" r="5" fill="${t.flowerTint}"/>
        <circle cx="12" cy="68" r="3.5" fill="${t.gold}"/>
      </svg>
      <svg class="hanging-str absolute -top-1 right-2 w-8 h-20 opacity-85" style="animation-delay:-2s" viewBox="0 0 36 90" aria-hidden="true">
        <line x1="24" y1="0" x2="24" y2="66" stroke="${t.gold}" stroke-width="1"/>
        <circle cx="24" cy="18" r="5" fill="${t.flowerTint}"/>
        <circle cx="24" cy="36" r="4.5" fill="${t.lightGold}"/>
        <circle cx="24" cy="54" r="5" fill="${t.flowerTint}"/>
        <circle cx="24" cy="68" r="3.5" fill="${t.gold}"/>
      </svg>
      <svg class="corner-flw absolute -bottom-5 -left-5 w-20 h-20 opacity-75" viewBox="0 0 80 80" aria-hidden="true">
        <circle cx="32" cy="48" r="18" fill="${t.flowerTint}"/>
        <circle cx="32" cy="48" r="10" fill="${t.main}" opacity="0.6"/>
        <circle cx="52" cy="60" r="10" fill="${t.lightGold}"/>
      </svg>
      <svg class="corner-flw absolute -bottom-5 -right-5 w-20 h-20 opacity-75" viewBox="0 0 80 80" aria-hidden="true">
        <circle cx="48" cy="48" r="18" fill="${t.flowerTint}"/>
        <circle cx="48" cy="48" r="10" fill="${t.main}" opacity="0.6"/>
        <circle cx="28" cy="60" r="10" fill="${t.lightGold}"/>
      </svg>
    `;

    const frameRadius = {
      'arch-dashed': 'rounded-t-[170px] rounded-b-3xl',
      'mughal-dome': 'rounded-t-[150px] rounded-b-2xl',
      'rounded-rect': 'rounded-3xl',
      'dotted-marigold': 'rounded-2xl',
      'double-rect': 'rounded-xl',
      'pearl-rect': 'rounded-xl',
      'moon-window': 'rounded-t-full rounded-b-3xl',
      'oval-frame': 'rounded-full'
    }[t.heroFrame] || 'rounded-t-[160px] rounded-b-2xl';

    phoneScroll.scrollTop = 0;
    phoneScroll.classList.add('locked');

    phoneScroll.innerHTML = `
      <section class="invite-hero">
        ${DEMO.brideFirst ? `<div class="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">${Array.from({length:14}, (_,i) => `<span class="design3-falling-flower" style="left:${5 + ((i * 37) % 91)}%;animation-delay:-${(i * 0.73) % 8}s;animation-duration:${7 + (i % 4)}s;">✿</span>`).join('')}</div>` : ''}
        <div class="w-full border-[1.5px] p-1.5 flex ${frameRadius}" style="border-color:${t.gold}; background:${t.darkTheme ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.55)'};">
          <div class="relative w-full border border-dashed overflow-hidden flex flex-col items-center justify-between py-6 px-4 text-center ${frameRadius}" style="border-color:${t.gold}88;">
            ${DEMO.hideHeroPhoto ? '' : `<div class="hero-bg-zoom absolute -inset-4 opacity-[0.14] pointer-events-none">
              <img src="../assets/story/story-1.jpg" alt="" class="w-full h-full object-cover object-[50%_55%] filter blur-[0.5px]" />
            </div>`}
            <div class="hero-bg-zoom absolute -inset-4 opacity-30 pointer-events-none"
                 style="background:radial-gradient(circle at 30% 25%,${t.lightGold},transparent 45%),radial-gradient(circle at 75% 70%,${t.accent},transparent 50%);"></div>

            <div class="relative z-10 flex flex-col items-center">
              <div class="w-12 h-12 rounded-full border flex items-center justify-center mb-2 shadow-sm" style="border-color:${t.gold}; background:${t.darkTheme ? t.dark : '#fffdf9'};">
                <svg class="w-7 h-7" style="color:${t.gold};"><use href="#ganesh-icon"></use></svg>
              </div>
              <p class="text-[8.5px] tracking-[0.24em] uppercase font-semibold" style="color:${t.gold};">Together With Their Families</p>
            </div>

            <div class="relative z-10 my-auto py-3">
              ${(() => {
                const bride = `<h1 id="sim-bride" style="font-family:${DEMO.isHindi ? "'Noto Serif Devanagari', serif" : t.nFont}; color:${textMain}; letter-spacing:${DEMO.isHindi ? 'normal' : ''};" class="text-[36px] leading-tight">${DEMO.bride}</h1>${DEMO.brideParents ? `<p class="text-[8px] tracking-[0.22em] uppercase opacity-75 mt-1" style="color:${textSub};">${DEMO.isHindi ? 'सौभाग्यकांक्षिणी (वधू)' : 'Daughter of'}</p><p class="text-[10.5px] mt-0.5" style="color:${textSub};">${DEMO.brideParents}</p>` : ''}`;
                const groom = `<h2 id="sim-groom" style="font-family:${DEMO.isHindi ? "'Noto Serif Devanagari', serif" : t.nFont}; color:${textMain}; letter-spacing:${DEMO.isHindi ? 'normal' : ''};" class="text-[36px] leading-tight">${DEMO.groom}</h2>${DEMO.groomParents ? `<p class="text-[8px] tracking-[0.22em] uppercase opacity-75 mt-1" style="color:${textSub};">${DEMO.isHindi ? 'चिरंजीव (वर)' : 'Son of'}</p><p class="text-[10.5px] mt-0.5" style="color:${textSub};">${DEMO.groomParents}</p>` : ''}`;
                return DEMO.brideFirst ? `${bride}<p style="font-family:${t.hFont}; color:${t.gold};" class="text-2xl italic my-2">&amp;</p>${groom}` : `${groom}<p style="font-family:${t.hFont}; color:${t.gold};" class="text-2xl italic my-2">&amp;</p>${bride}`;
              })()}

              <p style="font-family:${t.hFont}; color:${textSub};" class="italic text-xs mt-4 max-w-[230px] mx-auto">
                request the pleasure of your company at their wedding
              </p>
            </div>

            <div class="relative z-10 text-[8.5px] tracking-[0.24em] uppercase opacity-75" style="color:${textMain};">
              Scroll &darr;
            </div>
          </div>
        </div>
      </section>

      ${buildDateRevealHTML(t)}
      ${buildFunctionsHTML(t)}

      <section id="sim-story-section" class="px-5 py-10 text-center ${DEMO.hideDefaultStory && !DEMO.hasCustomStory ? 'hidden' : ''}">
        <p class="text-[9.5px] tracking-[0.26em] uppercase font-semibold" style="color:${t.gold};">${DEMO.hasCustomStory ? 'Captured Moments' : 'Moments'}</p>
        <h2 style="font-family:${t.hFont}; color:${textMain};" class="text-3xl mt-1 mb-5">${DEMO.hasCustomStory ? 'Pre-Wedding Gallery' : 'Our Story'}</h2>
        <div id="sim-story-slot"></div>
        <div class="flex items-center justify-center gap-3 mt-3">
          <button id="sim-st-prev" type="button" aria-label="Previous memory" class="w-8 h-8 rounded-full border flex items-center justify-center cursor-pointer" style="border-color:${t.gold}; color:${textMain};"><svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 18l-6-6 6-6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
          <span id="sim-st-dots" class="flex gap-1.5"></span>
          <button id="sim-st-next" type="button" aria-label="Next memory" class="w-8 h-8 rounded-full border flex items-center justify-center cursor-pointer" style="border-color:${t.gold}; color:${textMain};"><svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18l6-6-6-6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
        </div>
        ${DEMO.hasCustomStory ? `<div id="sim-st-thumbs" class="mt-3 flex items-center justify-center gap-1.5 flex-wrap max-w-[270px] mx-auto"></div>` : ''}
      </section>

      <section class="px-5 py-10">
        <div class="rounded-3xl p-2 shadow-2xl" style="background:linear-gradient(155deg,${t.main},${t.dark});">
          <div class="rounded-2xl border px-4 py-8 text-center relative overflow-hidden" style="border-color:${t.lightGold}66;">
            <p class="text-[9px] tracking-[0.26em] uppercase" style="color:${t.lightGold};">You Are Invited To The</p>
            <h2 style="font-family:${t.hFont}; color:${t.lightGold};" class="text-3xl mt-1">Grand Reception</h2>
            <div class="my-4" style="color:${t.lightGold};">${UI_ICONS.champagne}</div>
            <p style="font-family:${t.hFont};" class="text-lg text-white">${DEMO.reception.date}</p>
            <p class="text-[11px] mt-1" style="color:${t.lightGold};">${DEMO.reception.time}</p>
            <p class="text-[11px] text-white/85 mt-0.5">${DEMO.reception.place}</p>
            <div class="mt-4 inline-block px-3.5 py-1.5 rounded-full border text-[9px] tracking-[0.16em] uppercase" style="border-color:${t.lightGold}66; color:${t.lightGold};">
              Dress Code: ${DEMO.reception.dressCode}
            </div>
          </div>
        </div>
      </section>

      <section class="px-5 py-10 text-center">
        <p class="text-[9.5px] tracking-[0.26em] uppercase font-semibold" style="color:${t.gold};">Location</p>
        <h2 style="font-family:${t.hFont}; color:${textMain};" class="text-3xl mt-1 mb-4">How to Reach</h2>
        <a id="sim-venue-photo-card" href="${DEMO.mapsUrl}" target="_blank" rel="noopener noreferrer"
           class="${DEMO.hideVenuePhoto ? 'hidden' : 'block'} relative rounded-2xl overflow-hidden border shadow-md mb-4 bg-[#1a1014]" style="border-color:${t.gold}66;">
          <img src="${DEMO.venuePhotoUrl || DEMO.venueImage || '../assets/venues/fateh-prakash-palace.jpg'}" alt="${DEMO.venueName}"
               class="w-full h-48 object-cover object-center block" loading="lazy" />
          <div class="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-black/10 pointer-events-none"></div>
          <svg class="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 360 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
            <defs>
              <marker id="sim-route-arrow-${t.id}" viewBox="0 0 12 12" refX="8" refY="6" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
                <path d="M1 2 L10 6 L1 10 z" fill="#ffffff" stroke="${t.main}" stroke-width="1"/>
              </marker>
            </defs>
            <path class="map-route" d="M44 128 Q138 118 232 76" stroke="#ffffff" stroke-width="3.4" fill="none" stroke-linecap="round"
                  marker-end="url(#sim-route-arrow-${t.id})" style="filter:drop-shadow(0 1px 4px rgba(0,0,0,0.65));"/>
            <circle cx="44" cy="128" r="5.5" fill="${t.gold}" stroke="#ffffff" stroke-width="2" style="filter:drop-shadow(0 1px 4px rgba(0,0,0,0.55));"/>
            <g class="map-pin-bounce" style="filter:drop-shadow(0 3px 6px rgba(0,0,0,0.55));">
              <path d="M250 38c-9 0-16 7-16 16 0 11 16 25 16 25s16-14 16-25c0-9-7-16-16-16z" fill="${t.main}" stroke="#ffffff" stroke-width="1.8"/>
              <circle cx="250" cy="54" r="5.2" fill="#ffffff"/>
            </g>
          </svg>
          <div class="absolute bottom-2.5 left-2.5 right-2.5 flex items-end justify-between gap-2 text-left">
            <div class="bg-white/95 backdrop-blur-xs px-3 py-1.5 rounded-xl shadow">
              <p class="text-[11px] font-bold text-gray-900">${DEMO.venueName}</p>
              <p class="text-[9px] text-gray-500">Tap route to open in Maps</p>
            </div>
            <span class="px-2.5 py-1 rounded-full bg-white/90 text-[9px] font-bold uppercase tracking-wider shadow" style="color:${t.main};">Udaipur</span>
          </div>
        </a>
        <div class="relative rounded-2xl overflow-hidden border shadow-md mb-4 bg-white" style="border-color:${t.gold}66;">
          <div class="relative w-full h-44 bg-[#f5ede3]">
            <iframe title="Google Map of ${DEMO.venueName}"
                    src="${DEMO.mapsEmbedUrl || `https://www.google.com/maps?q=${encodeURIComponent(DEMO.venueName + ', ' + DEMO.venueAddress)}&output=embed`}"
                    class="w-full h-full border-0 block"
                    loading="lazy"
                    referrerpolicy="no-referrer-when-downgrade"
                    allowfullscreen>
            </iframe>
          </div>
          <a href="${DEMO.mapsUrl}" target="_blank" rel="noopener noreferrer"
             class="flex items-center justify-between gap-2 px-3.5 py-2 text-left bg-white/95 border-t hover:bg-gray-50 transition-colors"
             style="border-color:${t.gold}33;">
            <span class="text-[11px] font-bold text-gray-900 truncate">${DEMO.venueName} — Live Map</span>
            <span class="text-[9.5px] font-semibold uppercase tracking-[0.14em] shrink-0" style="color:${t.main};">Open Maps</span>
          </a>
        </div>
        <h3 style="font-family:${t.hFont}; color:${textMain};" class="text-xl">${DEMO.venueName}</h3>
        <p class="text-[11px] opacity-80 mt-0.5" style="color:${textSub};">${DEMO.venueAddress}</p>
        ${(DEMO.rsvpContacts || []).length ? `<div class="mt-4 max-w-sm mx-auto rounded-2xl border px-4 py-3 text-left" style="border-color:${t.gold}66; background:${t.darkTheme ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.7)'};">
          <p class="text-[9px] tracking-[0.22em] uppercase font-semibold text-center mb-2" style="color:${t.gold};">RSVP</p>
          ${(DEMO.rsvpContacts || []).map((contact) => `<a href="tel:${contact.phone.replace(/[^\d+]/g, '')}" class="flex items-center justify-between gap-3 py-1.5 text-[11px]" style="color:${textSub};"><span class="font-medium">${contact.name}</span><span class="font-semibold tracking-wide" style="color:${t.main};">${contact.phone}</span></a>`).join('')}
        </div>` : ''}
        <div class="mt-4 flex flex-col gap-2">
          <a href="${DEMO.mapsUrl}" target="_blank" rel="noopener noreferrer"
             class="py-2.5 rounded-full text-[10px] font-semibold tracking-[0.2em] uppercase text-white shadow" style="background:${t.main};">
            Get Directions
          </a>
          <button id="sim-copy-addr" type="button" class="py-2.5 rounded-full border text-[10px] font-semibold tracking-[0.2em] uppercase cursor-pointer"
                  style="border-color:${t.gold}; color:${textMain};">
            Copy Address
          </button>
        </div>
      </section>

      <section class="px-5 pt-8 pb-16 text-center">
        <p class="text-[9.5px] tracking-[0.26em] uppercase font-semibold" style="color:${t.gold};">Kindly Respond</p>
        <h2 style="font-family:${t.hFont}; color:${textMain};" class="text-3xl mt-1 mb-4">Will You Join Us?</h2>
        <form id="sim-rsvp-form" class="space-y-2.5 max-w-[280px] mx-auto">
          <input id="sim-rsvp-name" type="text" required placeholder="Your Full Name"
                 class="w-full px-4 py-2.5 rounded-full border text-xs bg-white/90 text-gray-900 focus:outline-none" style="border-color:${t.gold}77;" />
          <div class="grid grid-cols-2 gap-2">
            <button type="submit" data-ans="Attending" class="rsvp-act py-2.5 rounded-full text-[10px] font-semibold uppercase tracking-wider text-white shadow cursor-pointer" style="background:${t.main};">Attending</button>
            <button type="submit" data-ans="Can't make it" class="rsvp-act py-2.5 rounded-full border text-[10px] font-semibold uppercase tracking-wider cursor-pointer" style="border-color:${t.gold}; color:${textMain};">Can't Make It</button>
          </div>
          <p id="sim-rsvp-msg" class="hidden text-[11px] font-medium pt-1" style="color:${t.gold};"></p>
        </form>

        <div class="mt-10 pt-6 border-t" style="border-color:${t.gold}33;">
          <svg class="w-9 h-9 mx-auto mb-2" style="color:${t.gold};"><use href="#ganesh-icon"></use></svg>
          <p style="font-family:${t.hFont}; color:${textMain};" class="italic text-lg">We can't wait to celebrate with you</p>
          <p class="text-[10px] tracking-[0.2em] uppercase mt-2 opacity-80" style="color:${t.gold};">${DEMO.closing}</p>
        </div>
      </section>
    `;

    openingStage.className = '';
    openingStage.innerHTML = buildOpeningHTML(t);
    const tapTarget = document.getElementById('opening-tap-target');
    let isOpened = false;

    tapTarget.addEventListener('click', () => {
      if (isOpened) return;
      isOpened = true;
      WeddingAudio.start(true);
      openingStage.classList.add('opened');
      const med = openingStage.querySelector('.open-medallion');
      if (med) med.style.opacity = '0';
      const hint = openingStage.querySelector('.open-hint-wrap');
      if (hint) hint.style.opacity = '0';

      burstPhoneFx(t, 52);

      openingTimers.push(setTimeout(() => {
        openingStage.classList.add('zooming');
      }, 1150));

      openingTimers.push(setTimeout(() => {
        openingStage.classList.add('done');
        phoneScroll.classList.remove('locked');
        animateTypedNames();
      }, 1850));
    });

    wireDateReveal(t);
    wireFunctions(t);
    wireStoryCarousel(t);
    wireCountdown();

    const icsBtn = document.getElementById('sim-ics-btn');
    const CAL_STORE_KEY = `royal_einvites_cal_${t.id}`;
    const markCalSaved = () => {
      if (!icsBtn) return;
      icsBtn.textContent = 'Added to Calendar';
      icsBtn.style.background = t.main;
      icsBtn.style.color = '#ffffff';
    };
    if (!DEMO.googleCalendarUrl) {
      try {
        if (localStorage.getItem(CAL_STORE_KEY) === '1') markCalSaved();
      } catch (e) {}
    }

    icsBtn.addEventListener('click', () => {
      const title = `${DEMO.groom} & ${DEMO.bride} Wedding`;
      const location = `${DEMO.venueName}, ${DEMO.venueAddress}`;
      const description = `Join us for the wedding celebrations of ${DEMO.groom} & ${DEMO.bride} at ${DEMO.venueAddress || DEMO.venueName}.`;
      if (DEMO.googleCalendarUrl) {
        window.open(DEMO.googleCalendarUrl, '_blank', 'noopener,noreferrer');
        showToast('Opening Google Calendar...');
        return;
      }
      const baseDt = DEMO._parsedMs ? new Date(DEMO._parsedMs) : new Date(Date.UTC(2027, 1, 12, 17, 0, 0));
      const beginMs = Date.UTC(baseDt.getFullYear(), baseDt.getMonth(), baseDt.getDate(), 5, 30, 0);
      const endMs = beginMs + 36 * 3600 * 1000;
      const pad2 = (n) => String(n).padStart(2, '0');
      const fmtIcs = (ms) => {
        const u = new Date(ms);
        return `${u.getUTCFullYear()}${pad2(u.getUTCMonth() + 1)}${pad2(u.getUTCDate())}T${pad2(u.getUTCHours())}${pad2(u.getUTCMinutes())}00Z`;
      };
      const ics = [
        'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Royal E-Invites//Wedding//EN',
        'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT',
        `UID:${(customInvite?.id || 'rohan-ishita-wedding')}-${t.id}@royaleinvites`,
        `DTSTAMP:${fmtIcs(Date.now())}`,
        `DTSTART:${fmtIcs(beginMs)}`, `DTEND:${fmtIcs(endMs)}`,
        `SUMMARY:${title}`,
        `DESCRIPTION:${description}`,
        `LOCATION:${location}`,
        'STATUS:CONFIRMED',
        'END:VEVENT', 'END:VCALENDAR'
      ].join('\r\n');

      const ua = navigator.userAgent || '';
      const isAndroid = /Android/i.test(ua);
      const isApple = /iPhone|iPad|iPod|Macintosh/i.test(ua);

      try { localStorage.setItem(CAL_STORE_KEY, '1'); } catch (e) {}
      markCalSaved();

      if (isAndroid) {
        const intentUrl =
          `intent:#Intent;action=android.intent.action.INSERT;type=vnd.android.cursor.item/event;` +
          `S.title=${encodeURIComponent(title)};` +
          `S.eventLocation=${encodeURIComponent(location)};` +
          `S.description=${encodeURIComponent(description)};` +
          `l.beginTime=${beginMs};l.endTime=${endMs};end`;
        try {
          (window.top || window).location.href = intentUrl;
        } catch (e) {
          window.location.href = intentUrl;
        }
        showToast('Opening your phone Calendar...');
        return;
      }

      if (isApple) {
        const dataUri = 'data:text/calendar;charset=utf-8,' + encodeURIComponent(ics);
        try {
          (window.top || window).location.href = dataUri;
        } catch (e) {
          window.location.href = dataUri;
        }
        showToast('Opening Calendar app...');
        return;
      }

      const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Rohan-Ishita-${t.name.replace(/\s+/g, '-')}.ics`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      showToast('Wedding event saved for Calendar');
    });

    document.getElementById('sim-copy-addr').addEventListener('click', () => {
      copyToClipboard(`${DEMO.venueName}, ${DEMO.venueAddress}`);
    });

    let rsvpChoice = 'Attending';
    phoneScroll.querySelectorAll('.rsvp-act').forEach((btn) => {
      btn.addEventListener('click', () => { rsvpChoice = btn.dataset.ans; });
    });
    document.getElementById('sim-rsvp-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const nm = document.getElementById('sim-rsvp-name').value.trim();
      const msg = document.getElementById('sim-rsvp-msg');
      const pathMatch = window.location.pathname.match(/design-\d+/);
      const designSlug = pathMatch ? pathMatch[0] : `design-${Number(themeId) + 2}`;
      window.ROYAL_SAAS?.recordRsvp({
        inviteId: inviteParam || null,
        designId: designSlug,
        guestName: nm,
        response: rsvpChoice
      });
      msg.textContent = rsvpChoice === 'Attending'
        ? `Thank you, ${nm}! We look forward to celebrating with you.`
        : `Thank you for letting us know, ${nm}. You will be missed!`;
      msg.classList.remove('hidden');
      if (rsvpChoice === 'Attending') burstPhoneFx(t, 36);
      showToast('RSVP response recorded in host dashboard');
    });
  }

  document.getElementById('sim-replay').addEventListener('click', () => renderInvite(activeTheme));
  document.getElementById('sim-sound').addEventListener('click', () => WeddingAudio.toggle());

  WeddingAudio.initYouTube(isThumbMode || isReelMode);
  renderInvite(activeTheme);
})();
