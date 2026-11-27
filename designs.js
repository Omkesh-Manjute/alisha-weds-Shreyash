/**
 * Royal E-Invites — Showcase Catalog Configuration
 * ---------------------------------------------------------------------------
 * Combines our bespoke signature templates (Design 01–02) with all 20
 * interactive studio themes (Design 03–22) from STUDIO_ENGINE_DATA.
 */
window.STUDIO_CONTACT = {
  brand: 'Royal E-Invites',
  phoneDisplay: '+91 83297 76361',
  phoneRaw: '918329776361',
  telHref: 'tel:+918329776361'
};

(function () {
  const baseDesigns = [
    {
      id: 'design-1',
      number: 'Design 01',
      title: 'Classic Gatefold & Countdown',
      category: 'Classic',
      subtitle: 'Interactive Door Entrance • Schedule & Map',
      description:
        'A timeless ivory and crimson digital invitation featuring an animated gatefold opening, live wedding countdown, ceremony itinerary, calendar save (.ics), and venue directions.',
      path: './design-1/',
      previewType: 'opening',
      previewImage: './assets/previews/design-1.jpg',
      motionPoster: './assets/previews/design-1.jpg',
      previewVideo: './assets/motion/design-1.mp4',
      previewAlt: 'Design 01 (Classic Gatefold & Countdown) front opening preview',
      previewObjectPos: 'object-center',
      previewHeading: 'Classic Gatefold',
      previewSubheading: 'Interactive Door Sample',
      previewMonogram: 'S&A',
      badge: 'Popular Choice',
      highlights: [
        'Gatefold Opening',
        'Live Countdown',
        'Add to Calendar',
        'Background Music'
      ],
      shareMessage:
        'Check out Design 01 (Classic Gatefold) from Royal E-Invites:'
    },
    {
      id: 'design-2',
      number: 'Design 02',
      title: 'Royal Wax-Seal Envelope',
      category: 'Motion Envelope',
      subtitle: 'Couple Video Arch • Scratch-to-Reveal Date',
      description:
        'An interactive 4-flap envelope with a monogrammed wax seal, looping couple video inside an editorial arch, scratch-to-reveal wedding dates, animated timeline, and live map.',
      path: './design-2/',
      previewType: 'opening',
      previewImage: './assets/previews/design-2.jpg',
      motionPoster: './assets/previews/design-2.jpg',
      previewVideo: './assets/motion/design-2.mp4',
      previewAlt: 'Design 02 (Royal Wax-Seal Envelope) front opening preview',
      previewObjectPos: 'object-[50%_72%]',
      previewHeading: 'Royal Wax-Seal',
      previewSubheading: 'Motion Video Sample',
      previewMonogram: 'S&A',
      badge: 'Signature Edition',
      highlights: [
        '4-Flap Wax Seal',
        'Motion Video Hero',
        'Scratch-to-Reveal',
        'WhatsApp Share'
      ],
      shareMessage:
        'Check out Design 02 (Royal Wax-Seal Envelope) from Royal E-Invites:'
    }
  ];

  const studioThemes = Array.isArray(window.STUDIO_ENGINE_DATA?.THEMES)
    ? window.STUDIO_ENGINE_DATA.THEMES
    : [];

  const studioDesigns = studioThemes.map((t) => ({
    id: t.slug,
    number: t.designNumber,
    title: t.name,
    category: t.categoryLabel,
    subtitle: `${t.openingName} • ${t.dateName}`,
    description: `Interactive ${t.categoryLabel.toLowerCase()} digital invitation featuring a ${t.openingName.toLowerCase()} opening, ${t.dateName.toLowerCase()} date reveal, ${t.funcName.toLowerCase()} festivities, live countdown, map, and RSVP.`,
    path: `./${t.slug}/`,
    previewType: 'opening',
    previewImage: `./assets/previews/${t.slug}.jpg`,
    previewVideo: `./assets/motion/${t.slug}.mp4`,
    previewAlt: `${t.designNumber} (${t.name}) front opening preview`,
    theme: t,
    badge: t.categoryLabel,
    highlights: [
      t.openingName,
      t.dateName,
      t.funcName,
      'Raga Melody'
    ],
    shareMessage: `Check out ${t.designNumber} (${t.name}) from Royal E-Invites:`
  }));

  const customRajasthani = {
    id: 'design-23',
    number: 'Design 23',
    title: 'Rajputana Haveli',
    category: 'Rajasthani Royal',
    subtitle: 'Haveli Pol Doors • Kalash Reveal',
    description:
      'Royal Rajasthani digital invitation with carved brass-studded Haveli doors, floating Udaipur palace Jharokha arch, brass Kalash reveal, Prem Katha deck, and animated route.',
    path: './design-23/',
    previewType: 'opening',
    previewImage: './assets/previews/design-23.jpg',
    motionPoster: './assets/previews/design-23.jpg',
    previewVideo: './assets/motion/design-23.mp4',
    previewAlt: 'Design 23 (Rajputana Haveli) Rajasthani royal doors front opening preview',
    theme: {
      main: '#8c1d2b',
      gold: '#c89438',
      accent: '#0f5257',
      bg1: '#fdf8f0'
    },
    highlights: [
      'Haveli Doors',
      'Kalash Reveal',
      'Day Itinerary',
      'Royal Song'
    ],
    shareMessage: 'Check out Design 23 (Rajputana Haveli) from Royal E-Invites:'
  };

  window.WEDDING_DESIGNS = [...baseDesigns, ...studioDesigns, customRajasthani];
})();
