/* ============================================================
   KRAMER — English content for the /en/ mirror
   Everything the French pages hold in French that the build cannot derive: UI words,
   show texts, event records, and a translation of each work's materials. Titles of works,
   shows and artists are never translated (house rule).

   A string missing here falls back to the French original and the build WARNS — the
   site never publishes a half-English line silently. Public repo: nothing private here.
============================================================ */

/* materials ("m") of the works, by their exact French string. Literal, in the artist's own order. */
export const WORK_M = {
  'Chemise, magazines, photomaton de début d’Hivers, lettre à A., Ticket d’Or perdant, résine epoxy': 'Shirt, magazines, photo-booth strip from the start of Hivers, letter to A., losing Ticket d’Or, epoxy resin',
  'Bingo, sac plastique de plage, billes en plastique, bille en céramique': 'Bingo, plastic beach bag, plastic marbles, ceramic marble',
  'Huile, pastel et acrylique sur toile': 'Oil, pastel and acrylic on canvas',
  'Peinture — châssis bois hêtre, toile coton, mixed medium': 'Painting — beech wood stretcher, cotton canvas, mixed medium',
  'Peinture — plexiglass, gesso, autocollants, scotch': 'Painting — Plexiglas, gesso, stickers, tape',
  'Huile sur toile': 'Oil on canvas',
  'Acrylique et huile sur toile': 'Acrylic and oil on canvas',
  'Impression jet d’encre sur papier Epson semi-brillant 240 g, encadré': 'Inkjet print on Epson semi-gloss paper, 240 g, framed',
  'Coupures de magazines, sérigraphie sur passe-partout, cadre en aluminium (avec verre antireflet anti-UV 70*)': 'Magazine cut-outs, screen print on mount board, aluminium frame (with anti-reflective UV 70* glass)',
  'Armoire d’internat en chêne, ossements de mon cheval': 'Oak boarding-school wardrobe, bones of my horse',
  'Bronze': 'Bronze',
  'Peinture acrylique sur PLA, gesso, bois et vis': 'Acrylic paint on PLA, gesso, wood and screws',
  'Peinture acrylique sur PLA, mètre pliant, colle, pigments, coton, acier et collier de serrage': 'Acrylic paint on PLA, folding ruler, glue, pigments, cotton, steel and cable tie',
  'Peinture acrylique sur PLA, colle, bois et vis': 'Acrylic paint on PLA, glue, wood and screws',
  'Peinture acrylique sur PLA, bois, colle, pigments et collier de serrage': 'Acrylic paint on PLA, wood, glue, pigments and cable tie',
  'Peinture acrylique et impression laser sur papier, MDF, PETG': 'Acrylic paint and laser print on paper, MDF, PETG',
  'Peinture acrylique, impression laser sur papier, MDF, PETG': 'Acrylic paint, laser print on paper, MDF, PETG',
  'Peinture acrylique, cire, impression laser sur papier, MDF, PETG': 'Acrylic paint, wax, laser print on paper, MDF, PETG',
  'Bâche en PVC, sangles, boucles métalliques': 'PVC tarpaulin, straps, metal buckles',
  'Ruban adhésif sur boiseries existantes': 'Adhesive tape on the existing wood panelling',
  'Silicone, résine époxy, acrylique, plateau en métal, verre, perle, dents de lait, cheveux, tiroir de frigo, bois, Plexiglass, tablette lumineuse': 'Silicone, epoxy resin, acrylic, metal tray, glass, bead, milk teeth, hair, fridge drawer, wood, Plexiglas, light pad',
  'Silicone, lanière de cuir, étui pour cartouches de rasoir, présentoir à bijoux, clavicules de canard, boucle de ceinture, rallonge de soutien-gorge': 'Silicone, leather strap, razor-cartridge case, jewellery display, duck clavicles, belt buckle, bra extender',
  'Colle PVA sur verre, MDF, aluminium, acier inoxydable': 'PVA glue on glass, MDF, aluminium, stainless steel',
  'Plaques de polystyrène': 'Polystyrene sheets',
  'Métal, technique mixte, résine polyester, résine époxy': 'Metal, mixed media, polyester resin, epoxy resin',
  'Encre, acrylique et époxy sur toile': 'Ink, acrylic and epoxy on canvas',
  'Verre acrylique, tige filetée, matériaux divers': 'Acrylic glass, threaded rod, various materials',
  'Aluminium, tige filetée': 'Aluminium, threaded rod',
  'Textiles, carton, colle, livre': 'Textiles, cardboard, glue, book',
  'Textiles, carton, ruban adhésif, crayon, radiateur, peinture à l’huile': 'Textiles, cardboard, adhesive tape, pencil, radiator, oil paint',
  'Cinq chaussures et boîtes PVC': 'Five shoes and PVC boxes',
  'Calendriers de poche, décorations en forme de cœur et cadre': 'Pocket calendars, heart-shaped decorations and frame',
  'Pince à cheveux en forme de rose et cadre': 'Rose-shaped hair clip and frame',
  'Technique mixte': 'Mixed media',
  'PLA (acide polylactique)': 'PLA (polylactic acid)',
  'Denim Wrangler, boucle de ceinture, papier mâché, peinture acrylique': 'Wrangler denim, belt buckle, papier-mâché, acrylic paint',
  'Encre sur coton': 'Ink on cotton',
  'Tirage argentique': 'Gelatin silver print',
  'Pointe d’argent sur papier': 'Silverpoint on paper',
  'Huile et encre sur toile': 'Oil and ink on canvas',
  'Technique mixte sur toile': 'Mixed media on canvas',
  'Technique mixte, bois': 'Mixed media, wood',
  'Résine époxydique, acier inoxydable': 'Epoxy resin, stainless steel',
  'Huile et fusain sur toile': 'Oil and charcoal on canvas',
};
/* sizes that are not "h × w cm" */
export const WORK_S = {
  '10 pièces uniques · dimensions variables': '10 unique pieces · variable dimensions',
  'dimensions variables': 'variable dimensions', 'Dimensions variables': 'Variable dimensions',
};
export const WORK_E = { 'série « Piss Stories »': 'series “Piss Stories”', 'édition 5/15': 'edition 5/15' };

