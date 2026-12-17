/* ============================================================
   KRAMER — static site generator
   Two sources of truth: the ARTISTS array in index.html (artists,
   works) and build/shows.mjs (exhibitions, events, press). From them
   this writes
     /artistes/<slug>/index.html      one record page per artist
     /artistes/index.html             the artist register
     /expositions/<slug>/index.html   one record page per show
     /expositions/index.html          the exhibition register
     sitemap.xml
   and refreshes the generated regions of index.html, each fenced by
   <!--BUILD:name-->…<!--/BUILD:name--> (a BUILD comment pair inside the script):
   the exhibition + event registers, the artist list, the carousel, the
   JSON-LD block and the three meta descriptions. Nothing else in
   index.html is touched.
   Run from WEB/:  node build/build.mjs
   Status (à venir / en cours / terminée) is derived from today's date,
   never stored. To see the site on another day:
     KRAMER_TODAY=2026-10-02 node build/build.mjs
============================================================ */
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from 'node:fs';
import { GALLERIES, GUIDE_CHECKED } from './guides.mjs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { SHOWS } from './shows.mjs';
import { UI, SHOW_EN, WORK_M, WORK_S, WORK_E, MEDIUM, BASED, CV_LABEL } from './en.mjs';

const WEB = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://kramer.paris';
/* Language being generated. French pages are the default; the /en/ mirror is written in a second pass with LG = 'en'
   (see «ENGLISH MIRROR» below). T(fr, en) picks the string, LP() the URL prefix. */
let LG = 'fr';
const T = (fr, en) => LG === 'en' ? en : fr;
const LP = () => LG === 'en' ? '/en' : '';

let home = readFileSync(join(WEB, 'index.html'), 'utf8'); // rewritten region by region, written once at the end
const homeOriginal = home; // pre-mutation snapshot, so the sitemap can tell whether '/' actually changed
const ARTISTS = eval(home.match(/const ARTISTS=(\[[\s\S]*?\]);/)[1]);
/* Cloudflare Web Analytics token — single-sourced from index.html (const CF_TOKEN='…') */
const CF_TOKEN = (home.match(/const CF_TOKEN='([^']*)'/) || [])[1] || '';
/* Carousel hero map — single-sourced from index.html (const ARTIST_IMG={…}); used as Person image */
const ARTIST_IMG = eval('(' + ((home.match(/const ARTIST_IMG=(\{[\s\S]*?\});/) || [])[1] || '{}') + ')');

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/* strip tags/entities from an html string (event programme names) */
const htmlText = s => String(s).replace(/<[^>]+>/g, '').replace(/&amp;/g, '&');
const plural = (n, w) => `${n} ${w}${n > 1 ? 's' : ''}`;
const warnings = [];
const warn = m => { warnings.push(m); console.warn('⚠ ' + m); };

/* work-title → URL-fragment slug, for stable VisualArtwork @ids (referenced from
   each show's ExhibitionEvent.workFeatured — keep both sides using this one helper) */
const slugify = s => stripDiacritics(String(s))
  .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
/* an artist with several works under one title (Luka Naujoks' three «Bouquets») gets the
   year appended to those ids; every other work keeps the plain title slug */
const workSlug = (a, w) => a.works.filter(x => slugify(x.t) === slugify(w.t)).length > 1
  ? `${slugify(w.t)}-${slugify(w.d)}` : slugify(w.t);

/* ------------------------------------------------------------
   THE REGISTER OF SHOWS — status is derived here, never stored.
   (The home page once still read «exposition en cours» a month after
   the show closed, because the label was written by hand.)
------------------------------------------------------------ */
const TODAY = process.env.KRAMER_TODAY || new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(new Date());
if (!/^\d{4}-\d{2}-\d{2}$/.test(TODAY)) throw new Error(`KRAMER_TODAY must be YYYY-MM-DD, got "${TODAY}"`);
const statusOf = s => TODAY < s.from ? 'à venir' : TODAY <= s.to ? 'en cours' : 'terminée';
const showUrl = s => `${SITE}${LP()}/expositions/${s.slug}/`;
const metaDates = s => view(s).dates.replace(' – ', '–');
const stLbl = st => T(st, UI.status[st]);
const entriesN = n => LG === 'en' ? UI.entries(n) : plural(n, 'entrée');

const SHOW_BY = Object.fromEntries(SHOWS.map(s => [s.code, s]));
const showsAsc = [...SHOWS].sort((a, b) => a.from.localeCompare(b.from));
const showsDesc = [...showsAsc].reverse();
/* the show the home page is about: the one running, else the next one, else the latest;
   PREVIOUS is the most recent finished show besides it (build-summary line only) */
const CURRENT = showsAsc.find(s => statusOf(s) === 'en cours') || showsAsc.find(s => statusOf(s) === 'à venir') || showsAsc[showsAsc.length - 1];
const PREVIOUS = showsDesc.find(s => s !== CURRENT && statusOf(s) === 'terminée');

/* ------------------------------------------------------------
   ENGLISH MIRROR — data overlays. build/en.mjs holds the English the data lacks; a string it
   doesn't hold falls back to the French and warns. Page code reads shows and artists through
   view() / aview(), so one set of generators writes both languages.
------------------------------------------------------------ */
const altEn = a => String(a)
  .replace("Vue d'installation de «", 'Installation view of “').replace('», KRAMER — œuvres de ', '”, KRAMER — works by ').replace('», KRAMER — œuvre de ', '”, KRAMER — work by ')
  .replace(/«\s?/g, '“').replace(/\s?»/g, '”').replace(/, détail/, ', detail').replace(/ et /g, ' and ');
const localizeLd = (n, over = {}) => {
  const id = String(n['@id'] || ''), frag = id.includes('#') ? '#' + id.split('#').pop() : '';
  return JSON.parse(JSON.stringify({ ...n, ...(over[frag] || {}) })
    .split(`${SITE}/expositions/`).join(`${SITE}/en/expositions/`).split(`${SITE}/artistes/`).join(`${SITE}/en/artistes/`));
};
const SHOW_VIEW = new Map();
for (const s of SHOWS) {
  const e = SHOW_EN[s.code];
  if (!e) { warn(`en.mjs has no English for ${s.code} — its /en/ page falls back to French`); SHOW_VIEW.set(s.code, s); continue; }
  const events = (s.events || []).map((ev, i) => {
    const ee = (e.events || [])[i];
    if (!ee) { warn(`en.mjs: ${s.code} event #${i + 1} («${ev.kind}») has no English`); return ev; }
    return { ...ev, kind: ee.kind, title: ee.title, meta: ee.meta || ev.meta, note: ee.note || ev.note, note2: ee.note2 || ev.note2,
      views: (ev.views || []).map((v, j) => ({ ...v, cap: ((ee.views || [])[j] || {}).cap || v.cap, alt: ((ee.views || [])[j] || {}).alt || v.alt })),
      ld: (ev.ld || []).map(n => localizeLd(n, ee.eventLd || {})) };
  });
  SHOW_VIEW.set(s.code, { ...s, dates: e.dates, hours: s.hours ? (e.hours || 'By appointment') : s.hours, cur: e.cur || s.cur,
    desc: e.desc, metaDesc: e.metaDesc, views: (s.views || []).map(v => ({ ...v, alt: altEn(v.alt) })), events });
}
const view = s => LG === 'en' ? (SHOW_VIEW.get(s.code) || s) : s;
const capIf = (orig, t) => /^[A-ZÀ-Ý]/.test(orig) ? t.charAt(0).toUpperCase() + t.slice(1) : t;
const enMedium = m => m.split(',').map(x => x.trim()).filter(Boolean)
  .map(x => { const t = MEDIUM[x.toLowerCase()]; if (!t) { warn(`en.mjs: no English for the medium "${x}"`); return x; } return capIf(x, t); }).join(', ');
const enArtist = a => ({
  ...a,
  medium: a.medium ? enMedium(a.medium) : a.medium,
  based: a.based ? (BASED[a.based] || a.based) : a.based,
  /* an English bio (the artist's own, bioLang:'en') is shown as written; a French one needs a bioEn, else none */
  bio: a.bioLang === 'en' ? a.bio : (a.bioEn || ''), bioLang: a.bioLang === 'en' ? 'en' : undefined,
  works: a.works.map(w => ({ ...w,
    m: w.m ? (WORK_M[w.m] || (warn(`en.mjs: no English for the materials "${w.m}"`), w.m)) : w.m,
    s: w.s && !/^[\d.]+\s*×/.test(w.s) ? (WORK_S[w.s] || (warn(`en.mjs: no English for the size "${w.s}"`), w.s)) : w.s,
    e: w.e ? (WORK_E[w.e] || (warn(`en.mjs: no English for "${w.e}"`), w.e)) : w.e })),
  extra: (a.extra || []).map(x => ({ ...x, l: CV_LABEL[x.l] || x.l })),
});
const AVIEW = new Map(ARTISTS.map(a => [a.slug, enArtist(a)]));
const aview = a => LG === 'en' ? AVIEW.get(a.slug) : a;

const ARTIST_BY_NAME = new Map(ARTISTS.map(a => [a.name, a]));
/* an artist's representative image — the carousel hero if one's set, else their first
   consigned work's plate. Shared by the Person JSON-LD image and the /artistes/ hover preview. */
const artistHeroImg = a => ARTIST_IMG[a.slug] ? `${SITE}/${ARTIST_IMG[a.slug]}`
  : (a.works[0] && a.works[0].i
      ? (p => `${SITE}/images/${p.dir}/${p.f}`)(plateOf(a.works[0].i, a.works[0]))
      : '');
/* which shows an artist is in — derived from SHOWS[].artists, so membership is recorded once */
const showsOf = a => showsAsc.filter(s => s.artists.includes(a.name));
/* a work's show: its own `x` code, else the artist's only show */
function showOfWork(a, w) {
  if (w.x) {
    if (!SHOW_BY[w.x]) throw new Error(`${a.name}: work "${w.t}" has x:'${w.x}', which is not a show code`);
    return SHOW_BY[w.x];
  }
  const ss = showsOf(a);
  if (ss.length === 1) return ss[0];
  throw new Error(`${a.name}: work "${w.t}" needs x:'KRnn' — the artist is in ${ss.length ? 'several shows' : 'no show'}`);
}

/* Museum-tombstone captions for a work's plates — shared by the per-artist pages
   (work-cap paragraphs) and the home carousel (work slides pulled in from shows.mjs). */
/* Each plate carries its own photo credit. `i` and string `views` inherit the work's `ph`;
   an object view {f, ph, dir} overrides it (e.g. Matteo's install shots hung under an artist-
   credited reproduction). `dir` lets a view point at images/installation/ instead of
   images/works/ — used for an installation shot an artist is pictured in, so the photo has
   ONE file and ONE URL (the show's own copy) rather than a byte-identical second copy sitting
   under the artist, which just competes with itself in image search. Returns [{f, ph, dir}]
   in display order. Both `i` and a view accept either form, so a work whose only
   photograph is a room shot (Luka's Bouquets, Yeva's Tulipes, Caroline's étoile) can
   point its hero straight at images/installation/ — before 2026-10-09 `i` was assumed
   to be a string and an object there rendered as the literal "[object Object]". */
const plateOf = (v, w) => typeof v === 'string'
  ? { f: v, ph: w.ph || '', dir: 'works' }
  : { f: v.f, ph: v.ph || w.ph || '', dir: v.dir || 'works' };
const workImgs = w => [
  ...(w.i ? [plateOf(w.i, w)] : []),
  ...(w.views || []).map(v => plateOf(v, w)),
];
/* filename convention: an installation shot (…inst-N…) gets the exhibition caption;
   a work shot (obj/det/repro) gets the tombstone. …det-N… gets a "(détail)" marker. */
const isInst = f => /inst-\d/i.test(f);
const isDet = f => /det-\d/i.test(f);
const courtesy = w => w.c === undefined ? T("Courtoisie de l'artiste", UI.courtesy) : w.c;
/* Credit: the gallery's own shots (Matteo Kramer) are credited simply "Kramer";
   any other photographer keeps the "Photo : Name" form. */
const credit = ph => !ph ? '' : (/^(matteo\s+)?kramer$/i.test(ph) ? 'Kramer' : T('Photo : ', UI.photo) + esc(ph));
const workCap = (a, w, ph, det) => [
  `${esc(a.name)}, <em>${esc(w.t)}</em>${det ? ' (' + T('détail', UI.detail) + ')' : ''}${w.d ? ', ' + esc(String(w.d)) : ''}.`,
  [w.m, dc(w.s), w.e].filter(Boolean).map(esc).join(', ') ? [w.m, dc(w.s), w.e].filter(Boolean).map(esc).join(', ') + '.' : '',
  courtesy(w) ? esc(courtesy(w)) + '.' : '',
  credit(ph) ? credit(ph) + '.' : '',
].filter(Boolean).join(' ');
/* plain-text variant (no <em>) for attributes such as the carousel's img alt */
const workCapText = (a, w, ph, det) => workCap(a, w, ph, det).replace(/<\/?em>/g, '');

/* fail loudly on register mistakes rather than publishing them */
{
  const seen = new Set();
  for (const s of SHOWS) {
    for (const k of ['code', 'slug', 'title', 'from', 'to', 'dates', 'desc', 'artists']) if (s[k] === undefined) throw new Error(`shows.mjs: ${s.code || s.slug || '?'} has no "${k}"`);
    if (seen.has(s.code) || seen.has(s.slug)) throw new Error(`shows.mjs: duplicate code or slug ${s.code} / ${s.slug}`);
    seen.add(s.code); seen.add(s.slug);
    if (s.to < s.from) throw new Error(`shows.mjs: ${s.code} ends before it starts`);
  }
  const lower = new Map(ARTISTS.map(a => [a.name.toLowerCase(), a.name]));
  for (const s of SHOWS) for (const n of s.artists) {
    if (!ARTIST_BY_NAME.has(n) && lower.has(n.toLowerCase())) throw new Error(`shows.mjs: "${n}" in ${s.code} differs only in case from the artist record "${lower.get(n.toLowerCase())}"`);
  }
  for (const a of ARTISTS) if (!showsOf(a).length) throw new Error(`${a.name} is in no show — list them in SHOWS[].artists`);
}

