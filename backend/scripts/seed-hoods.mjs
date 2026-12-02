#!/usr/bin/env node
/**
 * Mahallem — 81 il / 1.010 ilçe / 32.000 mahalleyi Supabase'e seed eder.
 *
 * Kullanım:
 *   SUPABASE_ACCESS_TOKEN=... SUPABASE_PROJECT_REF=... node backend/scripts/seed-hoods.mjs
 *
 * Token commit edilmez. Script yalnızca Management API üzerinden SQL çalıştırır.
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..', '..');
const datasetPath = path.join(repoRoot, 'mahalleler.js');

function env(name) {
  if (process.env[name]) return process.env[name];
  const secretsPath = path.join(repoRoot, '.secrets', 'supabase.env');
  if (fs.existsSync(secretsPath)) {
    const line = fs.readFileSync(secretsPath, 'utf8')
      .split(/\r?\n/)
      .find((l) => l.startsWith(`${name}=`));
    if (line) return line.slice(name.length + 1).trim();
  }
  return '';
}

const token = env('SUPABASE_ACCESS_TOKEN');
const projectRef = env('SUPABASE_PROJECT_REF') || 'mxywhidfpwyuqwvpdaxf';
if (!token) {
  console.error('SUPABASE_ACCESS_TOKEN bulunamadı. Token commit edilmez; .secrets/supabase.env kullan.');
  process.exit(1);
}

// Mahalle verisini güvenli bir sandbox'ta oku.
const code = fs.readFileSync(datasetPath, 'utf8');
const sandbox = { window: {} };
vm.createContext(sandbox);
vm.runInContext(code, sandbox);
const data = sandbox.window.KAPI_MAHALLE;
if (!data || typeof data !== 'object') {
  console.error('mahalleler.js içinde KAPI_MAHALLE bulunamadı.');
  process.exit(1);
}

const TR = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', Ç: 'c', Ğ: 'g', İ: 'i', Ö: 'o', Ş: 's', Ü: 'u' };
function slugify(value) {
  return String(value)
    .toLowerCase()
    .replace(/[çğıöşüÇĞİÖŞÜ]/g, (c) => TR[c] || c)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}
function sql(value) {
  return "'" + String(value).replace(/'/g, "''") + "'";
}

const usedSlugs = new Set();
const rows = [];
for (const il of Object.keys(data)) {
  for (const ilce of Object.keys(data[il])) {
    for (const name of data[il][ilce]) {
      const base = slugify(`${il}-${ilce}-${name}`);
      let slug = base || 'mahalle';
      let i = 2;
      while (usedSlugs.has(slug)) slug = `${base}-${i++}`;
      usedSlugs.add(slug);
      rows.push({ il, ilce, name, slug });
    }
  }
}

console.log(`Veri: ${rows.length} mahalle · ${Object.keys(data).length} il`);

async function runQuery(query) {
  const res = await fetch(`https://api.supabase.com/v1/projects/${projectRef}/database/query`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ query }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`SQL HTTP ${res.status}: ${text.slice(0, 500)}`);
  }
  return res.json();
}

const batchSize = 2000;
let inserted = 0;
for (let offset = 0; offset < rows.length; offset += batchSize) {
  const batch = rows.slice(offset, offset + batchSize);
  const values = batch.map((r) => `(${sql(r.il)}, ${sql(r.ilce)}, ${sql(r.name)}, ${sql(r.slug)})`).join(',\n');
  const query = `insert into public.hoods (il, ilce, name, slug) values\n${values}\non conflict (il, ilce, name) do nothing;`;
  await runQuery(query);
  inserted += batch.length;
  console.log(`Seeded ${inserted}/${rows.length}`);
}

const count = await runQuery('select count(*)::int as n from public.hoods;');
console.log('Veritabanındaki mahalle sayısı:', count[0]?.n ?? count);
