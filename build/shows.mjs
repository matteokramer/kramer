/* ============================================================
   KRAMER — the register of shows
   One entry per exhibition, newest first. build/build.mjs derives the rest:
   the show pages, /expositions/, /artistes/, the home page's registers, carousel,
   JSON-LD and meta descriptions, and the sitemap.

   It lives here rather than in index.html beside ARTISTS because it carries prose
   and event records the home page never reads at runtime — index.html ships to
   every visitor.

   Fields
     code, slug, title       registry code (KR02), URL slug, title as shown
     from, to                ISO dates. STATUS IS NOT STORED: à venir / en cours /
                             terminée is derived from these and today's date
                             (Europe/Paris), so it cannot go stale in the data
     dates                   display form, «28 septembre – 1er octobre 2026»
     hours, cur              optional: opening hours; curators («Commissariat · …»)
     desc                    JSON-LD description
     metaDesc                optional <meta> description override for the show page
     org                     optional extra organizers (JSON-LD nodes, beside the gallery)
     artists                 names, in the order announced. A name matching an ARTISTS
                             record links to that artist's page and puts the show in
                             their «Au registre» line; any other name is plain text.
                             This is the ONLY place show membership is recorded.
     prose {fr, en}          optional statement (HTML paragraphs), FR/EN toggle
     views [{f, alt, car}]   installation views, files in images/installation/.
                             car:1 puts a view in the home-page carousel while the
                             show is the current one
     workSlides [{artist, f}] optional: individual work plates (images/works/) added to
                             the home-page carousel while the show is the current one,
                             after any car:1 installation views. artist is an ARTISTS
                             slug, f one of that work's image filenames (its own tombstone
                             caption — artist, title, date, medium, size, credit — becomes
                             the slide's alt text)
     events [...]            vernissage, screening, dinner, performance… see the entries below.
                             An event can carry views [{f, alt, cap, ph}]: its own photos
                             (images/installation/), captioned individually
                             Once their day has passed they also fill the home
                             page's Registre des événements
     press [{d, pub, t, by, url}]
                             coverage — d is YYYY, YYYY-MM or YYYY-MM-DD. Rendered
                             newest first, and only when the list is not empty.
                             ARTISTS records take the same optional press:[]
     docs [{t, url}]         the gallery's own documents (press release, invitation)

   Strings named html (title, meta, note, prog) are inserted as written; the rest
   is escaped. Everything here is public — this folder is a public repo.
============================================================ */
const SITE = 'https://kramer.paris';
const U1 = `${SITE}/expositions/kr01-la-bride/`;
const U2 = `${SITE}/expositions/kr02-self/`;
const U3 = `${SITE}/expositions/kr03-magenta-made-me-hardcore/`;