/* Gallery detail fields shared by the embedded GALLERY node (below) and the home page's
   ArtGallery node — one definition, so the two cannot drift. */
const LOGO = `${SITE}/images/kramer_wordmark.png`;
/* sizes are stored with a dot ("59.4 × 42 × 2 cm", parsed for the schema); shown with a decimal comma, as in the caption conventions */
const dc = v => (v || '').replace(/(\d)\.(\d)/g, '$1,$2');
const MAP_URL = 'https://www.google.com/maps/search/?api=1&query=132%20Bd%20de%20Magenta%2C%2075010%20Paris';
const GALLERY_DESC = "Galerie d'art contemporain à Paris (10e) — registre d'expositions.";
/* Verified 2026-09-15 against the French national address database (api-adresse.data.gouv.fr,
   confidence 0.979) and OpenStreetMap Nominatim, both agreeing to 4 decimal places. */
const GEO = { '@type': 'GeoCoordinates', latitude: 48.880867, longitude: 2.352205 };

/* Mechanical name variants for entity disambiguation (people search with and
   without diacritics). Derived only: diacritics stripped + German/Nordic
   transliteration, applied to the display name AND any hand-supplied a.alt
   spellings (real variants only — e.g. a legal name). Never invented. */
const stripDiacritics = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '');
const translit = s => s.replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/Ä/g, 'Ae').replace(/Ö/g, 'Oe').replace(/Ü/g, 'Ue').replace(/ß/g, 'ss')
  .replace(/ø/g, 'o').replace(/Ø/g, 'O').replace(/æ/g, 'ae').replace(/Æ/g, 'Ae');
const nameVariants = a => {
  const bases = [a.name, ...(a.alt || [])];
  return [...new Set(bases.flatMap(n => [n, stripDiacritics(n), translit(n)]))].filter(v => v && v !== a.name);
};

/* One gallery entity, embedded in every record page's graph so Person.affiliation
   resolves without a cross-page fetch. */
const GALLERY_ID = `${SITE}/#gallery`;
const WEBSITE_ID = `${SITE}/#website`;
/* Name, address and phone are printed the same way everywhere (schema, home page, every page's
   foot line) so Google Business Profile can match them — keep the three in step. Public since
   2026-12-01 (Matteo). Once the profile is verified, paste its share link into GBP_URL: it joins sameAs. */
const NAP_ADDRESS = '132 Bd de Magenta, 75010 Paris';
const PHONE_TEL = '+33759359582', PHONE_SHOWN = '+33 7 59 35 95 82';
const GBP_URL = 'https://g.co/kg/g/11z4yzjdbw';   // the verified Google profile (knowledge-graph id from Matteo's share link, 2026-12-01)
const GALLERY_ALT = "Kramer — wordmark de la galerie d'art contemporain, Paris 10e";
const GALLERY = {
  '@type': 'ArtGallery', '@id': GALLERY_ID, name: 'Kramer', alternateName: 'Kramer Paris', url: `${SITE}/`,   // «Kramer» stays the name everywhere; «Kramer Paris» is only how the Google profile is titled
  image: LOGO, logo: LOGO, description: GALLERY_DESC, telephone: PHONE_TEL,
  address: { '@type': 'PostalAddress', streetAddress: '132 Bd de Magenta', postalCode: '75010', addressLocality: 'Paris', addressCountry: 'FR' },
  geo: GEO, hasMap: MAP_URL, isAccessibleForFree: true,   // entry is free (Matteo, 2026-12-17): metadata only, never in the visible text
  sameAs: ['https://www.instagram.com/galeriekramer/', ...(GBP_URL ? [GBP_URL] : [])],
};
const GALLERY_EN = { ...GALLERY, description: 'Contemporary art gallery in Paris (10th arrondissement) — exhibition register.' };
const GAL = () => LG === 'en' ? GALLERY_EN : GALLERY;
/* the home page adds the two fields only it carries */
const HOME_GALLERY = {
  ...GALLERY,
  knowsAbout: ['art contemporain', 'peinture', 'sculpture', 'photographie', 'dessin', 'gravure', 'installation', 'collage', 'sérigraphie', 'art vidéo'],
};
const WEBSITE = { '@type': 'WebSite', '@id': WEBSITE_ID, name: 'Kramer', url: `${SITE}/`, inLanguage: 'fr', publisher: { '@id': GALLERY_ID } };
const IS_PART_OF = { '@type': 'WebSite', '@id': WEBSITE_ID, name: 'Kramer', url: `${SITE}/` };

/* ------------------------------------------------------------
   SHARED PIECES
------------------------------------------------------------ */
const CF_BEACON = CF_TOKEN ? `<script defer src='https://static.cloudflareinsights.com/beacon.min.js' data-cf-beacon='${JSON.stringify({ token: CF_TOKEN })}'></script>` : '';

/* Every generated page: same head, same pinned chrome, same footer line. */
const shell = ({ depth, title, desc, url, ogTitle, ogDesc, ogImage, ogAlt, ogType = 'website', ld, topRight, main, script, lang = LG, headExtra = '', alt, back }) => {
  const up = '../'.repeat(depth);
  const homeUp = '../'.repeat(lang === 'en' ? depth - 1 : depth) || './';   // the home page of this language
  const altTags = alt === undefined ? '' : `<link rel="alternate" hreflang="fr" href="${SITE}/${alt}">\n<link rel="alternate" hreflang="en" href="${SITE}/en/${alt}">\n<link rel="alternate" hreflang="x-default" href="${SITE}/${alt}">\n`;
  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
${altTags}${headExtra}<link rel="icon" href="${up}images/edelweiss.svg">
<link rel="preconnect" href="https://use.typekit.net" crossorigin>
<meta property="og:type" content="${ogType}">
<meta property="og:title" content="${esc(ogTitle)}">
<meta property="og:description" content="${esc(ogDesc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${ogImage}">
<meta property="og:image:alt" content="${esc(ogAlt)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(ogTitle)}">
<meta name="twitter:description" content="${esc(ogDesc)}">
<meta name="twitter:image" content="${ogImage}">
<script type="application/ld+json">
${JSON.stringify(ld)}
</script>
<link rel="stylesheet" href="https://use.typekit.net/svm4vfk.css">
<link rel="stylesheet" href="${up}kramer.css">
</head>
<body>
<div class="chrome ct"><a class="cnav c9" href="${back ? back.href : homeUp}"><span class="hb-arrow" aria-hidden="true">←</span> ${back ? back.label : lang === 'en' ? UI.back : 'Retour'}</a><div class="c9i">${topRight}</div></div>

<main class="wrap">
${main}
</main>

<div class="chrome cb"><div class="c9">© Kramer 2026</div><a href="${homeUp}#section-acces" class="cnav c9">Contact</a></div>

<script>
${script}
</script>
${CF_BEACON}
</body>
</html>
`;
};

/* the home page's footer line, on every other page too: just the legal link */
const pageFoot = (depth, alt) => {
  const full = '../'.repeat(depth);
  const homeUp = '../'.repeat(LG === 'en' ? depth - 1 : depth) || './';
  const legal = LG === 'en'
    ? `<a href="${full}#mentions-legales" hreflang="fr" lang="fr">Mentions légales</a>`
    : `<a href="${homeUp}#mentions-legales">Mentions légales</a>`;
  const sw = alt === undefined ? '' : LG === 'en'
    ? ` · <a href="${full}${alt}" hreflang="fr" lang="fr">Français</a>`
    : ` · <a href="${full}en/${alt}" hreflang="en" lang="en">English</a>`;
  return `<p class="page-foot"><span class="foot-nap">Kramer · <a href="${esc(MAP_URL)}" target="_blank" rel="noopener">${esc(NAP_ADDRESS)}</a> · ${T('sur rendez-vous', UI.byAppointment)} · <a href="tel:${PHONE_TEL}">${esc(PHONE_SHOWN)}</a></span><br>${legal}${sw}</p>`;
};

/* Presse: reverse-chronological outbound links (publication — «title», author), the
   registry way of citing coverage. Dates are YYYY, YYYY-MM or YYYY-MM-DD, shown DD.MM.YYYY.
   Rendered only when there is something to show — never an empty «Presse» heading. */
const pressDate = d => { const [y, m, dd] = String(d).split('-'); return [dd, m, y].filter(Boolean).join('.'); };
const pressRows = list => [...(list || [])]
  .sort((a, b) => String(b.d).localeCompare(String(a.d)))
  .map(p => {
    for (const k of ['d', 'pub', 't', 'url']) if (!p[k]) throw new Error(`press entry lacks "${k}": ${JSON.stringify(p)}`);
    return `<div class="cv-row"><span class="cv-yr">${esc(pressDate(p.d))}</span><span>${esc(p.pub)} — <a href="${esc(p.url)}" target="_blank" rel="noopener">«&nbsp;${esc(p.t)}&nbsp;»</a>${p.by ? ', par ' + esc(p.by) : ''}</span></div>`;
  });
const docRows = list => (list || []).map(d => `<div class="cv-row"><span class="cv-yr"></span><span><a href="${esc(d.url)}" target="_blank" rel="noopener">${esc(d.t)}</a></span></div>`);

/* register lists — one row per artist; a name with a record page links to it, any other is plain text */
const artistItem = (name, href, code, img) => {
  const label = esc(name) + (code ? ` <em>${esc(code)}</em>` : '');
  return href
    ? `        <li class="artist-item">
          <a class="artist-link" href="${href}"${img ? ` data-hover-img="${esc(img)}"` : ''}>
            <div class="cb-box"></div>
            <span class="artist-nm">${label}</span>
          </a>
        </li>`
    : `        <li class="artist-item plain">
          <div class="artist-link">
            <div class="cb-box"></div>
            <span class="artist-nm">${label}</span>
          </div>
        </li>`;
};
const showRoster = (s, artistBase) => s.artists.map(n => {
  const rec = ARTIST_BY_NAME.get(n);
  return artistItem(n, rec ? `${artistBase}${rec.slug}/` : '');
}).join('\n');

/* one event, as a register entry (home page register + each show page). showCode:false
   drops the internal registry code (e.g. "KR01V") — meaningless to a visitor; the show's
   own page already carries its code once, at the top. */
const eventItem = (ev, { showCode = true, base = '../../' } = {}) => {
  const L = [];
  L.push('        <li class="ev-item">');
  L.push(`          <p class="exh-ref">${showCode ? `${esc(ev.kind)} · ${esc(ev.code)}` : esc(ev.kind)}</p>`);
  L.push(`          <p class="ac-big">${ev.title}</p>`);
  (ev.meta || []).forEach(m => L.push(`          <p class="ev-meta">${m}</p>`));
  if (ev.note) L.push(`          <p class="ev-note">${ev.note}</p>`);
  if (ev.prog && ev.prog.length) {
    L.push('          <ul class="prog-list">');
    ev.prog.forEach(([n, w]) => L.push(`            <li class="prog-item"><span class="prog-name">${n}</span><span class="prog-work">${w}</span></li>`));
    L.push('          </ul>');
  }
  if (ev.note2) L.push(`          <p class="ev-note">${ev.note2}</p>`);
  /* optional documentation photos of the event itself (images/installation/), each with its
     own caption line — `cap` is the caption, `ph` the photographer */
  if (ev.views && ev.views.length) {
    L.push('          <div class="view-grid">');
    ev.views.forEach(v => L.push(`            <div class="view-item"><div class="view-img"><img src="${base}images/installation/${esc(v.f)}" class="plate-img" alt="${esc(v.alt)}" loading="lazy" decoding="async"></div><p class="view-cap">${esc(v.cap)}${v.ph ? ` Photo : ${esc(v.ph.replace(/\.$/, ''))}.` : ''}</p></div>`));
    L.push('          </div>');
  }
  L.push('        </li>');
  return L.join('\n');
};

/* a show as a register entry; `href` is where the title points. Under a status heading
   (/expositions/) the reference line carries only the code — the heading already says it.
   showCode:false (the home page) drops the code too, leaving just the status word.
   checkbox:true (the home page's Registre des expositions) renders the entry beside a
   cb-box, like the artist list, instead of opening with a reference line.
   cur:false (the home page only) drops the commissariat line — the home register is a
   quick index; commissariat is a detail, already shown on /expositions/ and the show's
   own page (field('Commissariat', …) below). */
const showItem = (s, href, { artists = false, status = true, showCode = true, checkbox = false, cur = true } = {}) => {
  const st0 = statusOf(s); s = view(s);
  const ref = [showCode ? s.code : '', status ? stLbl(st0) : ''].filter(Boolean).join(' · ');
  /* checkbox:true wraps the whole row (box + title + dates) in one <a>, so the box and
     the date range are just as clickable as the title text — can't nest an <a> inside
     that, so the title stays plain text there instead of its own link */
  const titleLine = checkbox
    ? `          <p class="ac-big">${esc(s.title)} — ${esc(s.dates)}</p>`
    : `          <p class="ac-big"><a href="${href}">${esc(s.title)}</a> — ${esc(s.dates)}</p>`;
  const body = `${ref ? `          <p class="exh-ref">${ref}</p>\n` : ''}${titleLine}${cur && s.cur ? `
          <p class="ev-meta">${T('Commissariat · ', UI.curated + ' ')}${esc(s.cur)}</p>` : ''}${artists && s.artists.length ? `
          <p class="ev-note">${T('Avec ', 'With ')}${esc(s.artists.join(', '))}.</p>` : ''}`;
  return checkbox
    ? `        <li class="ev-item">
          <a class="ev-link" href="${href}">
            <div class="cb-box"></div>
            <div class="ev-body">
${body}
            </div>
          </a>
        </li>`
    : `        <li class="ev-item">
${body}
        </li>`;
};

/* every distinct name in the register, with the codes it appears under:
   the artists of each show, and the artists of each event's programme (KR01V) */
function registerRows() {
  const map = new Map();
  const add = (name, code) => { const r = map.get(name) || { name, codes: [] }; if (!r.codes.includes(code)) r.codes.push(code); map.set(name, r); };
  for (const s of showsAsc) {
    s.artists.forEach(n => add(n, s.code));
    for (const ev of s.events || []) (ev.prog || []).forEach(([n]) => add(htmlText(n), ev.code));
  }
  return [...map.values()].sort((a, b) => a.name.localeCompare(b.name, 'fr', { sensitivity: 'base' }));
}

/* ------------------------------------------------------------
   JSON-LD — one graph per show, used on the show page and, for the
   current show, on the home page (same @ids, so they agree)
------------------------------------------------------------ */
const EVENT_STATUS = 'https://schema.org/EventScheduled';   // schema.org has no "past" status: the dates carry that
const ATTENDANCE = 'https://schema.org/OfflineEventAttendanceMode';
const gRef = { '@id': GALLERY_ID };

/* event nodes are written in shows.mjs with only what is particular to them;
   the constants every event here shares are filled in */
const eventNodes = s => (view(s).events || [])
  .flatMap(ev => ev.ld || [])
  .map(n => {
    const o = { ...n };
    const dflt = { eventStatus: EVENT_STATUS, eventAttendanceMode: ATTENDANCE, isAccessibleForFree: true, image: LOGO, location: gRef, organizer: gRef, superEvent: { '@id': `${showUrl(s)}#exposition` } };
    for (const [k, v] of Object.entries(dflt)) if (!(k in o)) o[k] = v;
    return o;
  })
  .sort((a, b) => a.startDate.localeCompare(b.startDate));

