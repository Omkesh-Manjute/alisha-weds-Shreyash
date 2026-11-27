/**
 * Royal E-Invites — 20 Interactive Studio Themes & Demo Content
 */
(function (global) {
  'use strict';

  const FUNCTION_ICONS = {
    mata: '<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 3c1.8 2.2 2.5 3.8 1.6 5.4-.5.9-1.6 1.4-1.6 1.4s-1.1-.5-1.6-1.4C9.5 6.8 10.2 5.2 12 3z"/><path d="M4 13c0 4 3.6 7 8 7s8-3 8-7H4z"/><path d="M8 20h8" stroke-linecap="round"/></svg>',
    haldi: '<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.93 4.93l2.12 2.12M16.95 16.95l2.12 2.12M2 12h3M19 12h3M4.93 19.07l2.12-2.12M16.95 7.05l2.12-2.12" stroke-linecap="round"/></svg>',
    mehendi: '<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" stroke-linecap="round"/></svg>',
    sangeet: '<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>',
    ghat: '<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M8 4h8l-1 3h2a4 4 0 0 1 2 7.46V19a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-4.54A4 4 0 0 1 7 7h2L8 4z"/><path d="M9 12h6" stroke-linecap="round"/></svg>',
    pheras: '<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 2c2.5 3 4 5.8 4 8.5a4 4 0 0 1-8 0c0-1.6.7-3.1 1.6-4.5.2 1.2.8 2 1.4 2.4-.2-2 .2-4.2 1-6.4z"/><path d="M5 17h14M7 20h10" stroke-linecap="round"/></svg>'
  };

  const DEMO = {
    groom: 'Rohan Verma',
    groomParents: 'Mr. Suresh Verma & Mrs. Meera Verma',
    bride: 'Ishita Kapoor',
    brideParents: 'Mr. Arvind Kapoor & Mrs. Priya Kapoor',
    weekday: 'Friday',
    dayNum: '12',
    month: 'February',
    year: '2027',
    fullDate: 'Friday, 12 February 2027',
    muhurat: 'Pheras at 10:30 PM',
    venueName: 'Fateh Prakash Palace',
    venueAddress: 'City Palace Complex, Lake Pichola, Udaipur 313001',
    venueImage: '../assets/venues/fateh-prakash-palace.jpg',
    mapsUrl: 'https://maps.google.com/?q=Fateh+Prakash+Palace+Udaipur',
    mapsEmbedUrl: 'https://www.google.com/maps?q=Fateh+Prakash+Palace,+City+Palace+Complex,+Lake+Pichola,+Udaipur+313001&output=embed',
    closing: 'With love, the Verma & Kapoor families',
    reception: {
      date: 'Saturday, 13 February 2027',
      time: '8:00 PM onwards \u2022 Dinner & dance',
      place: 'Durbar Hall, Fateh Prakash Palace',
      dressCode: 'Black Tie & Sarees'
    },
    functions: [
      { id: 'mata', dayIdx: 0, dayLabel: 'Day 1 \u2022 10 Feb', name: 'Mata Pujan', date: 'Wed, 10 Feb', time: '10:00 AM', place: 'Verma Residence, Fatehpura, Udaipur', dress: 'Traditional wear', color: '#d8c7a3', bg: 'linear-gradient(135deg,#f59e0b,#fde68a)', image: '../assets/functions/func-mata.jpg', objectPos: 'object-center', iconSvg: FUNCTION_ICONS.mata },
      { id: 'haldi', dayIdx: 0, dayLabel: 'Day 1 \u2022 10 Feb', name: 'Haldi', date: 'Wed, 10 Feb', time: '3:00 PM', place: 'Garden Lawns, Fateh Prakash Palace', dress: 'Wear yellow', color: '#eab308', bg: 'linear-gradient(135deg,#facc15,#fef08a)', image: '../assets/functions/func-haldi.jpg', objectPos: 'object-[50%_35%]', iconSvg: FUNCTION_ICONS.haldi },
      { id: 'mehendi', dayIdx: 1, dayLabel: 'Day 2 \u2022 11 Feb', name: 'Mehendi', date: 'Thu, 11 Feb', time: '12:00 Noon', place: 'The Courtyard, Fateh Prakash Palace', dress: 'Wear green', color: '#65a30d', bg: 'linear-gradient(135deg,#84cc16,#d9f99d)', image: '../assets/functions/func-mehendi.jpg', objectPos: 'object-[50%_35%]', iconSvg: FUNCTION_ICONS.mehendi },
      { id: 'sangeet', dayIdx: 1, dayLabel: 'Day 2 \u2022 11 Feb', name: 'Sangeet', date: 'Thu, 11 Feb', time: '7:30 PM', place: 'Darbar Hall, Fateh Prakash Palace', dress: 'Indo-western, purple & pink', color: '#a855f7', bg: 'linear-gradient(135deg,#7e22ce,#ec4899)', image: '../assets/functions/func-sangeet.jpg', objectPos: 'object-[50%_40%]', iconSvg: FUNCTION_ICONS.sangeet },
      { id: 'ghat', dayIdx: 2, dayLabel: 'Day 3 \u2022 12 Feb', name: 'Ghat Sthapana', date: 'Fri, 12 Feb', time: '9:00 AM', place: 'Mandir Courtyard, Fateh Prakash Palace', dress: 'Orange & saffron', color: '#ea580c', bg: 'linear-gradient(135deg,#ea580c,#fdba74)', image: '../assets/functions/func-ghat.jpg', objectPos: 'object-center', iconSvg: FUNCTION_ICONS.ghat },
      { id: 'pheras', dayIdx: 2, dayLabel: 'Day 3 \u2022 12 Feb', name: 'Baraat & Pheras', date: 'Fri, 12 Feb', time: '7:00 PM', place: 'The Mandap, Fateh Prakash Palace', dress: 'Festive red & gold', color: '#991b1b', bg: 'linear-gradient(135deg,#991b1b,#d97706)', image: '../assets/functions/func-pheras.jpg', objectPos: 'object-[50%_45%]', iconSvg: FUNCTION_ICONS.pheras }
    ],
    story: [
      { title: 'First Glance', sub: 'Udaipur Courtyard', image: '../assets/story/story-1.jpg', objectPos: 'object-[50%_62%]', grad: 'linear-gradient(160deg,#f6d5c8,#d99890,#6e1f2f)', motif: 'arch' },
      { title: 'Under the Stars', sub: 'Rooftop Evening', image: '../assets/story/story-2.jpg', objectPos: 'object-[50%_40%]', grad: 'linear-gradient(160deg,#1e1b4b,#4c1d95,#be185d)', motif: 'stars' },
      { title: 'By the Sea', sub: 'Golden Sunset', image: '../assets/story/story-3.jpg', objectPos: 'object-[50%_35%]', grad: 'linear-gradient(160deg,#0e7490,#38bdf8,#fde68a)', motif: 'sea' },
      { title: 'Racing Up Together', sub: 'Palace Steps', image: '../assets/story/story-4.jpg', objectPos: 'object-[50%_38%]', grad: 'linear-gradient(160deg,#b45309,#f59e0b,#fef3c7)', motif: 'steps' },
      { title: 'Forever Begins', sub: 'The Proposal', image: '../assets/story/story-5.jpg', objectPos: 'object-[50%_55%]', grad: 'linear-gradient(160deg,#831843,#db2777,#fbcfe8)', motif: 'rings' }
    ]
  };

  const THEMES = [
    {
      id: '01', designNumber: 'Design 03', slug: 'design-3', name: 'Rose Garden', category: 'classic', categoryLabel: 'Classic Floral', darkTheme: false,
      bg1: '#fbf7f1', bg2: '#fbedf0', main: '#8a1f3d', dark: '#5e0f26', gold: '#b8925a', lightGold: '#ecd6ab', accent: '#e08ea0', soft: '#f9dde3',
      hFont: "'Playfair Display', serif", nFont: "'Pinyon Script', cursive", fontPair: 'Playfair + Pinyon Script',
      openingType: 'rose-gate', openingName: 'Rose Gate', tapHint: 'Tap the rose gate to open',
      dateType: 'bloom-rose', dateName: 'Let It Bloom',
      funcType: 'carousel', funcName: '3D Carousel',
      heroFrame: 'arch-dashed', storyFrame: 'circle', flowerTint: '#e08ea0'
    },
    {
      id: '02', designNumber: 'Design 04', slug: 'design-4', name: 'Royal Emerald', category: 'classic', categoryLabel: 'Classic Floral', darkTheme: false,
      bg1: '#f9f8f1', bg2: '#eef4ee', main: '#0f5a43', dark: '#0a3d2e', gold: '#b08a3e', lightGold: '#ecd9a0', accent: '#d99a8e', soft: '#e3eee6',
      hFont: "'Cormorant Garamond', serif", nFont: "'Cinzel Decorative', serif", fontPair: 'Cormorant + Cinzel Dec.',
      openingType: 'jharokha', openingName: 'Jharokha Window', tapHint: 'Tap the jharokha to open',
      dateType: 'light-diya', dateName: 'Light the Diya',
      funcType: 'carousel', funcName: '3D Carousel',
      heroFrame: 'mughal-dome', storyFrame: 'arch', flowerTint: '#d99a8e'
    },
    {
      id: '03', designNumber: 'Design 05', slug: 'design-5', name: 'Lotus Pastel', category: 'classic', categoryLabel: 'Classic Floral', darkTheme: false,
      bg1: '#fbf8fc', bg2: '#f4ecf7', main: '#6b3a7a', dark: '#4a2556', gold: '#a98552', lightGold: '#ead7b6', accent: '#d79bc0', soft: '#efe2f3',
      hFont: "'Marcellus', serif", nFont: "'Parisienne', cursive", fontPair: 'Marcellus + Parisienne',
      openingType: 'lotus-bloom', openingName: 'Lotus Bloom', tapHint: 'Tap the lotus to bloom',
      dateType: 'brush-petals', dateName: 'Brush the Petals Away',
      funcType: 'carousel', funcName: '3D Carousel',
      heroFrame: 'rounded-rect', storyFrame: 'polaroid', flowerTint: '#d79bc0'
    },
    {
      id: '04', designNumber: 'Design 06', slug: 'design-6', name: 'Marigold Mehendi', category: 'classic', categoryLabel: 'Classic Floral', darkTheme: false,
      bg1: '#fff9ec', bg2: '#fdf0d6', main: '#8a2c0d', dark: '#5e1d08', gold: '#c27f12', lightGold: '#f5d98a', accent: '#f2a03d', soft: '#fde9c4',
      hFont: "'Yeseva One', serif", nFont: "'Amita', cursive", fontPair: 'Yeseva One + Amita',
      openingType: 'genda-curtain', openingName: 'Genda Curtain', tapHint: 'Tap to part the marigolds',
      dateType: 'spin-mandala', dateName: 'Spin the Mandala',
      funcType: 'carousel', funcName: '3D Carousel',
      heroFrame: 'dotted-marigold', storyFrame: 'rounded', flowerTint: '#f2a03d'
    },
    {
      id: '05', designNumber: 'Design 07', slug: 'design-7', name: 'Midnight Gold', category: 'classic', categoryLabel: 'Classic Floral', darkTheme: false,
      bg1: '#f7f1e4', bg2: '#f9efe9', main: '#1c2b55', dark: '#101a38', gold: '#b8924a', lightGold: '#f0dca8', accent: '#d9b6a8', soft: '#e9e4f0',
      hFont: "'Cinzel', serif", nFont: "'Great Vibes', cursive", fontPair: 'Cinzel + Great Vibes',
      openingType: 'shagun-box', openingName: 'Shagun Box', tapHint: 'Tap the shagun box to open',
      dateType: 'place-ring', dateName: 'Place the Ring',
      funcType: 'carousel', funcName: '3D Carousel',
      heroFrame: 'double-rect', storyFrame: 'octagon', flowerTint: '#d9b6a8'
    },
    {
      id: '06', designNumber: 'Design 08', slug: 'design-8', name: 'Peacock Royale', category: 'classic', categoryLabel: 'Classic Floral', darkTheme: false,
      bg1: '#f7faf8', bg2: '#e9f3f3', main: '#0b4f6c', dark: '#073449', gold: '#b08b3a', lightGold: '#ecd8a0', accent: '#6fb3a8', soft: '#e1eff0',
      hFont: "'Prata', serif", nFont: "'Alex Brush', cursive", fontPair: 'Prata + Alex Brush',
      openingType: 'peacock-fan', openingName: 'Peacock Fan', tapHint: 'Tap to spread the feathers',
      dateType: 'break-seal', dateName: 'Break the Seal',
      funcType: 'carousel', funcName: '3D Carousel',
      heroFrame: 'arch-dashed', storyFrame: 'oval', flowerTint: '#6fb3a8'
    },
    {
      id: '07', designNumber: 'Design 09', slug: 'design-9', name: 'Ivory Pearl', category: 'classic', categoryLabel: 'Classic Floral', darkTheme: false,
      bg1: '#fcfbf8', bg2: '#f6f5f0', main: '#3f5246', dark: '#2c3a31', gold: '#a38c5c', lightGold: '#e6dcc4', accent: '#c9b2a2', soft: '#eef0ea',
      hFont: "'Gilda Display', serif", nFont: "'Italianno', cursive", fontPair: 'Gilda Display + Italianno',
      openingType: 'veil-lift', openingName: 'Veil Lift', tapHint: 'Tap to lift the veil',
      dateType: 'draw-heart', dateName: 'Draw a Heart',
      funcType: 'carousel', funcName: '3D Carousel',
      heroFrame: 'pearl-rect', storyFrame: 'gallery', flowerTint: '#c9b2a2'
    },
    {
      id: '08', designNumber: 'Design 10', slug: 'design-10', name: 'Twilight Lanterns', category: 'classic', categoryLabel: 'Classic Floral', darkTheme: false,
      bg1: '#fff8f3', bg2: '#fde9e1', main: '#5a2a5c', dark: '#3c1a3e', gold: '#c0843a', lightGold: '#f6d79a', accent: '#f09a7e', soft: '#fde3d6',
      hFont: "'Italiana', serif", nFont: "'Allura', cursive", fontPair: 'Italiana + Allura',
      openingType: 'moonrise', openingName: 'Moonrise', tapHint: 'Tap the clouds to see the moon',
      dateType: 'release-lanterns', dateName: 'Release the Lanterns',
      funcType: 'carousel', funcName: '3D Carousel',
      heroFrame: 'moon-window', storyFrame: 'circle', flowerTint: '#f09a7e'
    },
    {
      id: '09', designNumber: 'Design 11', slug: 'design-11', name: 'Kumkum Red', category: 'classic', categoryLabel: 'Classic Floral', darkTheme: false,
      bg1: '#fffaf3', bg2: '#fdeee4', main: '#a3122a', dark: '#6e0a1b', gold: '#c08a24', lightGold: '#f6dc95', accent: '#e2725b', soft: '#fbe3d8',
      hFont: "'Rozha One', serif", nFont: "'Berkshire Swash', cursive", fontPair: 'Rozha One + Berkshire',
      openingType: 'chunri-unfold', openingName: 'Chunri Unfold', tapHint: 'Tap to unfold the chunri',
      dateType: 'turn-page', dateName: 'Turn the Page',
      funcType: 'carousel', funcName: '3D Carousel',
      heroFrame: 'double-rect', storyFrame: 'gold-frame', flowerTint: '#e2725b'
    },
    {
      id: '10', designNumber: 'Design 12', slug: 'design-12', name: 'Spring Butterfly', category: 'classic', categoryLabel: 'Classic Floral', darkTheme: false,
      bg1: '#fbfdf9', bg2: '#eef7f1', main: '#3d6b5a', dark: '#284a3e', gold: '#c0944a', lightGold: '#f0dfae', accent: '#f4a98c', soft: '#e6f3ec',
      hFont: "'DM Serif Display', serif", nFont: "'Dancing Script', cursive", fontPair: 'DM Serif + Dancing Script',
      openingType: 'butterflies', openingName: 'Butterflies Fly Away', tapHint: 'Tap to set the butterflies free',
      dateType: 'open-garden', dateName: 'Open the Garden',
      funcType: 'carousel', funcName: '3D Carousel',
      heroFrame: 'arch-dashed', storyFrame: 'oval', flowerTint: '#f4a98c'
    },
    {
      id: '11', designNumber: 'Design 13', slug: 'design-13', name: 'Noir Champagne', category: 'luxury', categoryLabel: 'Luxury Edition', darkTheme: true,
      bg1: '#0b0a09', bg2: '#151311', main: '#1c1a17', dark: '#0e0d0b', gold: '#c8a96a', lightGold: '#ecd9b0', accent: '#d9c3a0', soft: '#efe6d6',
      hFont: "'Bodoni Moda', serif", nFont: "'Petit Formal Script', cursive", fontPair: 'Bodoni Moda + Petit Formal',
      openingType: 'black-envelope', openingName: 'Black Envelope', tapHint: 'Tap the envelope to open',
      dateType: 'scratch-gold', dateName: 'Scratch the Gold',
      funcType: 'timeline', funcName: 'Vertical Timeline',
      heroFrame: 'double-rect', storyFrame: 'gold-frame', flowerTint: '#d9c3a0'
    },
    {
      id: '12', designNumber: 'Design 14', slug: 'design-14', name: 'Burgundy Opulence', category: 'luxury', categoryLabel: 'Luxury Edition', darkTheme: true,
      bg1: '#2a0610', bg2: '#4a0b1d', main: '#5c0f22', dark: '#3a0816', gold: '#c9906b', lightGold: '#f0cdb4', accent: '#e8a0a8', soft: '#f6e1dc',
      hFont: "'Cormorant SC', serif", nFont: "'Tangerine', cursive", fontPair: 'Cormorant SC + Tangerine',
      openingType: 'theatre-curtains', openingName: 'Theatre Curtains', tapHint: 'Tap to raise the curtains',
      dateType: 'pop-champagne', dateName: 'Pop the Champagne',
      funcType: 'flip-grid', funcName: '3D Flip Cards',
      heroFrame: 'arch-dashed', storyFrame: 'oval', flowerTint: '#e8a0a8'
    },
    {
      id: '13', designNumber: 'Design 15', slug: 'design-15', name: 'Sapphire Silver', category: 'luxury', categoryLabel: 'Luxury Edition', darkTheme: true,
      bg1: '#06132e', bg2: '#10295c', main: '#0f2a5c', dark: '#08193a', gold: '#aeb8c8', lightGold: '#e3e9f2', accent: '#8fb0e8', soft: '#e6edf8',
      hFont: "'Marcellus SC', serif", nFont: "'Sacramento', cursive", fontPair: 'Marcellus SC + Sacramento',
      openingType: 'shatter-glass', openingName: 'Shattering Frosted Glass', tapHint: 'Tap the glass to shatter it',
      dateType: 'connect-stars', dateName: 'Connect the Stars',
      funcType: 'day-tabs', funcName: 'Day Tabs',
      heroFrame: 'mughal-dome', storyFrame: 'gold-frame', flowerTint: '#8fb0e8'
    },
    {
      id: '14', designNumber: 'Design 16', slug: 'design-16', name: 'Ivory Marble', category: 'luxury', categoryLabel: 'Luxury Edition', darkTheme: false,
      bg1: '#f8f6f2', bg2: '#ece8e1', main: '#2b2b2b', dark: '#111111', gold: '#b8945a', lightGold: '#ead9b4', accent: '#c9b28f', soft: '#f2eee8',
      hFont: "'Playfair Display SC', serif", nFont: "'Italiana', serif", fontPair: 'Playfair SC + Italiana',
      openingType: 'marble-doors', openingName: 'Sliding Marble Doors', tapHint: 'Tap to slide the marble doors',
      dateType: 'turn-hourglass', dateName: 'Turn the Hourglass',
      funcType: 'card-deck', funcName: 'Stacked Card Deck',
      heroFrame: 'double-rect', storyFrame: 'gallery', flowerTint: '#c9b28f'
    },
    {
      id: '15', designNumber: 'Design 17', slug: 'design-17', name: 'Blush Rose Gold', category: 'luxury', categoryLabel: 'Luxury Edition', darkTheme: false,
      bg1: '#fbeae8', bg2: '#f8dedb', main: '#8a4b55', dark: '#5e2d36', gold: '#c8896f', lightGold: '#f2cdbd', accent: '#e9a7a7', soft: '#fbe4e2',
      hFont: "'Della Respira', serif", nFont: "'Corinthia', cursive", fontPair: 'Della Respira + Corinthia',
      openingType: 'fan-cards', openingName: 'Fan of Cards', tapHint: 'Tap to fan out the cards',
      dateType: 'peel-sticker', dateName: 'Peel the Sticker',
      funcType: 'film-strip', funcName: 'Film Strip Polaroids',
      heroFrame: 'oval-frame', storyFrame: 'circle', flowerTint: '#e9a7a7'
    },
    {
      id: '16', designNumber: 'Design 18', slug: 'design-18', name: 'Plum Amethyst', category: 'luxury', categoryLabel: 'Luxury Edition', darkTheme: true,
      bg1: '#1d0a29', bg2: '#3a1652', main: '#3e1a52', dark: '#250d33', gold: '#c9a24a', lightGold: '#f0dca0', accent: '#b98be0', soft: '#efe4f7',
      hFont: "'Gloock', serif", nFont: "'Imperial Script', cursive", fontPair: 'Gloock + Imperial Script',
      openingType: 'gold-iris', openingName: 'Gold Iris', tapHint: 'Tap to open the iris',
      dateType: 'flashlight-dark', dateName: 'Find It in the Dark',
      funcType: 'accordion', funcName: 'Accordion List',
      heroFrame: 'rounded-rect', storyFrame: 'circle', flowerTint: '#b98be0'
    },
    {
      id: '17', designNumber: 'Design 19', slug: 'design-19', name: 'Sandstone Sunset', category: 'luxury', categoryLabel: 'Luxury Edition', darkTheme: false,
      bg1: '#fbefe0', bg2: '#f6dfc6', main: '#7a2a1a', dark: '#521a0f', gold: '#c08a2e', lightGold: '#f3d79a', accent: '#e2895a', soft: '#f7e2cc',
      hFont: "'Arapey', serif", nFont: "'Kaushan Script', cursive", fontPair: 'Arapey + Kaushan Script',
      openingType: 'rangoli-draw', openingName: 'Rangoli Draws Itself', tapHint: 'Tap to draw the rangoli',
      dateType: 'raise-sun', dateName: 'Raise the Sun',
      funcType: 'tickets', funcName: 'Boarding-Pass Tickets',
      heroFrame: 'mughal-dome', storyFrame: 'arch', flowerTint: '#e2895a'
    },
    {
      id: '18', designNumber: 'Design 20', slug: 'design-20', name: 'Ocean Pearl', category: 'luxury', categoryLabel: 'Luxury Edition', darkTheme: true,
      bg1: '#04232a', bg2: '#0b4651', main: '#0b4a55', dark: '#062f37', gold: '#c9b98f', lightGold: '#f1ead6', accent: '#7fd0cf', soft: '#e3f3f2',
      hFont: "'Fraunces', serif", nFont: "'Ballet', cursive", fontPair: 'Fraunces + Ballet',
      openingType: 'oyster-pearl', openingName: 'Oyster and Pearl', tapHint: 'Tap to open the oyster',
      dateType: 'wave-wash', dateName: 'Let the Wave Wash',
      funcType: 'envelopes', funcName: 'Wax-Sealed Envelopes',
      heroFrame: 'oval-frame', storyFrame: 'oval', flowerTint: '#7fd0cf'
    },
    {
      id: '19', designNumber: 'Design 21', slug: 'design-21', name: 'Sage and Gold', category: 'luxury', categoryLabel: 'Luxury Edition', darkTheme: false,
      bg1: '#eef3ea', bg2: '#e2ece0', main: '#3f5a45', dark: '#2a3e2f', gold: '#b4975a', lightGold: '#e9dcb5', accent: '#9cb89a', soft: '#e7efe5',
      hFont: "'Libre Caslon Display', serif", nFont: "'WindSong', cursive", fontPair: 'Libre Caslon + WindSong',
      openingType: 'wreath-grows', openingName: 'Wreath Grows', tapHint: 'Tap to grow the wreath',
      dateType: 'unfold-card', dateName: 'Unfold the Card',
      funcType: 'medallions', funcName: 'Medallion Switcher',
      heroFrame: 'rounded-rect', storyFrame: 'rounded', flowerTint: '#9cb89a'
    },
    {
      id: '20', designNumber: 'Design 22', slug: 'design-22', name: 'Jade Palace', category: 'luxury', categoryLabel: 'Luxury Edition', darkTheme: true,
      bg1: '#04261d', bg2: '#0b4637', main: '#0d4a3a', dark: '#072e24', gold: '#d1a84a', lightGold: '#f3dd9c', accent: '#e07a6a', soft: '#e2f1ea',
      hFont: "'Forum', serif", nFont: "'Birthstone Bounce', cursive", fontPair: 'Forum + Birthstone Bounce',
      openingType: 'glass-cloche', openingName: 'Glass Cloche', tapHint: 'Tap to lift the glass dome',
      dateType: 'strike-gong', dateName: 'Strike the Gong',
      funcType: 'carousel', funcName: '3D Carousel',
      heroFrame: 'mughal-dome', storyFrame: 'arch', flowerTint: '#e07a6a'
    }
  ];

  function getMiniMotifSvg(t, cls) {
    const g = t.lightGold;
    const m = t.main;
    const a = t.accent;
    const svgClass = cls || 'w-24 h-20 drop-shadow-md float-slow';
    const map = {
      'rose-gate': `<path d="M22 68V34a22 22 0 0 1 44 0v34Z" fill="${m}" stroke="${g}" stroke-width="2"/><line x1="44" y1="12" x2="44" y2="68" stroke="${g}" stroke-width="1.5"/><circle cx="44" cy="40" r="8" fill="${g}"/><circle cx="24" cy="24" r="5" fill="${a}"/><circle cx="64" cy="24" r="5" fill="${a}"/>`,
      'jharokha': `<path d="M20 68V34a24 24 0 0 1 48 0v34Z" fill="${m}" stroke="${g}" stroke-width="2"/><path d="M28 68V36a16 16 0 0 1 32 0v32" fill="none" stroke="${g}" stroke-dasharray="3 3"/><circle cx="44" cy="40" r="7" fill="${g}"/><rect x="16" y="66" width="56" height="5" rx="2" fill="${g}"/>`,
      'lotus-bloom': `<ellipse cx="44" cy="64" rx="28" ry="7" fill="${a}" opacity="0.45"/><path d="M44 18 C32 34 32 52 44 60 C56 52 56 34 44 18Z" fill="${a}" stroke="${g}" stroke-width="1.2"/><path d="M44 60 C24 54 20 36 28 24 C36 32 38 48 44 60Z" fill="${m}" opacity="0.75"/><path d="M44 60 C64 54 68 36 60 24 C52 32 50 48 44 60Z" fill="${m}" opacity="0.75"/>`,
      'genda-curtain': `<rect x="14" y="10" width="60" height="8" rx="3" fill="#2f7d32"/><g fill="${a}">${[20,30,40,50,60,70].map(x => `<circle cx="${x}" cy="26" r="3.5"/><circle cx="${x}" cy="36" r="3.5"/><circle cx="${x}" cy="46" r="3.5"/><circle cx="${x}" cy="56" r="3.5"/>`).join('')}</g>`,
      'shagun-box': `<rect x="20" y="30" width="48" height="36" rx="4" fill="${m}" stroke="${g}" stroke-width="1.8"/><rect x="18" y="24" width="52" height="10" rx="3" fill="${m}" stroke="${g}" stroke-width="1.5"/><rect x="41" y="24" width="6" height="42" fill="${g}"/><path d="M44 24 C34 12 26 22 44 24 C62 22 54 12 44 24Z" fill="${g}"/>`,
      'peacock-fan': `<g stroke="${g}" stroke-width="1.2">${[-60,-35,-12,12,35,60].map(d => `<ellipse cx="44" cy="30" rx="6" ry="22" fill="${a}" opacity="0.75" transform="rotate(${d} 44 58)"/>`).join('')}</g><path d="M30 68V42a14 14 0 0 1 28 0v26Z" fill="#fffdf9" stroke="${m}" stroke-width="2"/>`,
      'veil-lift': `<path d="M24 68V34a20 20 0 0 1 40 0v34Z" fill="#ffffff" stroke="${g}" stroke-width="1.8"/><path d="M22 24 Q44 12 66 24 L62 66 Q44 58 26 66 Z" fill="${a}" opacity="0.35" stroke="${g}" stroke-dasharray="2 2"/>`,
      'moonrise': `<circle cx="44" cy="38" r="18" fill="${g}" opacity="0.9"/><ellipse cx="30" cy="48" rx="16" ry="9" fill="#ffe6df" opacity="0.9"/><ellipse cx="56" cy="52" rx="18" ry="10" fill="#ffe6df" opacity="0.88"/>`,
      'chunri-unfold': `<rect x="20" y="18" width="48" height="48" rx="4" fill="${m}" stroke="${g}" stroke-width="2"/><path d="M20 18 L68 66 M68 18 L20 66" stroke="${g}" stroke-width="1.6"/><circle cx="44" cy="42" r="9" fill="${g}"/>`,
      'butterflies': `<path d="M26 68V36a18 18 0 0 1 36 0v32Z" fill="#ffffff" stroke="${m}" stroke-dasharray="3 2"/><g fill="${a}"><ellipse cx="34" cy="32" rx="6" ry="4"/><ellipse cx="54" cy="42" rx="6" ry="4"/><ellipse cx="40" cy="52" rx="5" ry="3.5"/></g>`,
      'black-envelope': `<rect x="16" y="24" width="56" height="38" rx="4" fill="#181614" stroke="${g}" stroke-width="1.8"/><path d="M16 24 L44 45 L72 24" fill="none" stroke="${g}" stroke-width="1.5"/><circle cx="44" cy="45" r="5" fill="${g}"/>`,
      'theatre-curtains': `<rect x="16" y="14" width="26" height="54" rx="2" fill="${m}" stroke="${g}" stroke-width="1.2"/><rect x="46" y="14" width="26" height="54" rx="2" fill="${m}" stroke="${g}" stroke-width="1.2"/><path d="M14 14 Q44 24 74 14" fill="${t.dark}" stroke="${g}" stroke-width="1.5"/>`,
      'shatter-glass': `<rect x="22" y="16" width="44" height="52" rx="4" fill="#dce7f7" opacity="0.85" stroke="${g}" stroke-width="1.8"/><path d="M44 42 L24 20 M44 42 L64 24 M44 42 L62 64 M44 42 L26 62" stroke="#ffffff" stroke-width="1.4"/>`,
      'marble-doors': `<rect x="20" y="16" width="23" height="52" fill="#fcfbf8" stroke="${g}" stroke-width="1.8"/><rect x="45" y="16" width="23" height="52" fill="#fcfbf8" stroke="${g}" stroke-width="1.8"/><line x1="39" y1="36" x2="39" y2="48" stroke="${g}" stroke-width="2.5"/><line x1="49" y1="36" x2="49" y2="48" stroke="${g}" stroke-width="2.5"/>`,
      'fan-cards': `<rect x="26" y="20" width="36" height="46" rx="5" fill="#fff5f4" stroke="${g}" stroke-width="1.4" transform="rotate(-14 44 60)"/><rect x="26" y="20" width="36" height="46" rx="5" fill="#fff5f4" stroke="${g}" stroke-width="1.4" transform="rotate(14 44 60)"/><rect x="26" y="20" width="36" height="46" rx="5" fill="#ffffff" stroke="${g}" stroke-width="1.8"/>`,
      'gold-iris': `<circle cx="44" cy="42" r="24" fill="${m}" stroke="${g}" stroke-width="3"/><circle cx="44" cy="42" r="10" fill="${t.dark}" stroke="${g}" stroke-width="1.2"/>`,
      'rangoli-draw': `<circle cx="44" cy="42" r="24" fill="none" stroke="${g}" stroke-dasharray="3 3" stroke-width="1.8"/><circle cx="44" cy="42" r="15" fill="${a}" opacity="0.5"/><circle cx="44" cy="42" r="8" fill="#fffdf9" stroke="${m}" stroke-width="1.5"/>`,
      'oyster-pearl': `<ellipse cx="44" cy="48" rx="24" ry="15" fill="#cfe9e9" stroke="${g}" stroke-width="1.5"/><circle cx="44" cy="40" r="8" fill="#ffffff" stroke="${g}" stroke-width="1.2"/>`,
      'wreath-grows': `<circle cx="44" cy="42" r="22" fill="none" stroke="${m}" stroke-width="2.2" stroke-dasharray="5 3"/><circle cx="44" cy="42" r="14" fill="#ffffff" stroke="${g}" stroke-width="1.5"/>`,
      'glass-cloche': `<path d="M24 58V38a20 20 0 0 1 40 0v20Z" fill="rgba(255,255,255,0.18)" stroke="${g}" stroke-width="1.8"/><circle cx="44" cy="15" r="3.5" fill="${g}"/><rect x="20" y="58" width="48" height="6" rx="3" fill="${g}"/>`
    };
    return `<svg viewBox="0 0 88 80" class="${svgClass}" aria-hidden="true">${map[t.openingType] || ''}</svg>`;
  }

  global.STUDIO_ENGINE_DATA = {
    DEMO,
    THEMES,
    getMiniMotifSvg
  };
})(window);