/* the artist's medium list ("a.medium"), word by word, case-insensitive */
export const MEDIUM = {
  sculpture: 'sculpture', installation: 'installation', peinture: 'painting', dessin: 'drawing', collage: 'collage',
  'sérigraphie': 'screen print', impression: 'print', bois: 'wood', 'technique mixte': 'mixed media', objets: 'objects',
  gravure: 'printmaking', 'performance et vidéo': 'performance and video', pla: 'PLA', 'vidéo': 'video',
  'encre sur coton': 'ink on cotton', photographie: 'photography', silicone: 'silicone', 'acier inoxydable': 'stainless steel',
  'peinture et dessins': 'painting and drawings',
};
export const BASED = {
  'Bâle / Paris': 'Basel / Paris', 'Paris / Séoul': 'Paris / Seoul', 'Zürich / Lausanne': 'Zürich / Lausanne',
  'Vienne / Neumarkt': 'Vienna / Neumarkt',
};
/* labels of the «extra» CV sections that were written in French */
export const CV_LABEL = {
  'Résidences': 'Residencies', 'Presse': 'Press', 'Formation': 'Education', 'Prix': 'Prizes', 'Bourses': 'Grants',
  'Ateliers de médiation': 'Mediation workshops', 'Projets collectifs': 'Collective projects', 'Ateliers': 'Workshops',
  'Foires': 'Fairs', 'Publications et interventions': 'Publications and talks',
};

/* interface words */
export const UI = {
  back: 'Back', contact: 'Contact', home: 'Home', legal: 'Legal notice', byAppointment: 'by appointment',
  language: 'Français', languageName: 'fr',
  artistRegister: 'Artist register', showRegister: 'Exhibition register', home_crumb: 'Home',
  entry: 'Entry', entries: n => `${n} ${n === 1 ? 'entry' : 'entries'}`,
  born: 'Born', residence: 'Based in', inRegister: 'In the register',
  works: 'Works', requestSheet: 'Request the sheet →',
  courtesy: 'Courtesy of the artist', detail: 'detail', photo: 'Photo: ', installationView: 'installation view',
  soloShows: 'Solo exhibitions', groupShows: 'Group exhibitions', press: 'Press', documents: 'Documents',
  withArtists: 'with', groupAtKramer: 'Group exhibitions at Kramer',
  status: { 'à venir': 'upcoming', 'en cours': 'current', 'terminée': 'closed' },
  dates: 'Dates', hours: 'Hours', place: 'Place', curated: 'Curated by', artists: 'Artists', installationViews: 'Installation views', events: 'Events',
  text: 'Text', registry: 'Register', fullRegister: 'Full register', lang_toggle_fr: 'FR', lang_toggle_en: 'EN',
  jobTitle: ['Artist', 'Visual Artist'],
  inquirySubject: 'Request', inquiryHello: 'Hello,', inquiryBody: 'I would like to receive the sheet for the following work:',
};