const performers = s => s.artists.map(n => {
  const rec = ARTIST_BY_NAME.get(n);
  return rec ? { '@type': 'Person', '@id': `${SITE}${LP()}/artistes/${rec.slug}/#person`, name: rec.name, url: `${SITE}${LP()}/artistes/${rec.slug}/` } : { '@type': 'Person', name: n };
});
/* each consigned work → a stub matching the VisualArtwork @id on the artist's page */
const workStubs = s => ARTISTS.flatMap(a => a.works.filter(w => showOfWork(a, w) === s).map(w =>
  ({ '@type': 'VisualArtwork', '@id': `${SITE}${LP()}/artistes/${a.slug}/#oeuvre-${workSlug(a, w)}`, name: w.t, url: `${SITE}${LP()}/artistes/${a.slug}/` })));

const exhibitionNode = s => {
  s = view(s);
  const works = workStubs(s), evs = eventNodes(s);
  return {
    '@type': 'ExhibitionEvent', '@id': `${showUrl(s)}#exposition`, name: s.title, description: s.desc, url: showUrl(s),
    startDate: s.from, endDate: s.to, eventStatus: EVENT_STATUS, eventAttendanceMode: ATTENDANCE, isAccessibleForFree: true, image: LOGO,
    location: gRef, organizer: s.org && s.org.length ? [gRef, ...s.org] : gRef,
    ...(works.length ? { workFeatured: works } : {}),
    performer: performers(s),
    ...(evs.length ? { subEvent: evs.map(e => ({ '@id': e['@id'] })) } : {}),
  };
};
const breadcrumbNode = (url, crumbs) => ({
  '@type': 'BreadcrumbList', '@id': `${url}#breadcrumb`,
  itemListElement: crumbs.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })),
});

/* ------------------------------------------------------------
   ARTIST PAGE
------------------------------------------------------------ */
function page(a, i) {
  a = aview(a);
  const DEPTH = LG === 'en' ? 3 : 2, UPD = '../'.repeat(DEPTH);
  const entry = String(i + 1).padStart(3, '0');
  const url = `${SITE}${LP()}/artistes/${a.slug}/`;
  const aShows = showsOf(a);                       // oldest → newest
  const latest = aShows[aShows.length - 1];        // the page's title/description name the most recent show
  const refOf = w => showOfWork(a, w).code + a.code;

  /* --- SEO-derived values (only from on-file data) --- */
  const mediumList = a.medium ? a.medium.split(',').map(s => s.trim()).filter(Boolean) : [];
  const primaryMedium = mediumList[0] || '';
  /* role / roleEn: how people search for the artist when that differs from the medium of the
     work shown here (Sonny Hall: «peintre et poète», from his own bio; Matteo, 2026-12-14) */
  const role = LG === 'en' ? a.roleEn : a.role;
  const titleMedium = role ? ` — ${role}` : primaryMedium ? ` — ${primaryMedium}` : '';
  const descMedium = role ? `, ${role}` : a.medium ? `, ${a.medium.toLowerCase()}` : '';
  const descBased = a.based ? ` (${a.based})` : '';
  const ogDesc = (a.medium ? a.medium + ' · ' : '') + `${latest.title} · Kramer, Paris`;
  /* birth year + place parsed from a.born ("1998, Tel Aviv" | "1999" | "Montana, USA" | "2002") */
  const yearMatch = (a.born || '').match(/\b(?:18|19|20)\d{2}\b/);
  const birthDate = yearMatch ? yearMatch[0] : '';
  const birthPlace = (a.born || '').replace(/\b(?:18|19|20)\d{2}\b/, '').replace(/^[\s,]+|[\s,]+$/g, '').trim();

  /* JSON-LD graph: WebPage (mainEntity → Person) + enriched Person + the gallery
     + a VisualArtwork per consigned work */
  const personId = `${url}#person`;
  /* Google cuts a title at roughly 60 characters. Name first, gallery last — so when the
     show's title makes the line too long it is the show that goes, not «Kramer, Paris»
     (the page says which show it is twice over, in the «Au registre» field and the H1's
     reference line). The JSON-LD WebPage.name reuses this same string, as it always has. */
  const fullTitle = `${a.name}${titleMedium} · ${latest.title} · Kramer, Paris`;
  const titleTxt = fullTitle.length > 60 ? `${a.name}${titleMedium} · Kramer, Paris` : fullTitle;
  /* ~155 characters is what a result page shows; past that the tail is cut, and the tail is
     where the gallery and the city are. So the line is assembled from segments and the least
     useful ones are dropped — in order — until it fits: «registre des artistes» (the breadcrumb
     already says it), then the city, then the medium list. The <meta>, the OG/Twitter
     description and the JSON-LD description all read this one string. */
  const descTxt = (() => {
    const build = (reg, based, medium) =>
      T(`${a.name}${medium ? descMedium : ''}${based ? descBased : ''} — exposition « ${latest.title} » (${latest.code})${reg ? ', registre des artistes' : ''}. Kramer, galerie d'art contemporain, Paris 10e.`,
        `${a.name}${medium ? descMedium : ''}${based ? descBased : ''} — exhibition “${latest.title}” (${latest.code})${reg ? ', artist register' : ''}. Kramer, contemporary art gallery, Paris 10th.`);
    for (const [reg, based, medium] of [[1, 1, 1], [0, 1, 1], [0, 0, 1], [0, 0, 0]]) {
      const t = build(reg, based, medium);
      if (t.length <= 160) return t;
    }
    return build(0, 0, 0);
  })();
  const variants = nameVariants(a);
  const heroImg = artistHeroImg(a);
  const webpage = {
    '@type': 'WebPage', '@id': url, url, name: titleTxt, description: descTxt,
    inLanguage: LG, mainEntity: { '@id': personId },
    isPartOf: IS_PART_OF,
    breadcrumb: { '@id': `${url}#breadcrumb` },
  };
  /* Mirrors the visible crumb (Accueil › Registre des artistes › Name) rendered below */
  const breadcrumb = breadcrumbNode(url, [[T('Accueil', UI.home), `${SITE}${LP()}/`], [T('Registre des artistes', UI.artistRegister), `${SITE}${LP()}/artistes/`], [a.name, url]]);
  const person = {
    '@type': 'Person', '@id': personId, name: a.name,
    ...(variants.length ? { alternateName: variants.length === 1 ? variants[0] : variants } : {}),
    url, jobTitle: role ? [...T(['Artiste', 'Visual Artist'], UI.jobTitle), role] : T(['Artiste', 'Visual Artist'], UI.jobTitle),
    ...(heroImg ? { image: heroImg } : {}),
    ...(mediumList.length ? { knowsAbout: mediumList } : {}),
    ...(birthDate ? { birthDate } : {}),
    ...(birthPlace ? { birthPlace: { '@type': 'Place', name: birthPlace } } : {}),
    ...(a.nat ? { nationality: { '@type': 'Country', name: a.nat } } : {}),
    ...(a.based ? { homeLocation: { '@type': 'Place', name: a.based } } : {}),
    ...(a.g === 'f' ? { gender: 'https://schema.org/Female' } : a.g === 'm' ? { gender: 'https://schema.org/Male' } : {}),
    affiliation: { '@id': GALLERY_ID },
    ...(a.links && a.links.length ? { sameAs: a.links } : {}),
  };
  /* Google's Image Metadata structured data (the "Licensable" badge) wants license,
     copyrightNotice, creator and acquireLicensePage on every ImageObject — added
     2026-09-17 from GSC's "Image Metadata" report. All four are derived from facts
     already on file, not new policy: the Mentions légales overlay already states the
     reproduction-rights position ("Toute reproduction… est interdite sans autorisation
     préalable"), so it doubles as the license URL; the access section is where that
     authorization is actually requested, so it's the acquireLicensePage; copyright of
     a photographed artwork sits with the artist per that same Mentions légales text
     (an install view, showing the show rather than one artist's piece, is credited to
     KRAMER instead); creator resolves the photographer (`ph`) to the artist's own
     Person node when they shot their own work, an Organization for the gallery's own
     shots, or a plain Person for a named third party (e.g. marytwo.one). */
  const LICENSE_URL = `${SITE}/#mentions-legales`;
  const ACQUIRE_LICENSE_URL = `${SITE}${LP()}/#section-acces`;
  const imgCreator = ph => !ph ? undefined
    : /^(matteo\s+)?kramer$/i.test(ph) ? { '@type': 'Organization', name: 'Kramer', url: `${SITE}/` }
    : ph === a.name ? { '@id': personId }
    : { '@type': 'Person', name: ph };
  /* each plate → ImageObject so its per-plate photographer credit (workImgs sets `ph`)
     rides along as creditText; bare-URL images lose that credit */
  const toImg = im => ({
    '@type': 'ImageObject', contentUrl: `${SITE}/images/${im.dir}/${im.f}`,
    ...(im.ph ? { creditText: im.ph, creator: imgCreator(im.ph) } : {}),
    copyrightNotice: isInst(im.f) ? '© KRAMER' : `© ${a.name}`,
    license: LICENSE_URL, acquireLicensePage: ACQUIRE_LICENSE_URL,
  });
  const artworks = a.works.map(w => {
    const imgs = workImgs(w);
    /* "130 × 97 cm" | "30 × 40 × 5 cm" → height × width (× depth), gallery convention;
       non-numeric sizes ("dimensions variables") are skipped */
    const dims = (w.s || '').match(/^([\d.]+)\s*×\s*([\d.]+)(?:\s*×\s*([\d.]+))?\s*cm$/);
    return {
      '@type': 'VisualArtwork', '@id': `${url}#oeuvre-${workSlug(a, w)}`,
      name: w.t, creator: { '@id': personId }, url,
      ...(w.d ? { dateCreated: String(w.d) } : {}),
      ...(primaryMedium ? { artform: primaryMedium } : {}),
      ...(w.m ? { artMedium: w.m } : {}),
      ...(dims ? {
        height: { '@type': 'Distance', name: `${dims[1]} cm` },
        width: { '@type': 'Distance', name: `${dims[2]} cm` },
        ...(dims[3] ? { depth: { '@type': 'Distance', name: `${dims[3]} cm` } } : {}),
      } : {}),
      ...(imgs.length ? { image: imgs.length === 1 ? toImg(imgs[0]) : imgs.map(toImg) } : {}),
    };
  });
  const jsonld = { '@context': 'https://schema.org', '@graph': [webpage, breadcrumb, person, GAL(), ...artworks] };

  const bornLbl = LG === 'en' ? UI.born : a.g === 'f' ? 'Née' : a.g === 'm' ? 'Né' : 'Né(e)';
  const fields = [
    a.born ? `<div class="a-field"><span class="a-lbl">${bornLbl}</span><span class="a-val">${esc(a.born)}</span></div>` : '',
    a.based ? `<div class="a-field"><span class="a-lbl">${T('Résidence', UI.residence)}</span><span class="a-val">${esc(a.based)}</span></div>` : '',
    /* the show name links to its own page — the show pages already link back to the
       artists, so this closes the loop both ways (and gives the show page a link from
       every artist who was in it) */
    `<div class="a-field"><span class="a-lbl">${T('Au registre', UI.inRegister)}</span><span class="a-val">${aShows.map(s => `<a href="../../expositions/${s.slug}/">${esc(`${s.title} · ${s.code}`)}</a>`).join(' / ')}</span></div>`,
  ].join('\n      ');

  /* first plate is the likely LCP → eager; everything after lazy-loads */
  let plateN = 0;
  const plateAttrs = () => plateN++ === 0 ? ' fetchpriority="high"' : ' loading="lazy" decoding="async"';
  /* Every plate carries its own full caption underneath (isInst/isDet/courtesy/credit/
     workCap are module-level, shared with the home carousel's work slides). An installation
     shot (filename …inst-N…) gets the exhibition caption; a work shot (obj/det/repro) gets
     the museum tombstone. Each caption names its own photographer, so a work photographed
     by several people reads correctly plate by plate. */
  /* Installation shots always carry an explicit "Photo :" prefix (even for the
     gallery's own Kramer shots) — unlike work plates, where "Kramer" stands bare. */
  const instCredit = ph => !ph ? '' : T('Photo : ', UI.photo) + (/^(matteo\s+)?kramer$/i.test(ph) ? 'Kramer' : esc(ph));
  const instCap = (ph, show) => `${T('«', '“')}${esc(show.title)}${T('»', '”')}, ${T("vue d'installation", UI.installationView)}, KRAMER, Paris, ${show.from.slice(0, 4)}.${instCredit(ph) ? ' ' + instCredit(ph) + '.' : ''}`;
  const inquire = w => `<a class="work-inquire" href="#" data-t="${esc(w.t)}" data-d="${esc(w.d)}" data-s="${esc(dc(w.s))}" data-r="${esc(refOf(w))}">${T('Demander la fiche →', UI.requestSheet)}</a>`;
  const works = a.works.length ? `
    <h2 class="s-head">${T('Œuvres', UI.works)} — ${entriesN(a.works.length)}</h2>
    <div class="works-grid">
      ${a.works.map(w => {
        const show = showOfWork(a, w);
        const imgs = workImgs(w);
        const baseAlt = esc(w.t + (w.m ? ', ' + w.m : '') + (w.s ? ' · ' + dc(w.s) : ''));
        /* no photograph yet → caption only; never a stand-in image */
        if (!imgs.length) return `<div class="work-item">
        <p class="work-cap">${workCap(a, w, '', false)}</p>
        ${inquire(w)}
      </div>`;
        const plates = imgs.map(im => {
          const inst = isInst(im.f);
          /* a work with several plates used to repeat one alt string verbatim; the detail
             shots say so, as the caption under them already does */
          const alt = inst ? esc(T(`Vue d'installation de «${show.title}», KRAMER — ${a.name}`, `Installation view of “${show.title}”, KRAMER — ${a.name}`))
            : isDet(im.f) ? `${baseAlt} (${T('détail', UI.detail)})` : baseAlt;
          const cap = inst ? instCap(im.ph, show) : workCap(a, w, im.ph, isDet(im.f));
          return `<div class="work-plate"><img src="${UPD}images/${im.dir}/${im.f}" alt="${alt}"${plateAttrs()}></div>
        <p class="work-cap">${cap}</p>`;
        });
        /* the "Demander la fiche" link belongs under the WORK, never an installation
           view: drop it in after the last non-install plate; trailing install plates
           (exhibition context) render below it */
        let lastWork = -1;
        imgs.forEach((im, i) => { if (!isInst(im.f)) lastWork = i; });
        if (lastWork === -1) lastWork = imgs.length - 1;
        const parts = [];
        plates.forEach((p, i) => { parts.push(p); if (i === lastWork) parts.push(inquire(w)); });
        return `<div class="work-item">
        ${parts.join('\n        ')}
      </div>`;
      }).join('\n      ')}
    </div>` : '';

  /* bio: optional data field — paragraphs split on blank lines. Either Matteo's own text or
     the artist's own, supplied through /depot/ section 02 with publication consent; the fiche
     records which. Absent field keeps the empty placeholder; never generated.
     bioLang: set it when the text is not in the page's French, so the markup says so — an
     artist's own words are recorded as they state them rather than translated. */
  const bio = a.bio
    ? `<div class="a-bio"${a.bioLang ? ` lang="${a.bioLang}"` : ''}>${a.bio.split(/\n\s*\n/).map(p => `<p>${esc(p.trim())}</p>`).join('')}</div>`
    : `<div class="a-bio"><!-- bio à venir --></div>`;

  const cvBlock = (label, rows) => rows.length ? `
    <h2 class="cv-section">${label}</h2>
    ${rows.map(r => `<div class="cv-row"><span class="cv-yr">${esc(r[0])}</span><span>${esc(r[1])}</span></div>`).join('\n    ')}` : '';
  /* extra: optional public-record sections from the fiche (education, awards, publications…)
     — each {l:'Label', rows:[[year,text],…]} renders like the solo/group blocks */
  const extras = (a.extra || []).map(s => cvBlock(s.l, s.rows)).join('');
  /* press: optional press:[{d,pub,t,by,url}] on the record — coverage, last in the record */
  const presse = pressRows(a.press);
  const presseBlock = presse.length ? `
    <h2 class="cv-section">Presse</h2>
    ${presse.join('\n    ')}` : '';
  const cv = (a.solo.length || a.group.length || extras || presseBlock) ? `
    <div class="cv">${cvBlock('Solo exhibitions', a.solo)}${cvBlock('Group exhibitions', a.group)}${extras}${presseBlock}
    </div>` : '';

  /* the other artists of each show this one was in — internal links, and the only way two record pages find each other */
  const withRows = aShows.map(sh => {
    const others = sh.artists.filter(n => n !== a.name).map(n => { const b = ARTISTS.find(x => x.name === n); return b ? `<a href="../${b.slug}/">${esc(n)}</a>` : esc(n); });
    return others.length ? `<div class="cv-row"><span class="cv-yr">${esc(sh.code)}</span><span><a href="../../expositions/${sh.slug}/">${esc(sh.title)}</a>, ${T('avec', UI.withArtists)} ${others.join(', ')}</span></div>` : '';
  }).filter(Boolean);
  const withBlock = withRows.length ? `
    <div class="cv">
    <h2 class="cv-section">${T('Expositions collectives chez Kramer', UI.groupAtKramer)}</h2>
    ${withRows.join('\n    ')}
    </div>` : '';

  const main = `  <p class="crumb"><a href="../">${T('Registre des artistes', UI.artistRegister)}</a> › ${esc(a.name)}</p>

  <article>
  <h1 class="a-name">${esc(a.name)}</h1>
  <p class="a-ref">${T('Entrée', UI.entry)} ${entry} · ${aShows.map(s => esc(s.title)).join(' / ')}</p>
  <div class="a-fields">
      ${fields}
  </div>

  ${bio}
