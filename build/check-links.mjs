/* ============================================================
   Self-check, run at the end of every build: every internal link and image in the generated
   pages must resolve to a file, and every page needs a title, one <h1>, a canonical, valid
   JSON-LD and (for the two language trees) a matching hreflang pair. Warn-only, like check-fiches.
============================================================ */
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';

const WEB = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://kramer.paris';
const SKIP = new Set(['images', 'build', 'node_modules', '.git', 'depot', 'rsvp']);
const pages = [];
const walk = d => { for (const e of readdirSync(d)) { const p = join(d, e); if (statSync(p).isDirectory()) { if (!SKIP.has(e)) walk(p); } else if (e === 'index.html' || e === '404.html') pages.push(p); } };
walk(WEB);

const problems = [];
const bad = (page, msg) => problems.push(`${page.slice(WEB.length + 1)}: ${msg}`);
const resolves = (from, ref) => {
  const clean = ref.split('#')[0].split('?')[0];
  if (!clean) return true;
  const target = clean.startsWith('/') ? join(WEB, clean) : resolve(dirname(from), clean);
  return existsSync(target) && (statSync(target).isFile() || existsSync(join(target, 'index.html')));
};
for (const page of pages) {
  const html = readFileSync(page, 'utf8');
  const isHome = page === join(WEB, 'index.html');
  for (const m of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const ref = m[1].replace(/&amp;/g, '&');
    if (/^(https?:|mailto:|tel:|data:|#|javascript:)/.test(ref)) {
      if (ref.startsWith(SITE + '/')) { const rel = ref.slice(SITE.length + 1).split('#')[0]; if (rel && !resolves(join(WEB, 'x'), rel) && !rel.startsWith('depot') && !rel.startsWith('rsvp')) bad(page, `absolute link to a missing file: ${ref}`); }
      continue;
    }
    if (isHome && /^\s*$/.test(ref)) continue;
    if (!resolves(page, ref)) bad(page, `broken ${ref}`);
  }
  if (!/<title>[^<]{5,}<\/title>/.test(html)) bad(page, 'no <title>');
  if ((html.match(/<h1[ >]/g) || []).length !== 1) bad(page, `${(html.match(/<h1[ >]/g) || []).length} <h1> (want exactly one)`);
  if (!/<link rel="canonical"/.test(html) && !page.endsWith('404.html')) bad(page, 'no canonical');
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) { try { JSON.parse(m[1]); } catch { bad(page, 'invalid JSON-LD'); } }
  const alts = [...html.matchAll(/<link rel="alternate" hreflang="(\w+|x-default)" href="([^"]+)"/g)].map(m => m[1]);
  if (alts.length && !(alts.includes('fr') && alts.includes('en') && alts.includes('x-default'))) bad(page, `hreflang set incomplete: ${alts.join(',')}`);
  for (const m of html.matchAll(/<img [^>]*>/g)) if (!/ alt="[^"]+"/.test(m[0]) && !/id="(slide-img|ahp-img)"/.test(m[0])) bad(page, `image without alt text: ${m[0].slice(0, 80)}`);
}
console.log(problems.length ? `check-links: ${problems.length} problem(s) in ${pages.length} pages\n` + problems.slice(0, 40).map(p => '  ⚠ ' + p).join('\n') : `check-links: ${pages.length} pages, no problems`);