/* each show: the texts French holds in shows.mjs. `eventLd` overrides the name/description of an
   event's JSON-LD node by the node's @id fragment. */
export const SHOW_EN = {
  KR04: {
    dates: '12 November 2026 – 5 January 2027', hours: 'By appointment',
    desc: '“Visitors, Cruelty, Personal Hygiene” (KR04) — solo exhibition by Hugo Hectus, 12 November 2026 to 5 January 2027.',
    metaDesc: '“Visitors, Cruelty, Personal Hygiene” (KR04) — solo exhibition by Hugo Hectus, 12 November 2026–5 January 2027, by appointment. Kramer, contemporary art gallery, Paris 10th.',
    events: [],
  },
  KR03: {
    dates: '8 – 30 October 2026', hours: 'By appointment', cur: 'Kramer & Erratum',
    desc: '“Magenta Made Me Hardcore” (KR03) — group exhibition of seven artists, curated by Kramer & Erratum, 8 to 30 October 2026.',
    metaDesc: '“Magenta Made Me Hardcore” (KR03) — exhibition, 8–30 October 2026, curated by Kramer & Erratum. Kramer, contemporary art gallery, Paris 10th.',
    events: [{
      kind: 'Performance', title: '<em>Contained / Containing</em> — 22 October 2026, 6:30 pm',
      note: 'Performance by Nicole, as part of the exhibition “Magenta Made Me Hardcore”.',
      views: [
        { cap: 'Nicole, “Contained / Containing”, performance, 22 October 2026.', alt: 'Nicole, “Contained / Containing”, performance, 22 October 2026 — performers in white, audience in the background' },
        { cap: 'Nicole, “Contained / Containing”, performance, 22 October 2026.', alt: 'Nicole, “Contained / Containing”, performance, 22 October 2026 — white legs and heels, water bottles on the floor, mannequins' },
        { cap: 'Nicole, “Contained / Containing”, performance, 22 October 2026.', alt: 'Nicole, “Contained / Containing”, performance, 22 October 2026 — performers in white between clothing rails and mirrors' },
      ],
      eventLd: { '#performance': { name: 'Contained / Containing — performance by Nicole', description: 'Performance by Nicole, as part of the exhibition “Magenta Made Me Hardcore” (KR03).' } },
    }],
  },
  KR02: {
    dates: '28 September – 1 October 2026', hours: 'By appointment',
    cur: 'Shelly Lea Reich & Claire Koron Elat (Angels), curatorial assistant Yäelle Amad',
    desc: '“SELF™” (KR02) — group exhibition of six artists, curated by Shelly Lea Reich & Claire Koron Elat (Angels), curatorial assistant Yäelle Amad, 28 September to 1 October 2026.',
    metaDesc: 'Kramer — contemporary art gallery, Paris 10th. Exhibition “SELF™” (KR02), 28 September–1 October 2026: six artists.',
    events: [{
      kind: 'Opening', title: 'SELF™ — 28 September 2026, 6–9 pm', note: 'Opening of the exhibition “SELF™”.',
      eventLd: { '#vernissage': { name: 'Opening — SELF™', description: 'Opening of the exhibition “SELF™” (KR02).' } },
    }],
  },
  KR01: {
    dates: '25 June – 29 August 2026',
    desc: '“La Bride” (KR01) — group exhibition of ten international artists, 25 June to 29 August 2026.',
    metaDesc: 'Kramer — contemporary art gallery, Paris 10th. Exhibition “La Bride” (KR01), 25 June–29 August 2026: ten international artists.',
    events: [
      {
        kind: 'Screening', title: '<em>Horses in Motion</em> — 29 August 2026, 12–6 pm', meta: ['Curated by Rahel Jung'],
        note: 'Ten video works shown over one afternoon, followed by a dinner.',
        note2: 'The TV Dinner was prepared by Hadya, from 7 pm. The dinner closed the exhibition “La Bride”.',
        eventLd: {
          '#projection': { description: 'Screening programme curated by Rahel Jung — “Horses in Motion”.' },
          '#dinner': { name: 'TV Dinner — Hadya', description: 'TV Dinner by Hadya — closing of the exhibition “La Bride”.' },
        },
      },
      {
        kind: 'Opening', title: 'La Bride — 25 June 2026, 5–9 pm', meta: ['On presentation at the register'],
        note: 'Opening of the exhibition “La Bride”, ten international artists.',
        eventLd: { '#vernissage': { name: 'Opening — La Bride', description: 'Opening of the exhibition “La Bride” (KR01), ten international artists.' } },
      },
    ],
  },
};