${works}${cv}${withBlock}
  </article>
  ${pageFoot(DEPTH, `artistes/${a.slug}/`)}`;

  const script = `/* email assembled at runtime so it stays out of the static source */
(function(){
  var addr='contact'+'@'+'kramer'+String.fromCharCode(46)+'paris';
  document.querySelectorAll('.work-inquire').forEach(function(el){
    var t=el.getAttribute('data-t'), d=el.getAttribute('data-d'), s=el.getAttribute('data-s'), ref=el.getAttribute('data-r');
    var subj=encodeURIComponent('${T('Demande', UI.inquirySubject)} — '+ref+' · '+t);
    var body=encodeURIComponent('${T('Bonjour,', UI.inquiryHello)}\\n\\n${T("Je souhaite recevoir la fiche de l\\'œuvre suivante :", UI.inquiryBody)}\\n— '+t+' ('+d+'), '+s+'\\n${T('Réf.', 'Ref.')} '+ref+'\\n\\n');
    el.setAttribute('href','mailto:'+addr+'?subject='+subj+'&body='+body);
  });
})();
`;

  return shell({
    depth: DEPTH, alt: `artistes/${a.slug}/`, title: titleTxt, desc: descTxt, url,
    ogType: 'profile', ogTitle: `${a.name} — Kramer`, ogDesc,
    ogImage: heroImg || LOGO,
    ogAlt: heroImg ? a.name + (a.works[0] ? ' — ' + a.works[0].t : '') : GALLERY_ALT,
    ld: jsonld, topRight: `${T('Entrée', UI.entry)} ${entry}`, main, script,
  });
}

/* ------------------------------------------------------------
   SHOW PAGE — /expositions/<slug>/
------------------------------------------------------------ */
function showPage(s) {
  const st0 = statusOf(s); s = view(s);
  const DEPTH = LG === 'en' ? 3 : 2, UPD = '../'.repeat(DEPTH);
  const url = showUrl(s);
  const status = stLbl(st0);
  const events = [...(s.events || [])].sort((a, b) => b.day.localeCompare(a.day));
  const views = s.views || [];
  const free = d => st0 === 'terminée' ? d : d.replace('sur rendez-vous', 'sur rendez-vous, entrée libre').replace('by appointment', 'by appointment, free entry');
  const metaDesc = free(s.metaDesc || `« ${s.title} » (${s.code}) — exposition, ${metaDates(s)}${s.cur ? ', commissariat ' + s.cur : ''}. Kramer, galerie d'art contemporain, Paris 10e.`);
  const titleTxt = T(`${s.title} — exposition (${s.code}) · Kramer, Paris`, `${s.title} — exhibition (${s.code}) · Kramer, Paris`);
  const ogImage = views.length ? `${SITE}/images/installation/${views[0].f}` : LOGO;

  const webpage = {
    '@type': 'WebPage', '@id': url, url, name: titleTxt, description: metaDesc, inLanguage: LG,
    mainEntity: { '@id': `${url}#exposition` }, isPartOf: IS_PART_OF, breadcrumb: { '@id': `${url}#breadcrumb` },
  };
  const breadcrumb = breadcrumbNode(url, [[T('Accueil', UI.home), `${SITE}${LP()}/`], [T('Registre des expositions', UI.showRegister), `${SITE}${LP()}/expositions/`], [s.title, url]]);
  const ld = { '@context': 'https://schema.org', '@graph': [webpage, breadcrumb, GAL(), exhibitionNode(s), ...eventNodes(s)] };

  const field = (lbl, val) => `<div class="a-field"><span class="a-lbl">${lbl}</span><span class="a-val">${esc(val)}</span></div>`;
  const fields = [
    field(UI.dates, s.dates),
    s.hours ? field(T('Horaires', UI.hours), s.hours) : '',
    field(T('Lieu', UI.place), '132 Bd de Magenta, 75010 Paris'),
    s.cur ? field(T('Commissariat', UI.curated), s.cur) : '',
  ].filter(Boolean).join('\n      ');

  const heading = (label, n) => `    <h2 class="s-head">${label}${n ? ` — ${entriesN(n)}` : ''}</h2>`;
  const blocks = [];
  if (s.prose && LG === 'en') blocks.push(`    <div class="show-prose">
      <div class="prose" lang="en">${s.prose.en.replace(/\s+$/, '')}
      </div>
    </div>`);
  else if (s.prose) blocks.push(`    <div class="show-prose">
      <p class="lang-toggle">Texte · <a href="#" id="lt-fr" class="on" onclick="setProseLang('fr');return false">FR</a> / <a href="#" id="lt-en" onclick="setProseLang('en');return false">EN</a></p>
      <div class="prose" id="prose-fr" lang="fr">${s.prose.fr.replace(/\s+$/, '')}
      </div>
      <div class="prose" id="prose-en" lang="en" hidden>${s.prose.en.replace(/\s+$/, '')}
      </div>
    </div>`);
  if (s.artists.length) blocks.push(`${heading(T('Artistes', UI.artists), s.artists.length)}
      <ul class="artist-list">
${showRoster(s, '../../artistes/')}
      </ul>`);
  /* the works of the show as text: the checklist (artist, title, year, materials, size) — no prices, no values.
     It is what lets a search for a work's title find the show, and it is the list a documentation site wants. */
  const checklist = ARTISTS.flatMap(a0 => a0.works.filter(w => showOfWork(a0, w).code === s.code).map(w => [aview(a0), w]));
  if (checklist.length) blocks.push(`${heading(T('Œuvres', UI.works), checklist.length)}
      <div class="cv">
        ${checklist.map(([a1, w]) => `<div class="cv-row"><span class="cv-yr">${esc(String(w.d || ''))}</span><span><a href="${'../'.repeat(2)}artistes/${a1.slug}/">${esc(a1.name)}</a>, <em>${esc(w.t)}</em>${[w.m, dc(w.s), w.e].filter(Boolean).length ? '. ' + [w.m, dc(w.s), w.e].filter(Boolean).map(esc).join(', ') : ''}.</span></div>`).join('\n        ')}
      </div>`);
  if (views.length) blocks.push(`${heading(T("Vues d'installation", UI.installationViews), views.length)}
      <div class="view-grid">
${views.map(v => `        <div class="view-item"><div class="view-img"><img src="${UPD}images/installation/${esc(v.f)}" class="plate-img" alt="${esc(v.alt)}" loading="lazy" decoding="async"></div><p class="view-cap">${T('«', '“')}${esc(s.title)}${T('»', '”')}, ${T("vue d'installation", UI.installationView)}, KRAMER, Paris, ${s.from.slice(0, 4)}. ${T('Photo :', 'Photo:')} ${esc(v.ph || 'Kramer')}.</p></div>`).join('\n')}
      </div>`);
  if (events.length) blocks.push(`${heading(T('Événements', UI.events), events.length)}
      <ul class="ev-list">

${events.map(ev => eventItem(ev, { base: UPD })).join('\n\n')}

      </ul>`);
  const presse = pressRows(s.press);
  if (presse.length) blocks.push(`${heading(T('Presse', UI.press), presse.length)}
      <div class="cv">
        ${presse.join('\n        ')}
      </div>`);
  const docs = docRows(s.docs);
  if (docs.length) blocks.push(`${heading('Documents', docs.length)}
      <div class="cv">
        ${docs.join('\n        ')}
      </div>`);

  const main = `  <p class="crumb"><a href="../">${T('Registre des expositions', UI.showRegister)}</a> › ${esc(s.title)}</p>

  <article>
  <h1 class="a-name">${esc(s.title)}</h1>
  <p class="a-ref">${s.code} · ${status}</p>
  <div class="a-fields">
      ${fields}
  </div>

${blocks.join('\n\n')}
  </article>
  ${pageFoot(DEPTH, `expositions/${s.slug}/`)}`;

  const script = (s.prose && LG === 'fr' ? `/* FR / EN toggle — both texts are in the HTML, so both are crawlable; no persistence */
function setProseLang(l){
  document.getElementById('prose-fr').hidden=(l!=='fr');
  document.getElementById('prose-en').hidden=(l!=='en');
  document.getElementById('lt-fr').classList.toggle('on',l==='fr');
  document.getElementById('lt-en').classList.toggle('on',l==='en');
}
` : '');

  return shell({
    depth: DEPTH, alt: `expositions/${s.slug}/`, title: titleTxt, desc: metaDesc, url,
    ogTitle: `${s.title} — Kramer`, ogDesc: T(`Exposition ${s.dates} · Kramer, galerie d'art contemporain, Paris 10e`, `Exhibition ${s.dates} · Kramer, contemporary art gallery, Paris 10th`),
    ogImage, ogAlt: views.length ? `${s.title} — ${T("vue d'installation", UI.installationView)}` : GALLERY_ALT,
    ld, topRight: s.code, main, script,
  });
}