export const SHOWS = [
  {
    code: 'KR04', slug: 'kr04-visitors-cruelty-personal-hygiene', title: 'Visitors, Cruelty, Personal Hygiene',
    from: '2026-11-12', to: '2027-01-05',
    dates: '12 novembre 2026 – 5 janvier 2027', hours: 'Sur rendez-vous',
    desc: '« Visitors, Cruelty, Personal Hygiene » (KR04) — exposition personnelle de Hugo Hectus, du 12 novembre 2026 au 5 janvier 2027.',
    metaDesc: "« Visitors, Cruelty, Personal Hygiene » (KR04) — exposition personnelle de Hugo Hectus, 12 novembre 2026–5 janvier 2027, sur rendez-vous. Kramer, galerie d'art contemporain, Paris 10e.",
    artists: ['Hugo Hectus'],
    prose: {
      fr: `
          <p>Dans la campagne italienne du XVII<sup>e</sup> siècle, un paysan de douze ans fait l’expérience de la beauté. Caché dans les fougères, il voit une jeune aristocrate descendre d’un carrosse, soulever ses jupes et s’accroupir en riant pour pisser. Un homme, resté à l’intérieur, la regarde aussi. Dans <em>Le Roi du bois</em> (1996), Pierre Michon décrit ainsi deux expériences du regard : l’une légitime, vulgaire, presque de droit ; l’autre honteuse, perverse et clandestine.</p>
          <p>Thigmotaxie est cette tendance qu’ont certains animaux à rechercher le contact des surfaces. Des rampants traversent rapidement les espaces ouverts pour rejoindre les parois, les fentes, les interstices. Ils s’y pressent, s’y empilent les uns contre les autres, dans un besoin viscéral. Leurs antennes leur permettent de suivre les cloisons et de s’orienter dans l’espace, à la manière dont certains amants préfèreront dormir proche du mur pour se sentir rassuré. Il y a une hantise à ne pas voir, mais aussi une excitation à ce que la vue s’arrête. Être si près que l’on tombe dans l’abstraction.</p>
          <p>L’enfant accroupi ne voit pas le sexe, il le devine en apercevant le jet de pisse.<br>Le cafard ne voit pas la pièce, il la projette par son contact avec le mur.</p>
          <p>Dans un sous-sol à Berlin il y a quelques années, je discutais avec quelqu’un assis sur une banquette collante en Skaï, coincé entre un mur et un écran de télévision. En face de moi, à contre-jour, une silhouette me regardait depuis l’encadrement d’une porte absente. Une lumière verte venait de derrière lui. Je ne pouvais que distinguer le mouvement lent de sa main branlante et, par intervalles, la braise d’une cigarette rougissant au milieu de son visage absent. Je continuais à parler. Je demeurais en ma sécurité à l’idée de savoir que dans les salles adjacentes, d’autres hommes, tout aussi disponibles, étaient à genoux, collés contre d’autres murs.</p>
          <p>La veille du vernissage, revient encore cette réflexion sur la condition du cafard. Que voit-il encore une fois dans les plis, dans le <em>centre</em> ? Variations de lumière, d’opacité, rétention de l’information. Et ce désir viscéral d’être aveuglé par le blanc.</p>
          <p>Chez Michon, le petit gardien de porcs déclarait : « J’ai peint pour être prince. » Aujourd’hui, une blatte américaine d’environ 12,5 mm de haut peut traverser une fente de 3 mm, en comprimant son corps de 40 à 60 %.</p>
          <p>— Hugo Hectus</p>
`,
      en: `
          <p>In the 17th-century Italian countryside, a twelve-year-old peasant experiences beauty. Hidden in the ferns, he sees a young aristocrat step down from a carriage, lift her skirts and squat down laughing to piss. A man, still in the carriage, watches her too. In <em>Le Roi du bois</em> (1996), Pierre Michon thus describes two experiences of looking: one legitimate, vulgar, almost by right; the other shameful, perverse and clandestine.</p>
          <p>Thigmotaxis is the tendency some animals have to seek contact with surfaces. Crawling things, crossing open spaces quickly to reach walls, cracks, interstices. They press in, pile up against one another, out of a visceral need. Their antennae allow them to follow partitions and orient themselves in space, much as some lovers prefer to sleep close to the wall to feel reassured. There is a haunting in not seeing, but also an excitement in where the view stops. To be so close that one falls into abstraction.</p>
          <p>The crouching child does not see her sex, he guesses it from the stream of piss.<br>The cockroach does not see the room, it projects it through its contact with the wall.</p>
          <p>A few years ago in a basement in Berlin, I was talking with someone while sitting on a sticky vinyl bench, wedged between a wall and a television screen. Opposite us, backlit, a silhouette was staring at me from the frame of an absent door. A green light came from behind him. I could only make out the slow movement of his jerking hand and, at intervals, the ember of a cigarette reddening in the middle of his absent face. I kept talking. I remained in my safety at the thought that in the adjacent rooms, other men, just as available, were on their knees, pressed against other walls.</p>
          <p>The night before the opening, this thought about the condition of the cockroach returns again. What can it still see once inside the folds, in the <em>center</em>? Variations of light, opacity, retention of information. And this visceral desire to be blinded by white.</p>
          <p>In Michon, the little swineherd declares: “I painted to be a prince.” Today, an American cockroach approximately 12.5 mm high can pass through a 3 mm gap by compressing its body by 40 to 60%.</p>
          <p>— Hugo Hectus</p>
`,
    },
    views: [
    { f: "kr04-inst-01-hectus.jpg", ph: 'Mischa Schlegel', car: 1, alt: "Vue d'installation de «Visitors, Cruelty, Personal Hygiene», KRAMER — œuvres de Hugo Hectus" },
    { f: "kr04-inst-02-hectus.jpg", ph: 'Mischa Schlegel', car: 1, alt: "Vue d'installation de «Visitors, Cruelty, Personal Hygiene», KRAMER — œuvres de Hugo Hectus" },
    { f: "kr04-inst-03-hectus.jpg", ph: 'Mischa Schlegel', car: 1, alt: "Vue d'installation de «Visitors, Cruelty, Personal Hygiene», KRAMER — œuvres de Hugo Hectus" },
    { f: "kr04-inst-04-hectus.jpg", ph: 'Mischa Schlegel', car: 1, alt: "Vue d'installation de «Visitors, Cruelty, Personal Hygiene», KRAMER — œuvres de Hugo Hectus" },
    { f: "kr04-inst-05-hectus.jpg", ph: 'Mischa Schlegel', car: 1, alt: "Vue d'installation de «Visitors, Cruelty, Personal Hygiene», KRAMER — œuvres de Hugo Hectus" },
    { f: "kr04-inst-06-hectus.jpg", ph: 'Mischa Schlegel', car: 1, alt: "Vue d'installation de «Visitors, Cruelty, Personal Hygiene», KRAMER — œuvres de Hugo Hectus" },
    ],
    events: [],
    press: [], docs: [],
  },
  {
    code: 'KR03', slug: 'kr03-magenta-made-me-hardcore', title: 'Magenta Made Me Hardcore',
    from: '2026-10-08', to: '2026-10-30',
    dates: '8 – 30 octobre 2026', hours: 'Sur rendez-vous',
    cur: 'Kramer & Erratum',
    desc: '« Magenta Made Me Hardcore » (KR03) — exposition collective de sept artistes, commissariat Kramer & Erratum, du 8 au 30 octobre 2026.',
    org: [{ '@type': 'Organization', name: 'Erratum' }],
    artists: ['Alexis Puget', 'Caroline Ventura', 'Enam Granoth', 'Hyewon Mia Lee', 'Luka Naujoks', 'Nicole', 'Yeva Khrapova'],
    prose: {
      fr: `
          <p>L'odeur du maïs grillé se mêle à une sirène d'ambulance. Je descends faire du lèche-vitrines. Pendant que je me demande si les costumes en vitrine sont pour un mariage ou pour un enterrement, un grain brûlé se coince entre mes dents.</p>
          <p>Toujours un tel boucan sur le boulevard de Magenta. Je remonterais bien regarder ça depuis le balcon. Comment peut-on laisser entrer tous ces stimuli ? On deviendrait fou. Ou du moins, hardcore.</p>
          <p>Kramer × Erratum</p>
`,
      en: `
          <p>The smell of roasted corn mingles with an ambulance siren. I go downstairs and do some lèche-vitrine. While I wonder whether the suits in the window are for a wedding or a funeral, a burnt kernel gets stuck between my teeth.</p>
          <p>Always such a racket on Boulevard de Magenta. I'd rather go back up and watch from the balcony. How can anyone let all these stimuli in? You'd go mad. Or at least hardcore.</p>
          <p>Kramer × Erratum</p>
`,
    },
    views: [
    { f: "kr03-inst-01-granoth.jpg", ph: 'Matteo Kramer', car: 1, alt: "Vue d'installation de «Magenta Made Me Hardcore», KRAMER — œuvre de Enam Granoth" },
    { f: "kr03-inst-02-khrapova-lee-nicole-puget.jpg", ph: 'Matteo Kramer', alt: "Vue d'installation de «Magenta Made Me Hardcore», KRAMER — œuvres de Yeva Khrapova, Hyewon Mia Lee, Nicole et Alexis Puget" },
    { f: "kr03-inst-03-khrapova-nicole-ventura.jpg", ph: 'Matteo Kramer', alt: "Vue d'installation de «Magenta Made Me Hardcore», KRAMER — œuvres de Yeva Khrapova, Nicole et Caroline Ventura" },
    { f: "kr03-inst-04-khrapova-lee-puget.jpg", ph: 'Matteo Kramer', alt: "Vue d'installation de «Magenta Made Me Hardcore», KRAMER — œuvres de Yeva Khrapova, Hyewon Mia Lee et Alexis Puget" },
    { f: "kr03-inst-05-nicole-puget.jpg", ph: 'Matteo Kramer', alt: "Vue d'installation de «Magenta Made Me Hardcore», KRAMER — œuvres de Nicole et Alexis Puget" },
    { f: "kr03-inst-06-granoth-naujoks-puget.jpg", ph: 'Matteo Kramer', alt: "Vue d'installation de «Magenta Made Me Hardcore», KRAMER — œuvres de Enam Granoth, Luka Naujoks et Alexis Puget" },
    { f: "kr03-inst-07-lee.jpg", ph: 'Matteo Kramer', alt: "Hyewon Mia Lee, « Maria's tip », 2026, détail — KRAMER, «Magenta Made Me Hardcore»" },
    { f: "kr03-inst-08-naujoks-nicole.jpg", ph: 'Matteo Kramer', alt: "Vue d'installation de «Magenta Made Me Hardcore», KRAMER — œuvres de Luka Naujoks et Nicole" },
    { f: "kr03-inst-09-granoth-naujoks-nicole.jpg", ph: 'Matteo Kramer', alt: "Vue d'installation de «Magenta Made Me Hardcore», KRAMER — œuvres de Enam Granoth, Luka Naujoks et Nicole" },
    { f: "kr03-inst-10-granoth-naujoks.jpg", ph: 'Matteo Kramer', alt: "Vue d'installation de «Magenta Made Me Hardcore», KRAMER — œuvres de Enam Granoth et Luka Naujoks" },
    { f: "kr03-inst-13-khrapova-ventura.jpg", ph: 'Matteo Kramer', alt: "Vue d'installation de «Magenta Made Me Hardcore», KRAMER — œuvres de Yeva Khrapova et Caroline Ventura" },
    { f: "kr03-inst-14-khrapova-ventura.jpg", ph: 'Matteo Kramer', alt: "Vue d'installation de «Magenta Made Me Hardcore», KRAMER — œuvres de Yeva Khrapova et Caroline Ventura" },
    { f: "kr03-inst-15-khrapova-ventura.jpg", ph: 'Matteo Kramer', alt: "Vue d'installation de «Magenta Made Me Hardcore», KRAMER — œuvres de Yeva Khrapova et Caroline Ventura" },
    { f: "kr03-inst-16-lee-nicole.jpg", ph: 'Matteo Kramer', alt: "Vue d'installation de «Magenta Made Me Hardcore», KRAMER — œuvres de Hyewon Mia Lee et Nicole" },
    { f: "kr03-inst-17-naujoks-nicole.jpg", ph: 'Matteo Kramer', alt: "Vue d'installation de «Magenta Made Me Hardcore», KRAMER — œuvres de Luka Naujoks et Nicole" },
    ],
    workSlides: [
    { artist: 'alexis-puget', f: 'alexis-puget--bingo-ii--obj-1.jpg' },
    { artist: 'caroline-ventura', f: 'caroline-ventura--sans-titre-air--obj-1.jpg' },
    { artist: 'hyewon-mia-lee', f: 'hyewon-mia-lee--marias-tip--obj-1.jpg' },
    { artist: 'luka-naujoks', f: 'luka-naujoks--mantra-2--obj-1.jpg' },
    { artist: 'nicole', f: 'nicole--at-your-feet--obj-1.jpg' },
    { artist: 'yeva-khrapova', f: 'yeva-khrapova--lily--obj-1.jpg' },
    ],
    events: [
      { kind: 'Performance', code: 'KR03', day: '2026-10-22',
        title: '<em>Contained / Containing</em> — 22 octobre 2026, 18h30',
        note: "Performance de Nicole, dans le cadre de l'exposition « Magenta Made Me Hardcore ».",
        views: [
        { f: 'kr03-perf-01-nicole.jpg', ph: 'Andréas F.', cap: "Nicole, « Contained / Containing », performance, 22 octobre 2026.", alt: "Nicole, « Contained / Containing », performance, 22 octobre 2026 — performeuses en blanc, public au fond" },
        { f: 'kr03-perf-02-nicole.jpg', ph: 'Andréas F.', cap: "Nicole, « Contained / Containing », performance, 22 octobre 2026.", alt: "Nicole, « Contained / Containing », performance, 22 octobre 2026 — jambes et talons blancs, bouteilles d'eau au sol, mannequins" },
        { f: 'kr03-perf-03-nicole.jpg', ph: 'Andréas F.', cap: "Nicole, « Contained / Containing », performance, 22 octobre 2026.", alt: "Nicole, « Contained / Containing », performance, 22 octobre 2026 — performeuses en blanc entre portants et miroirs" },
        ],
        ld: [{ '@type': 'Event', '@id': `${U3}#performance`, name: 'Contained / Containing — performance de Nicole',
          startDate: '2026-10-22T18:30:00+02:00', endDate: '2026-10-22T20:30:00+02:00', isAccessibleForFree: true,
          performer: { '@type': 'Person', '@id': `${SITE}/artistes/nicole/#person`, name: 'Nicole' },
          image: [`${SITE}/images/installation/kr03-perf-01-nicole.jpg`, `${SITE}/images/installation/kr03-perf-02-nicole.jpg`, `${SITE}/images/installation/kr03-perf-03-nicole.jpg`],
          description: "Performance de Nicole, dans le cadre de l'exposition « Magenta Made Me Hardcore » (KR03)." }] },
    ],
    press: [], docs: [],
  },
  {
    code: 'KR02', slug: 'kr02-self', title: 'SELF™',
    from: '2026-09-28', to: '2026-10-01',
    dates: '28 septembre – 1er octobre 2026', hours: 'Sur rendez-vous',
    cur: 'Shelly Lea Reich & Claire Koron Elat (Angels), assistanat curatorial Yäelle Amad',
    desc: '« SELF™ » (KR02) — exposition collective de six artistes, commissariat Shelly Lea Reich & Claire Koron Elat (Angels), assistanat curatorial Yäelle Amad, du 28 septembre au 1er octobre 2026.',
    metaDesc: "Kramer — galerie d'art contemporain, Paris 10e. Exposition « SELF™ » (KR02), 28 septembre–1er octobre 2026 : six artistes.",
    org: [{ '@type': 'Organization', name: 'Angels' }],
    artists: ['F1LTHY', 'Kristoffer Borgli', 'Sonny Hall', 'Pouria Khojastehpay', 'Noémie Ninot', 'Yury Belyavskiy'],
    views: [
    { f: "kr02-inst-01-ninot.jpg", ph: 'Matteo Kramer', car: 1, alt: "Vue d'installation de «SELF™», KRAMER — œuvre de Noémie Ninot" },
    { f: "kr02-inst-02-ninot-belyavskiy.jpg", ph: 'Matteo Kramer', alt: "Vue d'installation de «SELF™», KRAMER — œuvres de Noémie Ninot et Yury Belyavskiy" },
    { f: "kr02-inst-03-ninot-belyavskiy.jpg", ph: 'Matteo Kramer', car: 1, alt: "Vue d'installation de «SELF™», KRAMER — œuvres de Noémie Ninot et Yury Belyavskiy" },
    { f: "kr02-inst-04-ninot-hall.jpg", ph: 'Matteo Kramer', car: 1, alt: "Vue d'installation de «SELF™», KRAMER — œuvres de Noémie Ninot et Sonny Hall" },
    ],
    workSlides: [
    { artist: 'sonny-hall', f: 'sonny-hall--eating-kisses--obj-2.jpg' },
    { artist: 'pouria-khojastehpay', f: 'pouria-khojastehpay--sans-titre--obj-1.jpg' },
    { artist: 'yury-belyavskiy', f: 'yury-belyavskiy--positive-results--obj-1.jpg' },
    ],
    events: [
      { kind: 'Vernissage', code: 'KR02', day: '2026-09-28',
        title: 'SELF™ — 28 septembre 2026, 18h–21h',
        note: "Ouverture de l'exposition « SELF™ ».",
        ld: [{ '@type': 'SocialEvent', '@id': `${U2}#vernissage`, name: 'Vernissage — SELF™',
          startDate: '2026-09-28T18:00:00+02:00', endDate: '2026-09-28T21:00:00+02:00',
          description: "Ouverture de l'exposition « SELF™ » (KR02)." }] },
    ],
    press: [], docs: [],
  },
  {
    code: 'KR01', slug: 'kr01-la-bride', title: 'La Bride',
    from: '2026-06-25', to: '2026-08-29',
    dates: '25 juin – 29 août 2026',
    desc: "« La Bride » (KR01) — exposition collective de dix artistes internationaux, du 25 juin au 29 août 2026.",
    metaDesc: "Kramer — galerie d'art contemporain, Paris 10e. Exposition « La Bride » (KR01), 25 juin–29 août 2026 : dix artistes internationaux.",
    artists: ['Annael Shavit', 'Gaia Del Santo', 'Henri Chetaille', 'Jaakko Uljas', 'Jürgen Baumann', 'Karim Hussein', 'Nanna Kaiser', 'Padyn Humble', 'Signe Ralkov', 'Tekla Kighuradze'],
    prose: {
      fr: `
          <p>Le déclencheur de cette exposition, c'est, pour l'essentiel, que le cheval préféré de mon frère a récemment été transformé en salami. Repose en paix, Brown Beauty. La seconde raison, la vraie, c'est que Gustav et Leon, de bendingwords, me prêtent leur bureau. Merci.</p>
          <p>Quant au titre : « La Bride » peut se lire aussi bien en anglais qu'en français. Les deux sens n'ont, au premier abord, rien à voir l'un avec l'autre, et l'observation n'est probablement qu'une coïncidence. Et pourtant, de cette tension, on peut tirer des questions communes de contrôle, de pouvoir et de désir. Si ces éléments venaient à affleurer dans les œuvres, libre à qui le souhaite de les suivre.</p>
          <p>Permettez-moi d'emprunter quelques pages à « Avoir ou être ? » d'Erich Fromm pour mieux comprendre tout cela. Deux poèmes y sont mis en regard, chacun reflétant une attitude différente face à la possession du savoir.</p>
          <p>D'abord, un poème du poète anglais du XIX<sup>e</sup> siècle, Tennyson :<br>Fleur dans les fissures du mur,<br>Je t'arrache aux fissures,<br>Je te tiens là, racine et tout, dans ma main,<br>Petite fleur — mais si je pouvais comprendre<br>Ce que tu es, racine et tout, et tout en tout,<br>Je saurais ce qu'est Dieu, et ce qu'est l'homme.</p>
          <p>Puis le haïku de Bashō, qui, en traduction, donne à peu près ceci :<br>Quand je regarde attentivement,<br>Je vois la nazuna en fleur<br>Près de la haie !</p>
          <p>(la nazuna est une fleur)</p>
          <p>Plutôt que d'examiner les œuvres réunies ici en quête d'un terrain commun — et, ce faisant, de déraciner la fleur pour finir par la tuer — vous — êtes — chaleureusement — invités — à — regarder — attentivement.</p>
          <p>Si l'on considère que les pratiques réunies ici viennent de Berlin, Copenhague, Zurich, Winterthour, Tbilissi, Vienne, Helsinki et Paris, il apparaît vite que regarder attentivement est la seule manière d'aborder les œuvres.</p>
          <p>Mais oui, l'exposition parle aussi de chevaux.</p>
`,
      en: `
          <p>The trigger for this exhibition is, essentially, that my brother's favourite horse was recently processed into salami. Rest in peace, Brown Beauty. The second, and real, reason is that Gustav and Leon from bendingwords are letting me use their office. Thank you.</p>
          <p>As for the title: « La Bride » can be read in both English and French. The two meanings have, at first, nothing to do with one another, and the observation is probably just a coincidence. And yet, from the tension, one can draw out shared questions of control, power, and desire. Should these elements surface in the works, anyone who wishes is welcome to follow them.</p>
          <p>Let me borrow a few pages from Erich Fromm's « To Have or To Be? » to understand this better. In it, two poems are set against one another, each reflecting a different stance toward possessing knowledge.</p>
          <p>First, one by the nineteenth-century English poet Tennyson:<br>Flower in the crannied wall,<br>I pluck you out of the crannies,<br>I hold you here, root and all, in my hand,<br>Little flower—but if I could understand<br>What you are, root and all, and all in all,<br>I should know what God and man is.</p>
          <p>Then Basho's haiku, which in translation runs more or less like this:<br>When I look carefully<br>I see the nazuna blooming<br>By the hedge!</p>
          <p>(nazuna is a flower)</p>
          <p>Rather than examining the works gathered here for common ground and thereby uprooting the flower, and ultimately killing it — you — are — warmly — invited — to — look — carefully.</p>
          <p>Considering that the practices gathered here come from Berlin, Copenhagen, Zurich, Winterthur, Tbilisi, Vienna, Helsinki, and Paris, it soon becomes clear that looking carefully is the only way to approach the works.</p>
          <p>But yes, the exhibition is also about horses.</p>
`,
    },
    views: [
    { f: "kr01-inst-01-humble-kighuradze.jpg", alt: "Vue d'installation de «La Bride», KRAMER — œuvres de Padyn Humble et Tekla Kighuradze" },
    { f: "kr01-inst-02-hussein.jpg", alt: "Vue d'installation de «La Bride», KRAMER — œuvres de Karim Hussein" },
    { f: "kr01-inst-03-kighuradze-ralkov.jpg", alt: "Vue d'installation de «La Bride», KRAMER — œuvres de Tekla Kighuradze et Signe Ralkov" },
    { f: "kr01-inst-04-kighuradze-shavit.jpg", alt: "Vue d'installation de «La Bride», KRAMER — œuvres de Tekla Kighuradze et Annael Shavit" },
    { f: "kr01-inst-05-baumann-chetaille.jpg", alt: "Vue d'installation de «La Bride», KRAMER — œuvres de Jürgen Baumann et Henri Chetaille" },
    { f: "kr01-inst-06-uljas.jpg", alt: "Vue d'installation de «La Bride», KRAMER — œuvres de Jaakko Uljas" },
    { f: "kr01-inst-07-baumann-uljas.jpg", alt: "Vue d'installation de «La Bride», KRAMER — œuvres de Jürgen Baumann et Jaakko Uljas" },
    { f: "kr01-inst-08-kaiser-del-santo.jpg", alt: "Vue d'installation de «La Bride», KRAMER — œuvres de Nanna Kaiser et Gaia Del Santo" },
    { f: "kr01-inst-09-baumann-del-santo.jpg", alt: "Vue d'installation de «La Bride», KRAMER — œuvres de Jürgen Baumann et Gaia Del Santo" },
    ],
    events: [
      { kind: 'Projection', code: 'KR01V', day: '2026-08-29',
        title: '<em>Horses in Motion</em> — 29 août 2026, 12h–18h',
        meta: ['Commissariat · Rahel Jung'],
        note: "Dix œuvres vidéo présentées le temps d'un après-midi, suivies d'un dîner.",
        prog: [
        ["Alina Orlov", "<em>The Cavalry</em>, 2024 · 17 min"],
        ["Arvin Arta", "<em>Germaxxing</em>, 2026 · 14 min"],
        ["David O'Reilly", "<em>The Horse Raised by Spheres</em>, 2014 · 3 min"],
        ["Elisa Jule Braun", "<em>The 4 Postapocalyptic Horses: Equus Simulatus und Hippospirulina Libica</em>, 2024/25 · 2 × 5 min"],
        ["Hsu Che-Yu", "<em>Demarcation</em>, 2023 · 17 min"],
        ["Jennifer Reeder", "<em>The Secret History</em>, 2002 · 5 min"],
        ["Josefin Arnell", "<em>Beast and Feast</em>, 2023 · 25 min"],
        ["Mike Hoolboom", "<em>3 Dreams of Horses</em>, 2018 · 5 min"],
        ["Moritz Stumm &amp; Stefan Neuberger", "<em>Kontrolle</em>, 2024 · 33 min"],
        ["Rhona Mühlebach", "<em>The River, the Horse, &amp; the Woman</em>, 2019 · 8 min"],
        ],
        note2: "Le TV Dinner a été préparé par Hadya, à partir de 19h. Le dîner a clos l'exposition « La Bride ».",
        ld: [
          {
            "@type": "ScreeningEvent",
            "@id": `${U1}#projection`,
            name: "Horses in Motion",
            startDate: "2026-08-29T12:00:00+02:00",
            endDate: "2026-08-29T18:00:00+02:00",
            isAccessibleForFree: true,
            performer: [
              { "@type": "Person", name: "Alina Orlov" },
              { "@type": "Person", name: "Arvin Arta" },
              { "@type": "Person", name: "David O'Reilly" },
              { "@type": "Person", name: "Elisa Jule Braun" },
              { "@type": "Person", name: "Hsu Che-Yu" },
              { "@type": "Person", name: "Jennifer Reeder" },
              { "@type": "Person", name: "Josefin Arnell" },
              { "@type": "Person", name: "Mike Hoolboom" },
              { "@type": "Person", name: "Moritz Stumm" },
              { "@type": "Person", name: "Stefan Neuberger" },
              { "@type": "Person", name: "Rhona Mühlebach" }
            ],
            workPresented: [
              { "@type": "Movie", name: "The Cavalry", copyrightYear: 2024, duration: "PT17M", director: { "@type": "Person", name: "Alina Orlov" } },
              { "@type": "Movie", name: "Germaxxing", copyrightYear: 2026, duration: "PT14M", director: { "@type": "Person", name: "Arvin Arta" } },
              { "@type": "Movie", name: "The Horse Raised by Spheres", copyrightYear: 2014, duration: "PT3M", director: { "@type": "Person", name: "David O'Reilly" } },
              { "@type": "Movie", name: "The 4 Postapocalyptic Horses: Equus Simulatus und Hippospirulina Libica", duration: "PT10M", director: { "@type": "Person", name: "Elisa Jule Braun" } },
              { "@type": "Movie", name: "Demarcation", copyrightYear: 2023, duration: "PT17M", director: { "@type": "Person", name: "Hsu Che-Yu" } },
              { "@type": "Movie", name: "The Secret History", copyrightYear: 2002, duration: "PT5M", director: { "@type": "Person", name: "Jennifer Reeder" } },
              { "@type": "Movie", name: "Beast and Feast", copyrightYear: 2023, duration: "PT25M", director: { "@type": "Person", name: "Josefin Arnell" } },
              { "@type": "Movie", name: "3 Dreams of Horses", copyrightYear: 2018, duration: "PT5M", director: { "@type": "Person", name: "Mike Hoolboom" } },
              { "@type": "Movie", name: "Kontrolle", copyrightYear: 2024, duration: "PT33M", director: [{ "@type": "Person", name: "Moritz Stumm" }, { "@type": "Person", name: "Stefan Neuberger" }] },
              { "@type": "Movie", name: "The River, the Horse, & the Woman", copyrightYear: 2019, duration: "PT8M", director: { "@type": "Person", name: "Rhona Mühlebach" } }
            ],
            subEvent: {
              "@id": `${U1}#dinner`
            },
            description: "Cycle de projections, commissariat Rahel Jung — programme « Horses in Motion »."
          },
          {
            "@type": "FoodEvent",
            "@id": `${U1}#dinner`,
            name: "TV Dinner — Hadya",
            startDate: "2026-08-29T19:00:00+02:00",
            endDate: "2026-08-29T21:00:00+02:00",
            superEvent: {
              "@id": `${U1}#projection`
            },
            description: "TV Dinner par Hadya — clôture de l'exposition « La Bride »."
          },
        ] },
      { kind: 'Vernissage', code: 'KR01', day: '2026-06-25',
        title: 'La Bride — 25 juin 2026, 17h–21h',
        meta: ['Sur présentation au registre'],
        note: "Ouverture de l'exposition « La Bride », dix artistes internationaux.",
        ld: [
          {
            "@type": "SocialEvent",
            "@id": `${U1}#vernissage`,
            name: "Vernissage — La Bride",
            startDate: "2026-06-25T17:00:00+02:00",
            endDate: "2026-06-25T21:00:00+02:00",
            description: "Ouverture de l'exposition « La Bride » (KR01), dix artistes internationaux."
          },
        ] },
    ],
    press: [], docs: [],
  },
];
