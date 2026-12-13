import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => readFileSync(join(root, f), 'utf8');
const html = read('index.html');
const script = read('script.js');
const attr = (re) => (html.match(re) || [])[1];

test('script.js parses', () => {
  execFileSync(process.execPath, ['--check', '--input-type=module'], { input: script });
});

test('one h1 and headings in order', () => {
  assert.equal((html.match(/<h1[\s>]/g) || []).length, 1);
  const levels = [...html.matchAll(/<h([1-3])[\s>]/g)].map((m) => Number(m[1]));
  levels.forEach((l, i) => i && assert.ok(l - levels[i - 1] <= 1, `heading jumps to h${l}`));
});

test('title and description lengths', () => {
  const title = attr(/<title>([^<]+)<\/title>/);
  const desc = attr(/<meta name="description" content="([^"]+)"/);
  assert.ok(title.length >= 30 && title.length <= 60, `title is ${title.length} characters`);
  assert.ok(desc.length >= 120 && desc.length <= 160, `description is ${desc.length} characters`);
  assert.match(desc, /concept/i);
});

test('canonical and og:url match, og:image is absolute', () => {
  const canonical = attr(/<link rel="canonical" href="([^"]+)"/);
  assert.equal(canonical, attr(/<meta property="og:url" content="([^"]+)"/));
  assert.match(attr(/<meta property="og:image" content="([^"]+)"/), /^https:\/\//);
  assert.ok(read('sitemap.xml').includes(canonical));
});

test('ids are unique and every in-page link has a target', () => {
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(ids.filter((id, i) => ids.indexOf(id) !== i), []);
  const set = new Set(ids);
  const hrefs = [...html.matchAll(/href="#([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(hrefs.filter((h) => !set.has(h)), []);
  const looked = [...script.matchAll(/(?:\$\('#|getElementById\(')([A-Za-z0-9_-]+)/g)].map((m) => m[1]);
  assert.deepEqual([...new Set(looked)].filter((id) => !set.has(id)), []);
});

test('every image has alt, width and height', () => {
  for (const tag of html.match(/<img\b[^>]*>/g)) {
    assert.match(tag, /\salt="/, tag);
    assert.match(tag, /\swidth="\d+"/, tag);
    assert.match(tag, /\sheight="\d+"/, tag);
  }
});

test('every local asset exists', () => {
  const refs = [...html.matchAll(/(?:src|href)="((?:\.\/)?assets\/[^"?#]+)/g)].map((m) => m[1]);
  const srcsets = [...html.matchAll(/srcset="([^"]+)"/g)].flatMap((m) => m[1].split(',').map((s) => s.trim().split(/\s+/)[0]));
  const importmap = JSON.parse(attr(/<script type="importmap">([^<]+)<\/script>/)).imports;
  const forms = ['elephant', 'pugmarks', 'leopard'].map((m) => `assets/forms/${m}.bin`);
  for (const f of [...refs, ...srcsets, ...Object.values(importmap), ...forms, 'style.css', 'script.js', 'assets/og.jpg']) {
    assert.ok(existsSync(join(root, f)), `missing ${f}`);
  }
  for (const m of read('style.css').matchAll(/url\("([^"]+)"\)/g)) assert.ok(existsSync(join(root, m[1])), `missing ${m[1]}`);
});

test('no leftovers or invented contacts (contacts live only in CONFIG)', () => {
  const text = html + '\n' + script.replace(/const CONFIG = \{[\s\S]*?\};/, '');
  for (const w of [/\bTODO\b/, /lorem/i, /\[X\]/, /\+94\s?\d/, /\b0\d{2}[\s-]?\d{3}[\s-]?\d{4}\b/, /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+\.[a-z]{2,}/]) {
    assert.ok(!w.test(text), `found ${w}`);
  }
  for (const w of [/testimonial/i, /\btrusted by\b/i, /★/, /\bwelcome to\b/i]) assert.ok(!w.test(html), `found ${w}`);
});

test('CONFIG holds only Compass Digital contact details', () => {
  const block = script.match(/const CONFIG = \{([\s\S]*?)\};/)[1];
  assert.match(block, /whatsapp: '94763651998'/);
  assert.match(block, /email: 'info@compassdigital\.space'/);
  assert.match(block, /phone: '\+94 76 365 1998'/);
  assert.match(block, /address: 'Colombo, Sri Lanka'/);
  assert.equal((block.match(/@/g) || []).length, 1, 'one email only');
});

test('JSON-LD parses and says it is a concept', () => {
  const ld = JSON.parse(attr(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/));
  const org = ld['@graph'].find((n) => n['@type'] === 'Organization');
  assert.match(org.description, /concept/i);
  for (const k of ['address', 'telephone', 'aggregateRating', 'review']) assert.ok(!(k in org), `${k} in schema`);
});

test('sample data is labelled', () => {
  assert.ok((html.match(/data-sample/g) || []).length >= 2);
  assert.match(html, /illustrative sample data/);
});

test('dot forms are well formed', () => {
  for (const name of ['elephant', 'pugmarks', 'leopard']) {
    const buf = readFileSync(join(root, `assets/forms/${name}.bin`));
    const count = buf.readUInt32LE(0);
    assert.ok(count >= 12000, `${name}: at least 12000 dots (desktop uses 11900)`);
    assert.equal(buf.length, 4 + count * 7, `${name}: size matches count`);
  }
});
