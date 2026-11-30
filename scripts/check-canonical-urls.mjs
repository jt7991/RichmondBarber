import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const root = resolve('dist');
const origin = 'https://richmondbarbershop.com';
function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? walk(path) : [path];
  });
}
function checkUrl(value, source, base = origin) {
  const url = new URL(value, base);
  if (!['richmondbarbershop.com', 'www.richmondbarbershop.com'].includes(url.hostname)) return;
  assert.equal(url.origin, origin, `${source}: noncanonical origin ${value}`);
  const directory = join(root, decodeURIComponent(url.pathname));
  if (existsSync(join(directory, 'index.html'))) {
    assert.ok(url.pathname.endsWith('/'), `${source}: missing trailing slash ${value}`);
  }
}
function checkSchema(value, source) {
  if (typeof value === 'string' && /^https?:\/\//.test(value)) checkUrl(value, source);
  else if (Array.isArray(value)) value.forEach(item => checkSchema(item, source));
  else if (value && typeof value === 'object') Object.values(value).forEach(item => checkSchema(item, source));
}
const files = walk(root);
let pages = 0;
for (const file of files.filter(file => file.endsWith('index.html'))) {
  const html = readFileSync(file, 'utf8');
  const path = '/' + relative(root, file).replaceAll('\\', '/').replace(/index\.html$/, '');
  const expected = origin + path;
  const canonicals = [...html.matchAll(/<link\b[^>]*rel="canonical"[^>]*href="([^"]+)"/g)];
  assert.equal(canonicals.length, 1, `${path}: one canonical`);
  assert.equal(canonicals[0][1], expected, `${path}: self-referencing canonical`);
  assert.ok(html.includes(`property="og:url" content="${expected}"`), `${path}: matching social URL`);
  for (const [, href] of html.matchAll(/\bhref="([^"]+)"/g)) checkUrl(href, path, expected);
  for (const [, json] of html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) {
    checkSchema(JSON.parse(json), path);
  }
  pages++;
}
for (const file of files.filter(file => /sitemap.*\.xml$/.test(file))) {
  for (const [, url] of readFileSync(file, 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)) checkUrl(url, file);
}
for (const file of ['llms.txt', 'pricing.md']) {
  for (const [, url] of readFileSync(join(root, file), 'utf8').matchAll(/\]\((https?:\/\/[^)]+)\)/g)) checkUrl(url, file);
}
const home = readFileSync(join(root, 'index.html'), 'utf8');
assert.match(home, /<title>Barber in Richmond, VA \| Carytown \| Richmond Barbershop<\/title>/);
assert.match(home, /Carytown barber shop/);
assert.match(home, /Book a barbershop visit in Richmond, VA/);
const homeSchemas = [...home.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((match) => JSON.parse(match[1]));
const salon = homeSchemas.find((schema) => schema['@type'] === 'HairSalon');
assert.equal(salon.priceRange, '$40–$75');
assert.equal(salon.openingHours, undefined);
assert.equal(salon.geo, undefined);
const offers = salon.hasOfferCatalog.itemListElement;
assert.equal(offers.length, 5, 'homepage offer catalog includes the combo');
const comboOffer = offers.find((offer) => offer.itemOffered?.name === 'Haircut and Beard Trim');
assert.ok(comboOffer, 'homepage offer catalog includes Haircut and Beard Trim');
assert.equal(comboOffer['@type'], 'Offer');
assert.equal(comboOffer.price, 75);
assert.equal(comboOffer.priceCurrency, 'USD');
assert.equal(comboOffer.url, `${origin}/about/`);
assert.equal(comboOffer.itemOffered['@type'], 'Service');
assert.equal(comboOffer.itemOffered.description, 'Available with Joe or Sam; includes a hot towel and straight-razor line-up.');
assert.equal(comboOffer.itemOffered.url, `${origin}/about/`);
const llms = readFileSync(join(root, 'llms.txt'), 'utf8');
const servicesList = llms.split('## Services')[1].split('## Visit FAQ')[0];
assert.match(servicesList, /- \[Haircut and Beard Trim\]\(https:\/\/richmondbarbershop\.com\/about\/\): Haircut plus beard trim, \$75, available with Joe or Sam; includes a hot towel and straight-razor line-up\./);
const pricing = readFileSync(join(root, 'pricing.md'), 'utf8');
assert.match(pricing, /Menu last verified against Square: 2026-09-14\./);
assert.match(pricing, /## Haircut and Beard Trim\n\n- Price: \$75 USD\n- Duration: 40 minutes\n- Available with Joe or Sam; includes a hot towel and straight-razor line-up\.\n- \[Meet your barbers\]\(https:\/\/richmondbarbershop\.com\/about\/\)/);
console.log(`Verified ${pages} pages: canonical URLs, social URLs, internal links, structured data, sitemaps, and text menus.`);