/* ------------------------------------------------------------
   /expositions/ — the register of shows: en cours / à venir / passées
------------------------------------------------------------ */
function expositionsIndex() {
  const DEPTH = LG === 'en' ? 2 : 1;
  const url = `${SITE}${LP()}/expositions/`;
  const titleTxt = T('Registre des expositions · Kramer, Paris', 'Exhibition register · Kramer, Paris');
  const desc = T(`Registre des expositions de Kramer, galerie d'art contemporain, Paris 10e : ${showsAsc.map(s => `${s.code} « ${s.title} »`).join(', ')}.`, `Exhibition register of Kramer, contemporary art gallery, Paris 10th: ${showsAsc.map(s => `${s.code} “${s.title}”`).join(', ')}.`);
  const groups = [[T('En cours', 'Current'), 'en cours'], [T('À venir', 'Upcoming'), 'à venir'], [T('Passées', 'Past'), 'terminée']]
    .map(([label, st]) => [label, showsDesc.filter(s => statusOf(s) === st)]).filter(([, l]) => l.length);
  const body = groups.map(([label, list]) => `    <h2 class="s-head">${label} — ${entriesN(list.length)}</h2>
    <ul class="ev-list">
${list.map(s => showItem(s, `${s.slug}/`, { artists: true, status: false })).join('\n')}
    </ul>`).join('\n\n');
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebPage', '@id': url, url, name: titleTxt, description: desc, inLanguage: LG, isPartOf: IS_PART_OF, breadcrumb: { '@id': `${url}#breadcrumb` },
        mainEntity: { '@type': 'ItemList', itemListElement: showsDesc.map((s, i) => ({ '@type': 'ListItem', position: i + 1, name: s.title, url: showUrl(s) })) } },
      breadcrumbNode(url, [[T('Accueil', UI.home), `${SITE}${LP()}/`], [T('Registre des expositions', UI.showRegister), url]]),
      GAL(),
    ],
  };
  const main = `  <p class="crumb"><a href="${'../'.repeat(DEPTH - 1) || './'}">${T('Accueil', UI.home)}</a> › ${T('Registre des expositions', UI.showRegister)}</p>

  <article>
  <h1 class="a-name">${T('Registre des expositions', UI.showRegister)}</h1>
  <p class="a-ref">${entriesN(SHOWS.length)}</p>

${body}
  </article>
  ${pageFoot(DEPTH, 'expositions/')}`;
  return shell({ depth: DEPTH, alt: 'expositions/', title: titleTxt, desc, url, ogTitle: `${T('Registre des expositions', UI.showRegister)} — Kramer`, ogDesc: desc, ogImage: LOGO, ogAlt: GALLERY_ALT, ld, topRight: T('Registre', UI.registry), main, script: '' });
}

/* ------------------------------------------------------------
   /artistes/ — the artist register: one alphabetical list, every name
   that has appeared, with the code(s) it appears under
------------------------------------------------------------ */
function artistesIndex(rows) {
  const DEPTH = LG === 'en' ? 2 : 1;
  const url = `${SITE}${LP()}/artistes/`;
  const titleTxt = T('Registre des artistes · Kramer, Paris', 'Artist register · Kramer, Paris');
  const desc = T(`Registre des artistes de Kramer, galerie d'art contemporain, Paris 10e — ${plural(rows.length, 'entrée')} : les artistes exposés et les programmes vidéo.`, `Artist register of Kramer, contemporary art gallery, Paris 10th — ${UI.entries(rows.length)}: the exhibited artists and the video programmes.`);
  const items = rows.map(r => {
    const rec = ARTIST_BY_NAME.get(r.name);
    return artistItem(r.name, rec ? `${rec.slug}/` : '', r.codes.join(' · '), rec ? artistHeroImg(rec) : '');
  }).join('\n');
  const linked = rows.filter(r => ARTIST_BY_NAME.has(r.name));
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebPage', '@id': url, url, name: titleTxt, description: desc, inLanguage: LG, isPartOf: IS_PART_OF, breadcrumb: { '@id': `${url}#breadcrumb` },
        mainEntity: { '@type': 'ItemList', itemListElement: linked.map((r, i) => ({ '@type': 'ListItem', position: i + 1, name: r.name, url: `${SITE}${LP()}/artistes/${ARTIST_BY_NAME.get(r.name).slug}/` })) } },
      breadcrumbNode(url, [[T('Accueil', UI.home), `${SITE}${LP()}/`], [T('Registre des artistes', UI.artistRegister), url]]),
      GAL(),
    ],
  };
  const main = `  <p class="crumb"><a href="${'../'.repeat(DEPTH - 1) || './'}">${T('Accueil', UI.home)}</a> › ${T('Registre des artistes', UI.artistRegister)}</p>

  <article>
  <h1 class="a-name">${T('Registre des artistes', UI.artistRegister)}</h1>
  <p class="a-ref">${entriesN(rows.length)}</p>

  <ul class="artist-list">
${items}
  </ul>
  </article>
  ${pageFoot(DEPTH, 'artistes/')}
  <div class="artist-hover-preview" id="ahp" aria-hidden="true"><img id="ahp-img" alt=""></div>`;
  return shell({ depth: DEPTH, alt: 'artistes/', title: titleTxt, desc, url, ogTitle: `${T('Registre des artistes', UI.artistRegister)} — Kramer`, ogDesc: desc, ogImage: LOGO, ogAlt: GALLERY_ALT, ld, topRight: T('Registre', UI.registry), main, script: ARTIST_HOVER_JS });
}

/* /artistes/ only: floats a work plate beside a name on hover/focus — a quick look before
   clicking through. Desktop-only (gated on hover+fine-pointer so touch gets no dead preview). */
const ARTIST_HOVER_JS = `(function(){
  if(!window.matchMedia('(hover:hover) and (pointer:fine)').matches) return;
  var box=document.getElementById('ahp'), img=document.getElementById('ahp-img');
  if(!box||!img) return;
  function place(x,y){
    var w=box.offsetWidth||220,h=box.offsetHeight||220;
    if(x+w>window.innerWidth-12) x=x-48-w;
    if(x<12) x=12;
    if(y<12) y=12;
    if(y+h>window.innerHeight-12) y=window.innerHeight-12-h;
    box.style.transform='translate('+x+'px,'+y+'px)';
  }
  document.querySelectorAll('.artist-item a[data-hover-img]').forEach(function(a){
    a.addEventListener('mouseenter',function(){ img.src=a.getAttribute('data-hover-img'); box.classList.add('on'); });
    a.addEventListener('mousemove',function(e){ place(e.clientX+24,e.clientY-40); });
    a.addEventListener('mouseleave',function(){ box.classList.remove('on'); });
    a.addEventListener('focus',function(){
      img.src=a.getAttribute('data-hover-img');
      var r=a.getBoundingClientRect();
      place(r.right+24,r.top);
      box.classList.add('on');
    });
    a.addEventListener('blur',function(){ box.classList.remove('on'); });
  });
})();
`;


/* ------------------------------------------------------------
   TEXTES — signed editorial texts, one markdown file each in build/texts/ (see its README).
   Nothing is generated while the folder holds no text: no page, no home section, no sitemap row.
------------------------------------------------------------ */
const loadTexts = () => {
  const dir = join(WEB, 'build', 'texts');
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter(f => f.endsWith('.md') && f.toLowerCase() !== 'readme.md').sort().map(f => {
    const raw = readFileSync(join(dir, f), 'utf8');
    const m = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
    if (!m) throw new Error(`texts/${f}: front matter missing`);
    const fm = {};
    for (const line of m[1].split('\n')) { const k = line.match(/^(\w+):\s*(.*?)\s*(?:#.*)?$/); if (k) fm[k[1]] = k[2]; }
    for (const k of ['slug', 'title', 'desc', 'date', 'lang']) if (!fm[k]) throw new Error(`texts/${f}: "${k}" missing`);
    if (!/^[a-z0-9-]+$/.test(fm.slug)) throw new Error(`texts/${f}: slug must be lowercase ASCII with hyphens`);
    if (!['fr', 'en'].includes(fm.lang)) throw new Error(`texts/${f}: lang must be fr or en`);
    return { ...fm, body: m[2].trim(), about: fm.about ? fm.about.split(',').map(x => x.trim()).filter(Boolean) : [] };
  });
};
const TEXTS = loadTexts();
const textPath = t => t.lang === 'en' ? `en/texts/${t.slug}/` : `textes/${t.slug}/`;
const textUrl = t => `${SITE}/${textPath(t)}`;
const TEXT_BY_LANG = lang => TEXTS.filter(t => t.lang === lang).sort((a, b) => b.date.localeCompare(a.date));
/* [[Hugo Hectus]] → artist page, [[KR04]] → show page; anchor = the name or title. Any other [[…]] is an error. */
const mdInline = (txt, up) => esc(txt)
  .replace(/\[\[([^\]]+)\]\]/g, (_, n) => {
    const a = ARTISTS.find(x => x.name === n);
    if (a) return `<a href="${up}artistes/${a.slug}/">${n}</a>`;
    const sh = SHOWS.find(x => x.code === n);
    if (sh) return `<a href="${up}expositions/${sh.slug}/">${esc(sh.title)}</a>`;
    throw new Error(`texts: [[${n}]] is neither an artist with a page nor a show code`);
  })
  .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+|\/[^)\s]*)\)/g, (_, l, h) => `<a href="${h}"${h.startsWith('http') ? ' rel="noopener"' : ''}>${l}</a>`)
  .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/\*([^*]+)\*/g, '<em>$1</em>');
const mdBody = (md, up) => md.split(/\n{2,}/).map(b => {
  b = b.trim();
  let m;
  if ((m = b.match(/^(#{2,3})\s+(.*)$/))) return `<h${m[1].length}>${mdInline(m[2], up)}</h${m[1].length}>`;
  if (/^(-|\*)\s/.test(b)) return `<ul>${b.split('\n').map(l => `<li>${mdInline(l.replace(/^(-|\*)\s+/, ''), up)}</li>`).join('')}</ul>`;
  if (b.startsWith('>')) return `<blockquote>${mdInline(b.split('\n').map(l => l.replace(/^>\s?/, '')).join(' '), up)}</blockquote>`;
  return `<p>${mdInline(b.replace(/\n/g, ' '), up)}</p>`;
}).join('\n');
const AUTHOR = { '@type': 'Organization', name: 'Kramer', url: `${SITE}/` };   // always «Kramer» (Matteo, 2026-12-01)
const textPage = t => {
  const depth = t.lang === 'en' ? 3 : 2, up = '../'.repeat(depth), url = textUrl(t);
  const idxUrl = `${SITE}/${t.lang === 'en' ? 'en/texts/' : 'textes/'}`;
  const idxName = t.lang === 'en' ? 'Texts' : 'Textes';
  const alt = t.alt && TEXTS.find(x => x.slug === t.alt && x.lang !== t.lang);
  if (t.alt && !alt) warn(`text « ${t.title} »: alt "${t.alt}" is not a text in the other language`);
  const about = t.about.map(n => {
    const a = ARTISTS.find(x => x.name === n), sh = SHOWS.find(x => x.code === n);
    if (a) return { '@type': 'Person', name: a.name, url: `${SITE}/artistes/${a.slug}/` };
    if (sh) return { '@type': 'ExhibitionEvent', name: sh.title, url: showUrl(sh) };
    throw new Error(`text « ${t.title} »: about "${n}" is neither an artist nor a show code`);
  });
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'WebPage', '@id': url, url, name: t.title, description: t.desc, inLanguage: t.lang, isPartOf: IS_PART_OF, breadcrumb: { '@id': `${url}#breadcrumb` }, mainEntity: { '@id': `${url}#article` } },
    breadcrumbNode(url, [[T('Accueil', 'Home'), `${SITE}${LP()}/`], [idxName, idxUrl], [t.title, url]]),
    { '@type': 'Article', '@id': `${url}#article`, headline: t.title, description: t.desc, inLanguage: t.lang, url, mainEntityOfPage: { '@id': url },
      datePublished: t.date, dateModified: t.updated || t.date, author: AUTHOR, publisher: { '@id': GALLERY_ID }, image: LOGO,
      ...(about.length ? { about } : {}) },
    GAL(),
  ] };
  const headExtra = alt ? [[t, t.lang], [alt, alt.lang]].map(([x, l]) => `<link rel="alternate" hreflang="${l}" href="${textUrl(x)}">\n`).join('') + `<link rel="alternate" hreflang="x-default" href="${textUrl(t.lang === 'fr' ? t : alt)}">\n` : '';
  const main = `  <p class="crumb"><a href="${'../'.repeat(t.lang === 'en' ? depth - 1 : depth)}">${T('Accueil', 'Home')}</a> › <a href="../">${idxName}</a></p>

  <article>
  <h1 class="a-name">${esc(t.title)}</h1>
  <p class="a-ref">${pressDate(t.updated || t.date)} · Kramer</p>
  <div class="prose text-body">
${mdBody(t.body, up)}
  </div>
  </article>
  ${pageFoot(depth)}`;
  return shell({ depth, lang: t.lang, headExtra, title: `${t.title} · Kramer, Paris`, desc: t.desc, url, ogTitle: `${t.title} — Kramer`, ogDesc: t.desc, ogImage: LOGO, ogAlt: GALLERY_ALT, ogType: 'article', ld, topRight: idxName, main, script: '' });
};
const textsIndex = lang => {
  const list = TEXT_BY_LANG(lang), depth = lang === 'en' ? 2 : 1, up = '../'.repeat(depth);
  const url = `${SITE}/${lang === 'en' ? 'en/texts/' : 'textes/'}`;
  const name = lang === 'en' ? 'Texts' : 'Textes';
  const desc = lang === 'en' ? `Texts signed by Matteo Kramer — notes from the practice of an art gallery in Paris.` : `Textes signés Matteo Kramer — notes tirées de la pratique d'une galerie d'art contemporain à Paris.`;
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'CollectionPage', '@id': url, url, name, description: desc, inLanguage: lang, isPartOf: IS_PART_OF, breadcrumb: { '@id': `${url}#breadcrumb` } },
    breadcrumbNode(url, [[T('Accueil', 'Home'), `${SITE}${LP()}/`], [name, url]]), GAL(),
  ] };
  const items = list.map(t => `        <li class="ev-item"><a class="ev-link" href="${t.slug}/"><div class="ev-body"><p class="exh-ref">${pressDate(t.date)}</p><p class="ac-big">${esc(t.title)}</p></div></a></li>`).join('\n');
  const main = `  <p class="crumb"><a href="${'../'.repeat(lang === 'en' ? depth - 1 : depth)}">${T('Accueil', 'Home')}</a> › ${name}</p>

  <article>
  <h1 class="a-name">${name}</h1>
  <p class="a-ref">${plural(list.length, lang === 'en' ? 'text' : 'texte')}</p>
      <ul class="ev-list">
${items}
      </ul>
  </article>
  ${pageFoot(depth)}`;
  return shell({ depth, lang, title: `${name} · Kramer, Paris`, desc, url, ogTitle: `${name} — Kramer`, ogDesc: desc, ogImage: LOGO, ogAlt: GALLERY_ALT, ld, topRight: name, main, script: '' });
};


/* ------------------------------------------------------------
   /en/ — the English front page. The French home is hand-written and scripted; this one is
   generated and plain: who, where, the current show, the two registers, how to book.
------------------------------------------------------------ */
function homeEn() {
  const DEPTH = 1, url = `${SITE}/en/`;
  const cur = view(CURRENT);
  const lead = { 'en cours': 'Current exhibition', 'à venir': 'Next exhibition', 'terminée': 'Latest exhibition' }[statusOf(CURRENT)];
  const titleTxt = 'Kramer — contemporary art gallery · Paris 10th';
  const desc = `Kramer — contemporary art gallery, Paris 10th, free entry by appointment. ${lead}: “${cur.title}” (${cur.code}), ${metaDates(CURRENT)}.`;
  const ogDesc = `${lead} “${cur.title}” · ${metaDates(CURRENT)} · contemporary art gallery, Paris 10th`;
  const gallery = { ...GALLERY_EN, knowsAbout: ['contemporary art', 'painting', 'sculpture', 'photography', 'drawing', 'printmaking', 'installation', 'collage', 'screen printing', 'video art'] };
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'WebPage', '@id': url, url, name: titleTxt, description: desc, inLanguage: 'en', isPartOf: IS_PART_OF, about: { '@id': GALLERY_ID } },
    gallery, exhibitionNode(CURRENT), ...eventNodes(CURRENT),
  ] };
  const past = showsDesc.filter(x => x !== CURRENT);
  const field = (lbl, val) => `<div class="a-field"><span class="a-lbl">${lbl}</span><span class="a-val">${val}</span></div>`;
  const main = `  <article>
  <h1 class="a-name">Kramer</h1>
  <p class="a-ref">Contemporary art gallery · Paris 10th · by appointment</p>
  <div class="a-fields">
      ${field('Address', `<a href="${esc(MAP_URL)}" target="_blank" rel="noopener">132 Bd de Magenta, 75010 Paris</a>`)}
      ${field('Hours', 'By appointment')}
      ${field('Phone', `<a href="tel:${PHONE_TEL}">${esc(PHONE_SHOWN)}</a>`)}
      ${field('Instagram', '<a href="https://www.instagram.com/galeriekramer/" target="_blank" rel="noopener">@galeriekramer</a>')}
  </div>

    <h2 class="s-head">${lead}</h2>
    <ul class="ev-list">
${showItem(CURRENT, `expositions/${CURRENT.slug}/`, { artists: true, status: false })}
    </ul>
${cur.prose ? `    <div class="show-prose"><div class="prose" lang="en">${cur.prose.en.replace(/\s+$/, '')}
    </div></div>
` : ''}
    <h2 class="s-head">Exhibition register — ${UI.entries(SHOWS.length)}</h2>
    <ul class="ev-list">
${past.map(x => showItem(x, `expositions/${x.slug}/`, { showCode: false, status: false, checkbox: true, cur: false })).join('\n')}
    </ul>
    <p class="reg-more"><a href="expositions/">Full register — ${UI.entries(SHOWS.length)} →</a></p>

    <h2 class="s-head">Artist register — ${UI.entries(REG.length)}</h2>
    <ul class="artist-list">
${showRoster(CURRENT, 'artistes/')}
    </ul>
    <p class="reg-more"><a href="artistes/">Full register — ${UI.entries(REG.length)} →</a></p>

    <div id="section-acces">
    <h2 class="s-head">Visits</h2>
    <div class="prose text-body">
      <p>Visits are by appointment. Write to <span id="contact-email-p"></span> or call <a href="tel:${PHONE_TEL}">${esc(PHONE_SHOWN)}</a>; access details are given when you book.</p>
    </div>
    </div>
  </article>
  ${pageFoot(DEPTH, '')}`;
  const script = `(function(){
  var addr='contact'+'@'+'kramer'+String.fromCharCode(46)+'paris';
  var p=document.getElementById('contact-email-p');
  if(p)p.innerHTML='<a href="mailto:'+addr+'">'+addr+'</a>';
})();
`;
  return shell({ depth: DEPTH, alt: '', back: { href: '../', label: 'Français' }, title: titleTxt, desc, url, ogTitle: 'Kramer', ogDesc, ogImage: LOGO, ogAlt: GALLERY_ALT, ld, topRight: 'Kramer · Paris', main, script });
}

/* ------------------------------------------------------------
   /visite/ + /en/visite/ — how to visit: address, metro, by appointment, phone, e-mail,
   the current (and next) show. Added 2026-12-16 for «horaires kramer» / «galerie sur
   rendez-vous paris» searches and as the Google profile's appointment link. Same wording
   as the home page's access section; the form itself stays on the home page (#form-rsvp).
   No floor, no door code: access details are given when a visit is booked.
------------------------------------------------------------ */
const EMAIL_JS = `(function(){
  var addr='contact'+'@'+'kramer'+String.fromCharCode(46)+'paris';
  var p=document.getElementById('contact-email-p');
  if(p)p.innerHTML='<a href="mailto:'+addr+'">'+addr+'</a>';
})();
`;
function visitPage() {
  const DEPTH = LG === 'en' ? 2 : 1, up = '../'.repeat(DEPTH), homeUp = '../';   // up = the site root (the form lives on the French home), homeUp = this language's home
  const url = `${SITE}${LP()}/visite/`;
  const name = T('Visiter la galerie', 'Visit the gallery');
  const titleTxt = T("Visite sur rendez-vous — Kramer, galerie d'art contemporain, Paris 10e", 'Visits by appointment — Kramer, contemporary art gallery, Paris 10th');
  const cur = view(CURRENT), lead = T({ 'en cours': 'Exposition en cours', 'à venir': 'Prochaine exposition', 'terminée': 'Dernière exposition' }[statusOf(CURRENT)], { 'en cours': 'Current exhibition', 'à venir': 'Next exhibition', 'terminée': 'Latest exhibition' }[statusOf(CURRENT)]);
  const desc = T(`Visiter Kramer, galerie d'art contemporain au 132 Bd de Magenta, Paris 10e (métro Gare du Nord / Barbès) : entrée libre, sur rendez-vous. ${lead} : « ${cur.title} », ${metaDates(CURRENT)}.`,
    `Visiting Kramer, contemporary art gallery at 132 Bd de Magenta, Paris 10th (metro Gare du Nord / Barbès): free entry, by appointment. ${lead}: “${cur.title}”, ${metaDates(CURRENT)}.`);
  const next = showsAsc.filter(s => s !== CURRENT && statusOf(s) === 'à venir');
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'ContactPage', '@id': url, url, name: titleTxt, description: desc, inLanguage: LG, isPartOf: IS_PART_OF, about: gRef, mainEntity: gRef, breadcrumb: { '@id': `${url}#breadcrumb` } },
    breadcrumbNode(url, [[T('Accueil', UI.home), `${SITE}${LP()}/`], [name, url]]),
    GAL(), exhibitionNode(CURRENT), ...eventNodes(CURRENT),
  ] };
  const field = (lbl, val) => `<div class="a-field"><span class="a-lbl">${lbl}</span><span class="a-val">${val}</span></div>`;
  const formHref = `${up}#form-rsvp`;
  const main = `  <p class="crumb"><a href="${homeUp}">${T('Accueil', UI.home)}</a> › ${name}</p>

  <article>
  <h1 class="a-name">${name}</h1>
  <p class="a-ref">${T("Galerie d'art contemporain · Paris 10e · sur rendez-vous", 'Contemporary art gallery · Paris 10th · by appointment')}</p>
  <div class="a-fields">
      ${field(T('Adresse', 'Address'), `<a href="${esc(MAP_URL)}" target="_blank" rel="noopener">${esc(NAP_ADDRESS)}</a>`)}
      ${field(T('Métro', 'Metro'), 'Gare du Nord / Barbès')}
      ${field(T('Horaires', UI.hours), T('Sur rendez-vous', 'By appointment'))}
      ${field(T('Téléphone', 'Phone'), `<a href="tel:${PHONE_TEL}">${esc(PHONE_SHOWN)}</a>`)}
      ${field('E-mail', '<span id="contact-email-p"></span>')}
      ${field('Instagram', '<a href="https://www.instagram.com/galeriekramer/" target="_blank" rel="noopener">@galeriekramer</a>')}
  </div>

    <h2 class="s-head">${T('Prendre rendez-vous', 'Booking a visit')}</h2>
    <div class="prose text-body">
      ${T(`<p>Les visites se font sur rendez-vous. Écrivez via le <a href="${formHref}">formulaire de contact</a>, par e-mail ou par téléphone. Les modalités d'accès sont communiquées à la prise de rendez-vous.</p>`,
        `<p>Visits are by appointment. Write through the <a href="${formHref}" hreflang="fr">contact form</a>, by e-mail or by phone. Access details are given when you book.</p>`)}
    </div>

    <h2 class="s-head">${lead}</h2>
    <ul class="ev-list">
${showItem(CURRENT, `${homeUp}expositions/${CURRENT.slug}/`, { artists: true, status: false })}
    </ul>
${next.length ? `    <h2 class="s-head">${T('À venir', 'Upcoming')}</h2>
    <ul class="ev-list">
${next.map(s => showItem(s, `${homeUp}expositions/${s.slug}/`, { artists: true, status: false })).join('\n')}
    </ul>
` : ''}    <p class="reg-more" style="padding:0 10px"><a href="${homeUp}expositions/">${T('Registre des expositions', UI.showRegister)} — ${entriesN(SHOWS.length)} →</a></p>
  </article>
  ${pageFoot(DEPTH, 'visite/')}`;
  return shell({ depth: DEPTH, alt: 'visite/', title: titleTxt, desc, url, ogTitle: `${name} — Kramer`, ogDesc: desc, ogImage: LOGO, ogAlt: GALLERY_ALT, ld, topRight: 'Kramer · Paris', main, script: EMAIL_JS });
}

/* ------------------------------------------------------------
   /guides/galeries-independantes-paris/ + /en/guides/independent-galleries-paris/
   UNLINKED (Matteo, 2026-12-17): no page links here. Sitemap + llms.txt only.
------------------------------------------------------------ */
const GUIDE_FR = 'guides/galeries-independantes-paris/', GUIDE_EN = 'en/guides/independent-galleries-paris/';
function galleriesGuide() {
  const en = LG === 'en', DEPTH = en ? 3 : 2, path = en ? GUIDE_EN : GUIDE_FR, url = `${SITE}/${path}`;
  const d = GUIDE_CHECKED.split('-'), dFr = `${+d[2]} décembre ${d[0]}`, dEn = `${+d[2]} December ${d[0]}`;
  const title = T("Galeries d'art contemporain indépendantes à Paris : adresses et horaires", 'Independent contemporary art galleries in Paris: addresses and hours');
  const h1 = T("Galeries d'art contemporain indépendantes à Paris", 'Independent contemporary art galleries in Paris');
  const desc = T(`${GALLERIES.length} galeries d'art contemporain indépendantes à Paris et Romainville : adresses, horaires et sites, relevés le ${dFr}.`,
    `${GALLERIES.length} independent contemporary art galleries in Paris and Romainville: addresses, opening hours and websites, checked on ${dEn}.`);
  const host = u => u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
  const items = GALLERIES.map(g => {
    const web = en && g.webEn ? g.webEn : g.web;
    const links = [`<a href="${esc(web)}" target="_blank" rel="noopener">${esc(host(g.web))}</a>`, g.ig ? `<a href="https://www.instagram.com/${esc(g.ig)}/" target="_blank" rel="noopener">@${esc(g.ig)}</a>` : ''].filter(Boolean).join(' · ');
    const lines = [esc(en ? g.adrEn : g.adr), esc(en ? g.hEn : g.h), g.x ? esc(en ? g.xEn : g.x) : '', links].filter(Boolean).join('<br>');
    return `    <h2 class="s-head">${esc(g.n)}</h2>\n    <div class="prose text-body"><p>${lines}</p></div>`;
  }).join('\n');
  const listLd = { '@type': 'ItemList', name: h1, numberOfItems: GALLERIES.length, itemListOrder: 'https://schema.org/ItemListOrderAscending',
    itemListElement: GALLERIES.map((g, i) => ({ '@type': 'ListItem', position: i + 1, item: g.self ? gRef : { '@type': 'ArtGallery', name: g.n, url: g.web, address: en ? g.adrEn : g.adr, ...(g.ig ? { sameAs: [`https://www.instagram.com/${g.ig}/`] } : {}) } })) };
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'Article', '@id': url, url, headline: title, description: desc, inLanguage: LG, datePublished: GUIDE_CHECKED, dateModified: GUIDE_CHECKED, author: AUTHOR, publisher: gRef, isPartOf: IS_PART_OF, mainEntity: listLd },
    GAL(),
  ] };
  const headExtra = `<link rel="alternate" hreflang="fr" href="${SITE}/${GUIDE_FR}">\n<link rel="alternate" hreflang="en" href="${SITE}/${GUIDE_EN}">\n<link rel="alternate" hreflang="x-default" href="${SITE}/${GUIDE_FR}">\n`;
  const main = `  <article>
  <h1 class="a-name">${h1}</h1>
  <p class="a-ref">${T(`Carnet d'adresses · relevé le ${dFr}`, `Address book · checked on ${dEn}`)}</p>
    <div class="prose text-body">
      ${T(`<p>Ce carnet réunit ${GALLERIES.length} galeries d'art contemporain indépendantes, à Paris et à Romainville. Pour chacune, l'adresse, les horaires et le site, relevés le ${dFr} sur le site de la galerie. Les galeries sont classées par ordre alphabétique. Les horaires changent pendant les montages et les fêtes : vérifiez sur le site de la galerie avant de vous déplacer.</p>`,
        `<p>This address book lists ${GALLERIES.length} independent contemporary art galleries in Paris and Romainville. Each entry gives the address, opening hours and website, taken from the gallery's own site on ${dEn}. The galleries are in alphabetical order. Hours change during installs and holidays, so check the gallery's site before you go.</p>`)}
    </div>
${items}
    <h2 class="s-head">${T('Sources', 'Sources')}</h2>
    <div class="prose text-body">
      ${T(`<p>Adresses et horaires : site de chaque galerie, consulté le ${dFr}. Années de création, et adresse et horaires de Sultana : fiches du <a href="https://www.comitedesgaleriesdart.com" target="_blank" rel="noopener">Comité professionnel des galeries d'art</a>, rédigées par les galeries. Une erreur, une adresse qui a changé : écrivez-nous, la page est corrigée dans la semaine.</p>`,
        `<p>Addresses and hours: each gallery's own site, read on ${dEn}. Founding years, and Sultana's address and hours: the galleries' pages at the <a href="https://www.comitedesgaleriesdart.com" target="_blank" rel="noopener">Comité professionnel des galeries d'art</a>, which the galleries write themselves. If something here is wrong or has changed, write to us and the page is corrected within the week.</p>`)}
    </div>
  </article>
  ${pageFoot(DEPTH)}`;
  return shell({ depth: DEPTH, title, desc, url, ogTitle: title, ogDesc: desc, ogImage: LOGO, ogAlt: GALLERY_ALT, ogType: 'article', ld, topRight: 'Kramer · Paris', main, script: '', headExtra });
}

/* ------------------------------------------------------------
   /a-propos/ + /en/a-propos/ — a short factual page that search and AI answers can quote:
   who, where, since when, what has been shown. Every sentence comes from data already on the
   site (shows.mjs, the ARTISTS register, the legal notice). No themes, no positioning claims.
------------------------------------------------------------ */
function aboutPage() {
  const DEPTH = LG === 'en' ? 2 : 1, homeUp = '../';
  const url = `${SITE}${LP()}/a-propos/`;
  const name = T('À propos', 'About');
  const first = showsAsc[0], last = showsAsc[showsAsc.length - 1];
  const firstDate = T('25 juin 2026', '25 June 2026');
  const titleTxt = T("À propos de Kramer — galerie d'art contemporain, Paris 10e", 'About Kramer — contemporary art gallery, Paris 10th');
  const desc = T(`Kramer est une galerie d'art contemporain au 132 Bd de Magenta, Paris 10e, dirigée par Matteo Kramer. Ouverte le ${firstDate} avec « ${first.title} » (${first.code}). Visites sur rendez-vous.`,
    `Kramer is a contemporary art gallery at 132 Bd de Magenta, Paris 10th, run by Matteo Kramer. Opened on ${firstDate} with “${first.title}” (${first.code}). Visits by appointment.`);
  const director = { '@type': 'Person', '@id': `${SITE}/a-propos/#matteo-kramer`, name: 'Matteo Kramer', jobTitle: T('Directeur de la galerie', 'Gallery director'), worksFor: gRef };
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'AboutPage', '@id': url, url, name: titleTxt, description: desc, inLanguage: LG, isPartOf: IS_PART_OF, about: gRef, mainEntity: gRef, breadcrumb: { '@id': `${url}#breadcrumb` } },
    breadcrumbNode(url, [[T('Accueil', UI.home), `${SITE}${LP()}/`], [name, url]]),
    { ...GAL(), employee: { '@id': director['@id'] } }, director,
  ] };
  const field = (lbl, val) => `<div class="a-field"><span class="a-lbl">${lbl}</span><span class="a-val">${val}</span></div>`;
  const showLink = s => `<a href="${homeUp}expositions/${s.slug}/">${esc(s.title)}</a>`;
  const prose = T(`      <p>Kramer est une galerie d'art contemporain située au 132, boulevard de Magenta, dans le 10e arrondissement de Paris. Elle est dirigée par Matteo Kramer.</p>
      <p>La galerie a ouvert le ${firstDate} avec « ${showLink(first)} » (${first.code}), une exposition collective de ${({ 10: 'dix' })[first.artists.length] || first.artists.length} artistes. Elle présente depuis des expositions collectives et personnelles. Chaque exposition est inscrite au registre sous un numéro, de ${first.code} à ${last.code} à ce jour.</p>
      <p>Les visites se font sur rendez-vous : voir <a href="${homeUp}visite/">Visiter la galerie</a>.</p>`,
    `      <p>Kramer is a contemporary art gallery at 132 boulevard de Magenta, in the 10th arrondissement of Paris. It is run by Matteo Kramer.</p>
      <p>The gallery opened on ${firstDate} with “${showLink(first)}” (${first.code}), a group exhibition of ${({ 10: 'ten' })[first.artists.length] || first.artists.length} artists. Since then it has shown group and solo exhibitions. Each exhibition is entered in the register under a number, from ${first.code} to ${last.code} so far.</p>
      <p>Visits are by appointment: see <a href="${homeUp}visite/">Visit the gallery</a>.</p>`);
  const main = `  <p class="crumb"><a href="${homeUp}">${T('Accueil', UI.home)}</a> › ${name}</p>

  <article>
  <h1 class="a-name">Kramer</h1>
  <p class="a-ref">${T("Galerie d'art contemporain · Paris 10e", 'Contemporary art gallery · Paris 10th')}</p>
  <div class="a-fields">
      ${field(T('Adresse', 'Address'), `<a href="${esc(MAP_URL)}" target="_blank" rel="noopener">${esc(NAP_ADDRESS)}</a>`)}
      ${field(T('Direction', 'Director'), 'Matteo Kramer')}
      ${field(T('Ouverture', 'Opened'), firstDate)}
      ${field(T('Horaires', UI.hours), T('Sur rendez-vous', 'By appointment'))}
      ${field('Instagram', '<a href="https://www.instagram.com/galeriekramer/" target="_blank" rel="noopener">@galeriekramer</a>')}
  </div>

    <div class="prose text-body">
${prose}
    </div>

    <h2 class="s-head">${T('Registre des expositions', UI.showRegister)} — ${entriesN(SHOWS.length)}</h2>
    <ul class="ev-list">
${showsDesc.map(s => showItem(s, `${homeUp}expositions/${s.slug}/`, { artists: true, status: true })).join('\n')}
    </ul>
    <p class="reg-more" style="padding:0 10px"><a href="${homeUp}artistes/">${T('Registre des artistes', UI.artistRegister)} — ${entriesN(REG.length)} →</a></p>
  </article>
  ${pageFoot(DEPTH, 'a-propos/')}`;
  return shell({ depth: DEPTH, alt: 'a-propos/', title: titleTxt, desc, url, ogTitle: `${name} — Kramer`, ogDesc: desc, ogImage: LOGO, ogAlt: GALLERY_ALT, ld, topRight: 'Kramer · Paris', main, script: '' });
}

/* ------------------------------------------------------------
   WRITE THE PAGES
------------------------------------------------------------ */
/* changedPaths tracks which generated files this run actually rewrote content for (not just
   touched) — the sitemap uses it below so lastmod reflects a real change, not just a rebuild. */
const changedPaths = new Set();
const put = (rel, txt) => {
  const f = join(WEB, rel);
  mkdirSync(dirname(f), { recursive: true });
  const prev = existsSync(f) ? readFileSync(f, 'utf8') : null;
  if (prev !== txt) changedPaths.add(rel);
  writeFileSync(f, txt);
};

for (let i = 0; i < ARTISTS.length; i++) put(`artistes/${ARTISTS[i].slug}/index.html`, page(ARTISTS[i], i));
const REG = registerRows();
put('artistes/index.html', artistesIndex(REG));
for (const s of SHOWS) put(`expositions/${s.slug}/index.html`, showPage(s));
put('expositions/index.html', expositionsIndex());
put('visite/index.html', visitPage());
put('a-propos/index.html', aboutPage());
put(GUIDE_FR + 'index.html', galleriesGuide());

/* ENGLISH MIRROR — same generators, LG = 'en', written under /en/ */
LG = 'en';
ARTISTS.forEach((a, i) => put(`en/artistes/${a.slug}/index.html`, page(a, i)));
put('en/artistes/index.html', artistesIndex(REG));
for (const s of SHOWS) put(`en/expositions/${s.slug}/index.html`, showPage(s));
put('en/expositions/index.html', expositionsIndex());
put('en/index.html', homeEn());
put('en/visite/index.html', visitPage());
put('en/a-propos/index.html', aboutPage());
put(GUIDE_EN + 'index.html', galleriesGuide());
LG = 'fr';
for (const t of TEXTS) { LG = t.lang; put(textPath(t) + 'index.html', textPage(t)); }
for (const lang of ['fr', 'en']) if (TEXT_BY_LANG(lang).length) { LG = lang; put((lang === 'en' ? 'en/texts/' : 'textes/') + 'index.html', textsIndex(lang)); }
LG = 'fr';

/* the two language trees mirror each other: one list of paths, two prefixes */
const PAIR_PATHS = ['', 'visite/', 'a-propos/', 'expositions/', ...showsDesc.map(x => `expositions/${x.slug}/`), 'artistes/', ...ARTISTS.map(a => `artistes/${a.slug}/`)];
const textLocs = [...['fr', 'en'].flatMap(l => TEXT_BY_LANG(l).length ? [`${SITE}/${l === 'en' ? 'en/texts/' : 'textes/'}`] : []), ...TEXTS.map(textUrl)];
const entries = [...PAIR_PATHS.map(p => ({ loc: `${SITE}/${p}`, pair: p })), ...PAIR_PATHS.map(p => ({ loc: `${SITE}/en/${p}`, pair: p })), ...textLocs.map(loc => ({ loc })), { loc: `${SITE}/${GUIDE_FR}` }, { loc: `${SITE}/${GUIDE_EN}` }];
const urls = entries.map(e => e.loc);
/* image sitemap: the pictures a page shows, so image search can tie an artist's name to their work */
const imagesFor = p => {
  let m;
  if ((m = p.match(/^artistes\/([^/]+)\/$/))) { const a = ARTISTS.find(x => x.slug === m[1]); return a ? [...new Set(a.works.flatMap(w => workImgs(w)).map(im => `${SITE}/images/${im.dir}/${im.f}`))] : []; }
  if ((m = p.match(/^expositions\/([^/]+)\/$/))) { const sh = SHOWS.find(x => x.slug === m[1]); return sh ? [...new Set([...(sh.views || []), ...(sh.events || []).flatMap(e => e.views || [])].map(v => `${SITE}/images/installation/${v.f}`))] : []; }
  return [];
};

/* ------------------------------------------------------------
   THE HOME PAGE — regenerate the fenced regions, nothing else
------------------------------------------------------------ */
const region = (src, name, body, [open, close] = [`<!--BUILD:${name}-->`, `<!--/BUILD:${name}-->`]) => {
  const i = src.indexOf(open), j = src.indexOf(close);
  if (i < 0 || j < i) throw new Error(`index.html: no ${open} … ${close} region — add the markers`);
  return src.slice(0, i + open.length) + '\n' + body + '\n' + src.slice(j);
};
const swap = (src, re, txt, what) => { if (!re.test(src)) throw new Error(`index.html: ${what} not found`); return src.replace(re, () => txt); };

/* meta descriptions: gallery + the show the page is about */
const lead = { 'en cours': 'Exposition en cours', 'à venir': 'Prochaine exposition', 'terminée': 'Dernière exposition' }[statusOf(CURRENT)];
const homeDesc = `Kramer — galerie d'art contemporain, Paris 10e, entrée libre sur rendez-vous. ${lead} : « ${CURRENT.title} » (${CURRENT.code}), ${metaDates(CURRENT)}.`;
const homeOg = `${lead} « ${CURRENT.title} » · ${metaDates(CURRENT)} · galerie d'art contemporain, Paris 10e`;
home = swap(home, /<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(homeDesc)}">`, 'meta description');
home = swap(home, /<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${esc(homeOg)}">`, 'og:description');
home = swap(home, /<meta name="twitter:description" content="[^"]*">/, `<meta name="twitter:description" content="${esc(homeOg)}">`, 'twitter:description');

/* JSON-LD: website + gallery + the current show and its events */
const homeLd = { '@context': 'https://schema.org', '@graph': [WEBSITE, HOME_GALLERY, exhibitionNode(CURRENT), ...eventNodes(CURRENT)] };
home = swap(home, /<script type="application\/ld\+json">[\s\S]*?<\/script>/, `<script type="application/ld+json">\n${JSON.stringify(homeLd, null, 2)}\n</script>`, 'JSON-LD block');

/* carousel: the current show's flagged installation views, plus any individual work
   plates named in workSlides (images/works/, with the same museum-tombstone caption
   the artist page uses, as alt text). No views and no workSlides → no carousel at all. */
const workSlides = (CURRENT.workSlides || []).map(ws => {
  const wa = ARTISTS.find(x => x.slug === ws.artist);
  if (!wa) throw new Error(`shows.mjs: workSlides references unknown artist slug "${ws.artist}"`);
  const w = wa.works.find(w => workImgs(w).some(im => im.f === ws.f));
  if (!w) throw new Error(`shows.mjs: workSlides — "${ws.f}" is not one of ${wa.name}'s work images`);
  const im = workImgs(w).find(im => im.f === ws.f);
  return {
    img: `images/works/${ws.f}`, alt: workCapText(wa, w, im.ph, isDet(ws.f)),
    href: `artistes/${wa.slug}/`, main: wa.name, sub: w.t,
  };
});
const slides = [
  ...(CURRENT.views || []).filter(v => v.car).map(v => ({
    img: `images/installation/${v.f}`, alt: v.alt, href: `expositions/${CURRENT.slug}/`, main: `« ${CURRENT.title} »`, sub: "vue d'installation",
  })),
  ...workSlides,
];
const sliderHtml = slides.length ? `    <div class="slider-wrap" id="section-artworks">
      <div class="slide-cursor" id="slide-cursor" aria-hidden="true"><span>→</span></div>
      <div class="slide-area">
        <a class="slide-plate" id="slide-link" href="#" aria-label="Voir l'exposition">
          <!-- Transparent 1×1 initial src: showSlide() sets the real image on init, so a
               real file here would be a download the visitor never sees. -->
          <img src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" class="plate-img" id="slide-img" alt="">
          <span class="slide-counter" id="slide-counter"></span><!-- set by showSlide() -->
        </a>
      </div>
      <div class="slide-caption">
        <a class="slide-artist" id="slide-artist" href="#"></a>
        <span class="slide-detail" id="slide-detail"></span>
      </div>
    </div>` : '    <!-- no carousel: the current show has no installation view flagged car:1 in build/shows.mjs -->';
home = region(home, 'slider', sliderHtml);
home = region(home, 'slides', `const SLIDES=${JSON.stringify(slides).replace(/</g, '\\u003c')};`, ['/*BUILD:slides*/', '/*/BUILD:slides*/']);

/* Registre des artistes: the current show's artists only — no code in the heading, it means
   nothing to a visitor. Everyone else (every past show) lives at /artistes/, one click away. */
{
  const cur = CURRENT.artists.length ? `      <h2 class="s-head">Registre des artistes — ${plural(CURRENT.artists.length, 'entrée')}</h2>
      <ul class="artist-list">
${showRoster(CURRENT, 'artistes/')}
      </ul>` : '      <h2 class="s-head">Registre des artistes</h2>';
  home = region(home, 'artistes', `    <div class="section" id="section-artistes">
${cur}
      <p class="reg-more"><a href="artistes/">Registre complet — ${plural(REG.length, 'entrée')} →</a></p>
    </div>`);
}

/* Registre des expositions (replaces the old single-show «Exposition» section). showCode:false —
   the home page shows the status word, not the internal code. CURRENT is excluded here: the
   Actualité block above already names it, with its own link to the show's page, so it isn't
   repeated twice on the same page. (The standalone /expositions/ page still lists every show,
   current included — that register is the complete archive, not the home page's quick view.) */
{
  const pastShows = showsDesc.filter(s => s !== CURRENT);
  home = region(home, 'expositions', `    <div class="section" id="section-exposition">
      <h2 class="s-head">Registre des expositions — ${plural(pastShows.length, 'entrée')}</h2>
      <ul class="ev-list">
${pastShows.map(s => showItem(s, `expositions/${s.slug}/`, { showCode: false, status: false, checkbox: true, cur: false })).join('\n')}
      </ul>
      <p class="reg-more"><a href="expositions/">Registre complet — ${plural(showsDesc.length, 'entrée')} →</a></p>
    </div>`);
}

/* Textes — only when at least one French text is published; with none, nothing is printed */
home = region(home, 'textes', !TEXT_BY_LANG('fr').length ? '' : `    <div class="section" id="section-textes">
      <h2 class="s-head">Textes — ${plural(TEXT_BY_LANG('fr').length, 'entrée')}</h2>
      <ul class="ev-list">
${TEXT_BY_LANG('fr').map(t => `        <li class="ev-item"><a class="ev-link" href="textes/${t.slug}/"><div class="cb-box"></div><div class="ev-body"><p class="ac-big">${esc(t.title)}</p></div></a></li>`).join('\n')}
      </ul>
      <p class="reg-more"><a href="textes/">Tous les textes →</a></p>
    </div>`);

/* Registre des événements — home page: upcoming/current only, no internal code. Past events
   aren't lost, they stay on record on their own show's page (the real archive); llms.txt's
   separate pastEvents list further below still needs every event that has already happened. */
const upcomingEvents = showsAsc.flatMap(s => (s.events || [])).filter(ev => ev.day >= TODAY).sort((a, b) => a.day.localeCompare(b.day));
/* With nothing upcoming the section used to print «0 entrée · Aucune entrée pour l'instant»,
   an empty register with a menu row pointing at it. It is left out entirely instead (Matteo,
   2026-10-07) — and so is its row in the step menu, so the two can't fall out of step. Put an
   event with a future day in shows.mjs and both come back on the next build. */
home = region(home, 'events', !upcomingEvents.length ? '' : `    <div class="section" id="section-archive">
      <h2 class="s-head">Registre des événements — ${plural(upcomingEvents.length, 'entrée')}</h2>
      <ul class="ev-list">
${'\n' + upcomingEvents.map(ev => eventItem(ev, { showCode: false, base: '' })).join('\n\n') + '\n'}
      </ul>
    </div>`);
home = region(home, 'navevents', !upcomingEvents.length ? '' : `            <li class="cb-item"><a class="cb-link" onclick="goTo('section-archive');return false" href="#">
              <div class="cb-box" id="cb-archive"></div>
              <span class="cb-txt">Le <strong>registre des événements</strong></span>
            </a></li>`);
/* llms.txt (below) still audits against every PAST event, so it stays accurate once an event has happened */
const pastEvents = showsAsc.flatMap(s => (s.events || [])).filter(ev => ev.day < TODAY).sort((a, b) => b.day.localeCompare(a.day));

if (home !== homeOriginal) changedPaths.add('index.html');
writeFileSync(join(WEB, 'index.html'), home);

/* sitemap: lastmod is per-URL — TODAY only for a page this run actually changed the content
   of; otherwise whatever date is already on record, read back from the sitemap before this
   run overwrites it. A page that hasn't changed since June stops claiming a same-day edit on
   every build, which is the point: a sitemap that always says "everything changed today" gets
   discounted by crawlers. */
const relOf = u => u.slice(SITE.length + 1) + 'index.html';
const oldSitemapPath = join(WEB, 'sitemap.xml');
const oldLastmod = new Map();
if (existsSync(oldSitemapPath)) {
  for (const m of readFileSync(oldSitemapPath, 'utf8').matchAll(/<loc>([^<]+)<\/loc><lastmod>([^<]+)<\/lastmod>/g)) oldLastmod.set(m[1], m[2]);
}
const lastmodOf = u => changedPaths.has(relOf(u)) || !oldLastmod.has(u) ? TODAY : oldLastmod.get(u);
const sitemapEntry = e => {
  const alt = e.pair === undefined ? '' : `\n    <xhtml:link rel="alternate" hreflang="fr" href="${SITE}/${e.pair}"/>\n    <xhtml:link rel="alternate" hreflang="en" href="${SITE}/en/${e.pair}"/>\n    <xhtml:link rel="alternate" hreflang="x-default" href="${SITE}/${e.pair}"/>`;
  const imgs = e.pair === undefined ? '' : imagesFor(e.pair).map(u => `\n    <image:image><image:loc>${u}</image:loc></image:image>`).join('');
  return `  <url><loc>${e.loc}</loc><lastmod>${lastmodOf(e.loc)}</lastmod>${alt}${imgs}\n  </url>`;
};
put('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${entries.map(sitemapEntry).join('\n')}
</urlset>
`);

/* ------------------------------------------------------------
   GUARDS — the ways this site has gone stale before
------------------------------------------------------------ */
/* Actualité is written by hand; make sure it still says what is true. It no longer prints a
   bare registry code (meaningless to a visitor), so staleness is detected off the title text
   ("« Show Title »") instead. */
{
  const news = (home.match(/<div class="section" id="section-news"[\s\S]*?\n    <\/div>\n/) || [''])[0];
  /* the title may be set in guillemets or bare — don't make the guard depend on punctuation */
  const announced = SHOWS.filter(s => news.includes(s.title)).map(s => s.code);
  for (const c of announced) if (SHOW_BY[c] && statusOf(SHOW_BY[c]) === 'terminée') warn(`Actualité still announces ${c}, which ended ${SHOW_BY[c].to} — put the holding line back, or announce the next show`);
  if (statusOf(CURRENT) !== 'terminée' && !announced.includes(CURRENT.code)) warn(`Actualité does not announce ${CURRENT.code} (${statusOf(CURRENT)}) — announce it, or leave the holding line on purpose`);
  /* …and that the status tag above the title still matches the date-derived status: the tag
     is hand-written, so it went on reading «Exposition en cours» for a show that had not
     opened yet */
  const st = statusOf(CURRENT);
  if (announced.includes(CURRENT.code)) {
    if (/Exposition en cours/.test(news) && st !== 'en cours') warn(`Actualité's tag says «Exposition en cours» but ${CURRENT.code} is ${st} — fix the tag`);
    if (/Prochaine exposition/.test(news) && st !== 'à venir') warn(`Actualité's tag says «Prochaine exposition» but ${CURRENT.code} is ${st} — fix the tag`);
  }
  /* the show's own dates belong in the announcement — they are nowhere else on the home page
     (the register below lists only shows that have finished) */
  if (announced.includes(CURRENT.code) && !news.includes(CURRENT.dates)) warn(`Actualité does not give ${CURRENT.code}'s dates («${CURRENT.dates}») — the home page then states them nowhere`);
}
/* the hand-written French home must point at its English twin, and the twin back */
if (!/hreflang="en" href="https:\/\/kramer\.paris\/en\/"/.test(home)) warn('index.html: the hreflang pair (fr / en / x-default) is missing from <head>');
/* llms.txt is hand-written and has gone stale twice: every show must be in it, with its page */
if (existsSync(join(WEB, 'llms.txt'))) {
  const llms = readFileSync(join(WEB, 'llms.txt'), 'utf8');
  for (const s of SHOWS) if (!llms.includes(s.code) || !llms.includes(showUrl(s))) warn(`llms.txt does not list ${s.code} « ${s.title} » with ${showUrl(s)}`);
  /* …and each past event, as a line naming its kind and «(CODE)» */
  for (const t of TEXTS) if (!llms.includes(textUrl(t))) warn(`llms.txt does not list the text « ${t.title} » (${textUrl(t)})`);
  const lines = llms.split('\n');
  for (const ev of pastEvents) if (!lines.some(l => l.includes(ev.kind) && l.includes(`(${ev.code})`))) warn(`llms.txt does not list the past event «${ev.kind} (${ev.code})» — add it under « Registre des événements (passés) »`);
}

console.log(`Generated ${ARTISTS.length} artist pages + ${SHOWS.length} show pages + 2 registers, each in French and English, + sitemap (${urls.length} urls). Current show: ${CURRENT.code} (${statusOf(CURRENT)})${PREVIOUS ? `, previous: ${PREVIOUS.code}` : ''}; ${REG.length} register entries, ${pastEvents.length} past events. Today: ${TODAY}.`);

/* drift check: warn if the ARTISTS array and the fiches disagree (no-op when the vault is absent) */
try { await import('./check-fiches.mjs'); } catch (e) { console.warn('check-fiches skipped:', e.message); }
try { await import('./check-links.mjs'); } catch (e) { console.warn('check-links skipped:', e.message); }
