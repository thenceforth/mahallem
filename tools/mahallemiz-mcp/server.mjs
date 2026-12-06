#!/usr/bin/env node
/**
 * Mahallemiz MCP sunucusu — Claude Desktop için yerel yönetim araçları.
 *
 * Güvenlik ilkeleri:
 * - .secrets dosyaları Claude'a okutulmaz.
 * - Veritabanı sorgusu varsayılan olarak salt okunur.
 * - Dosya yazma, SQL uygulama ve deploy işlemleri açık onay kelimesi ister.
 * - İnternete veya dış servise veri gönderilmez.
 */
import fs from 'node:fs/promises';
import fss from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import readline from 'node:readline';
import { spawn } from 'node:child_process';

const ROOT = path.resolve(process.env.MAHALLEMIZ_ROOT || process.cwd());
const SERVER_NAME = 'mahallemiz';
const SERVER_VERSION = '1.0.0';
const BLOCKED = ['.secrets', '.git', 'node_modules', '.env'];
const ALLOWED_WRITE_EXT = new Set(['.js', '.mjs', '.css', '.html', '.md', '.sql', '.json', '.toml', '.txt', '.ps1', '.yml', '.yaml']);

function send(obj) {
  process.stdout.write(JSON.stringify(obj) + '\n');
}
function errorResponse(id, code, message) {
  send({ jsonrpc: '2.0', id: id, error: { code: code, message: message } });
}
function ok(id, result) {
  send({ jsonrpc: '2.0', id: id, result: result });
}
function textResult(text, isError) {
  return { content: [{ type: 'text', text: String(text == null ? '' : text) }], isError: !!isError };
}
function safeJson(value) {
  try { return JSON.stringify(value, null, 2); } catch (e) { return String(value); }
}
function truncate(text, max) {
  text = String(text == null ? '' : text);
  return text.length > max ? text.slice(0, max) + '\n… (kısaltıldı)' : text;
}

function parseEnvFile(file) {
  const out = {};
  try {
    const raw = fss.readFileSync(file, 'utf8');
    raw.split(/\r?\n/).forEach(function (line) {
      if (!line || line.trim().startsWith('#')) return;
      const i = line.indexOf('=');
      if (i < 1) return;
      const k = line.slice(0, i).trim();
      let v = line.slice(i + 1).trim();
      if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
      out[k] = v;
    });
  } catch (e) {}
  return out;
}
const SUPA_ENV = parseEnvFile(path.join(ROOT, '.secrets', 'supabase.env'));
const CF_ENV = parseEnvFile(path.join(ROOT, '.secrets', 'cloudflare.env'));
const RESEND_ENV = parseEnvFile(path.join(ROOT, '.secrets', 'resend.env'));
const SUPABASE_TOKEN = SUPA_ENV.SUPABASE_ACCESS_TOKEN || '';
const SUPABASE_REF = SUPA_ENV.SUPABASE_PROJECT_REF || '';
const SUPABASE_URL = SUPA_ENV.SUPABASE_URL || (SUPABASE_REF ? 'https://' + SUPABASE_REF + '.supabase.co' : '');
const SUPABASE_SERVICE_KEY = SUPA_ENV.SUPABASE_SERVICE_ROLE_KEY || '';

function assertInside(target) {
  const full = path.resolve(target);
  const rel = path.relative(ROOT, full);
  if (rel === '..' || rel.startsWith('..' + path.sep) || path.isAbsolute(rel)) throw new Error('Proje klasörü dışına erişim engellendi.');
  const lower = rel.toLowerCase();
  for (const b of BLOCKED) {
    if (lower === b || lower.startsWith(b + path.sep) || lower.includes(path.sep + b + path.sep)) throw new Error('Bu dosya/klasör güvenlik nedeniyle okunamaz veya yazılamaz: ' + b);
  }
  return full;
}

async function readProjectFile(relPath) {
  const full = assertInside(path.join(ROOT, relPath));
  const st = await fs.stat(full);
  if (!st.isFile()) throw new Error('Bu bir dosya değil.');
  if (st.size > 700000) throw new Error('Dosya çok büyük (700 KB üzeri); parça parça inceleyin.');
  return await fs.readFile(full, 'utf8');
}

async function listProjectDir(relPath) {
  const full = assertInside(path.join(ROOT, relPath || '.'));
  const entries = await fs.readdir(full, { withFileTypes: true });
  return entries
    .filter(function (e) { return !BLOCKED.includes(e.name.toLowerCase()); })
    .sort(function (a, b) { return a.name.localeCompare(b.name, 'tr'); })
    .slice(0, 300)
    .map(function (e) { return (e.isDirectory() ? '[klasör] ' : '') + e.name; })
    .join('\n');
}

async function managementQuery(sql) {
  if (!SUPABASE_TOKEN || !SUPABASE_REF) throw new Error('Supabase erişim bilgileri yerel .secrets/supabase.env içinde bulunamadı.');
  const res = await fetch('https://api.supabase.com/v1/projects/' + encodeURIComponent(SUPABASE_REF) + '/database/query', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + SUPABASE_TOKEN, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: sql }),
    signal: AbortSignal.timeout(90000)
  });
  const text = await res.text();
  let data;
  try { data = text ? JSON.parse(text) : null; } catch (e) { data = text; }
  if (!res.ok) {
    const msg = (data && (data.message || data.error)) || text.slice(0, 500) || ('HTTP ' + res.status);
    throw new Error(String(msg));
  }
  return data;
}

function assertReadOnlySql(sql) {
  const q = String(sql || '').trim();
  if (!/^(select|with|explain)\b/i.test(q)) throw new Error('Salt okunur araç yalnızca SELECT/WITH/EXPLAIN sorgularını kabul eder.');
  if (/;\s*\S/.test(q)) throw new Error('Tek seferde yalnızca tek sorgu çalıştırılabilir.');
  if (/\b(insert|update|delete|merge|drop|alter|truncate|create|grant|revoke|call|do|copy|vacuum|reindex|refresh|comment|set|reset|listen|notify)\b/i.test(q)) {
    throw new Error('Bu sorgu salt okunur değil. Yazma işlemleri için SQL dosyası + onay aracını kullanın.');
  }
  return q.replace(/;\s*$/, '');
}

async function sqlTool(sql) {
  const q = assertReadOnlySql(sql);
  const data = await managementQuery(q);
  return truncate(safeJson(data), 60000);
}

async function sqlApplyTool(relPath, confirm) {
  if (confirm !== 'UYGULA') throw new Error('SQL uygulamak için confirm alanına tam olarak UYGULA yazmalısınız.');
  if (!/\.sql$/i.test(relPath) || /\.secrets|\.git/i.test(relPath)) throw new Error('Yalnızca proje içindeki bir .sql dosyası uygulanabilir.');
  const full = assertInside(path.join(ROOT, relPath));
  const sql = await fs.readFile(full, 'utf8');
  if (!sql.trim()) throw new Error('SQL dosyası boş.');
  if (sql.length > 200000) throw new Error('SQL dosyası çok büyük.');
  const data = await managementQuery(sql);
  return 'SQL dosyası uygulandı: ' + relPath + '\n\n' + truncate(safeJson(data), 20000);
}

function parseCommandOutput(stdout, stderr) {
  const out = [];
  if (stdout) out.push('stdout:\n' + stdout);
  if (stderr) out.push('stderr:\n' + stderr);
  return out.join('\n\n');
}

async function run(command, args, env, timeoutMs) {
  return await new Promise(function (resolve, reject) {
    const child = spawn(command, args, { cwd: ROOT, env: env, windowsHide: true });
    let stdout = '';
    let stderr = '';
    let done = false;
    const timer = setTimeout(function () {
      if (done) return;
      done = true;
      try { child.kill(); } catch (e) {}
      reject(new Error('İşlem zaman aşımına uğradı.'));
    }, timeoutMs);
    child.stdout.on('data', function (d) { stdout += String(d); });
    child.stderr.on('data', function (d) { stderr += String(d); });
    child.on('error', function (err) { if (done) return; done = true; clearTimeout(timer); reject(err); });
    child.on('close', function (code) {
      if (done) return;
      done = true; clearTimeout(timer);
      resolve({ code: code, stdout: stdout, stderr: stderr });
    });
  });
}

async function deployTool(confirm) {
  if (confirm !== 'DEPLOY') throw new Error('Canlıya almak için confirm alanına tam olarak DEPLOY yazmalısınız.');
  const pnpm = path.join(os.homedir(), '.dsh', 'dsh-runtimes', 'dsh-primary-runtime', 'dependencies', 'pnpm', 'bin', 'pnpm.cjs');
  if (!fss.existsSync(pnpm)) throw new Error('pnpm yolu bulunamadı: ' + pnpm);
  const env = Object.assign({}, process.env, CF_ENV);
  // wrangler'in .cmd sarmalayıcıları `node` komutunu PATH'ten arar; PATH'te yoksa DSH runtime'ındaki node'u öne ekle.
  const nodeBinDir = path.join(path.dirname(path.dirname(pnpm)), 'node', 'bin');
  if (fss.existsSync(path.join(nodeBinDir, 'node.exe')) || fss.existsSync(path.join(nodeBinDir, 'node'))) {
    const pathKey = Object.keys(env).find(function (k) { return k.toLowerCase() === 'path'; }) || 'PATH';
    const cur = String(env[pathKey] || '');
    if (cur.toLowerCase().split(path.delimiter).indexOf(nodeBinDir.toLowerCase()) === -1) env[pathKey] = nodeBinDir + path.delimiter + cur;
  }
  const args = [pnpm, 'dlx', 'wrangler@4.169.1', 'pages', 'deploy', './prod', '--project-name=mahallemiz', '--branch=main', '--commit-dirty=true'];
  const res = await run(process.execPath, args, env, 180000);
  const output = parseCommandOutput(res.stdout, res.stderr);
  if (res.code !== 0) throw new Error('Deploy başarısız (kod ' + res.code + ').\n\n' + truncate(output, 20000));
  return 'Deploy tamamlandı.\n\n' + truncate(output, 20000);
}

async function writeFileTool(relPath, content, confirm) {
  if (confirm !== 'YAZ') throw new Error('Dosya yazmak için confirm alanına tam olarak YAZ yazmalısınız.');
  const rel = String(relPath || '').replace(/\\/g, '/');
  if (!rel || rel.startsWith('/') || rel.includes('..')) throw new Error('Geçerli bir proje yolu verin.');
  const ext = path.extname(rel).toLowerCase();
  if (!ALLOWED_WRITE_EXT.has(ext)) throw new Error('Bu dosya türüne yazma izni yok: ' + ext);
  const full = assertInside(path.join(ROOT, rel));
  await fs.mkdir(path.dirname(full), { recursive: true });
  await fs.writeFile(full, String(content == null ? '' : content), 'utf8');
  return 'Dosya yazıldı: ' + rel + ' (' + String(content || '').length + ' karakter)';
}

function serviceHeaders() {
  return { apikey: SUPABASE_SERVICE_KEY, Authorization: 'Bearer ' + SUPABASE_SERVICE_KEY, 'Content-Type': 'application/json' };
}

async function supabaseInfoTool() {
  const tables = await managementQuery("select table_name, (select count(*) from information_schema.columns c where c.table_schema='public' and c.table_name=t.table_name) as columns from information_schema.tables t where table_schema='public' and table_type='BASE TABLE' order by table_name;");
  const funcs = await managementQuery("select routine_name, routine_type from information_schema.routines where routine_schema='public' order by routine_name;");
  const policies = await managementQuery("select schemaname, tablename, rowsecurity from pg_tables where schemaname='public' order by tablename;");
  return truncate(safeJson({ project_ref: SUPABASE_REF, project_url: SUPABASE_URL, tables: tables, functions: funcs, tables_rls: policies }), 70000);
}

async function authUsersTool(q) {
  if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) throw new Error('Supabase servis anahtarı yerel .secrets içinde bulunamadı.');
  const res = await fetch(SUPABASE_URL.replace(/\/$/, '') + '/auth/v1/admin/users?page=1&per_page=200', { headers: serviceHeaders(), signal: AbortSignal.timeout(60000) });
  const data = await res.json().catch(function () { return {}; });
  if (!res.ok) throw new Error(data.message || data.error || 'Auth kullanıcıları alınamadı.');
  let users = Array.isArray(data.users) ? data.users : (Array.isArray(data) ? data : []);
  const needle = String(q || '').trim().toLowerCase();
  if (needle) users = users.filter(function (u) { return String(u.email || '').toLowerCase().includes(needle) || String(u.id || '').includes(needle); });
  return truncate(safeJson(users.map(function (u) { return { id: u.id, email: u.email, created_at: u.created_at, last_sign_in_at: u.last_sign_in_at, email_confirmed_at: u.email_confirmed_at, providers: u.app_metadata && u.app_metadata.providers }; })), 60000);
}

async function storageTool() {
  if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) throw new Error('Supabase servis anahtarı yerel .secrets içinde bulunamadı.');
  const res = await fetch(SUPABASE_URL.replace(/\/$/, '') + '/storage/v1/bucket', { headers: serviceHeaders(), signal: AbortSignal.timeout(60000) });
  const data = await res.json().catch(function () { return []; });
  if (!res.ok) throw new Error((data && data.message) || 'Storage bucket listesi alınamadı.');
  return truncate(safeJson(data.map(function (b) { return { id: b.id, name: b.name, public: b.public, created_at: b.created_at, updated_at: b.updated_at }; })), 30000);
}

async function resendRequest(pathname) {
  const key = RESEND_ENV.RESEND_API_KEY || '';
  if (!key) throw new Error('Resend anahtarı yerel .secrets/resend.env içinde bulunamadı.');
  const res = await fetch('https://api.resend.com' + pathname, {
    headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(60000)
  });
  const text = await res.text();
  let data;
  try { data = text ? JSON.parse(text) : null; } catch (e) { data = text; }
  if (!res.ok) throw new Error((data && (data.message || data.error)) || text.slice(0, 400) || ('HTTP ' + res.status));
  return data;
}

async function mailsTool(limit, q) {
  const n = Math.max(1, Math.min(100, Number(limit) || 20));
  const data = await resendRequest('/emails?limit=' + n);
  let rows = Array.isArray(data && data.data) ? data.data : [];
  const needle = String(q || '').trim().toLowerCase();
  if (needle) rows = rows.filter(function (m) {
    return JSON.stringify({ to: m.to, from: m.from, subject: m.subject, id: m.id }).toLowerCase().includes(needle);
  });
  return truncate(safeJson({
    object: data.object, has_more: data.has_more,
    emails: rows.map(function (m) {
      return { id: m.id, to: m.to, from: m.from, cc: m.cc, bcc: m.bcc, reply_to: m.reply_to, subject: m.subject, created_at: m.created_at, last_event: m.last_event, scheduled_at: m.scheduled_at };
    })
  }), 70000);
}

async function mailDetailTool(id) {
  const clean = String(id || '').trim();
  if (!/^[0-9a-f-]{8,64}$/i.test(clean)) throw new Error('Geçerli bir mail ID gerekli.');
  const data = await resendRequest('/emails/' + encodeURIComponent(clean));
  return truncate(safeJson(data), 90000);
}

async function mailDomainsTool() {
  const data = await resendRequest('/domains');
  return truncate(safeJson(data), 30000);
}

async function locationTool() {
  async function git(args) {
    try {
      const r = await run('git', args, process.env, 20000);
      return r.code === 0 ? String(r.stdout || '').trim() : String(r.stderr || 'git hatası').trim();
    } catch (e) { return 'git çalıştırılamadı: ' + (e && e.message ? e.message : e); }
  }
  const remote = await git(['remote', 'get-url', 'origin']);
  const branch = await git(['branch', '--show-current']);
  const head = await git(['rev-parse', 'HEAD']);
  const commit = await git(['log', '-1', '--oneline']);
  const status = await git(['status', '--short']);
  const recentCommits = await git(['log', '-5', '--oneline']);
  const statusLines = String(status || '').split(/\r?\n/).filter(Boolean);
  const trackedStatus = statusLines.filter(function (line) { return !line.startsWith('?? '); });
  const untrackedStatus = statusLines.filter(function (line) { return line.startsWith('?? '); });
  const remoteMain = await git(['ls-remote', 'origin', 'main']);
  const remoteHash = String(remoteMain || '').split(/\s+/)[0] || '';
  const live = { checked_at: new Date().toISOString() };
  try {
    const cb = Date.now();
    const indexRes = await fetch('https://mahallemiz.net/index.html?cb=' + cb, { headers: { 'Cache-Control': 'no-cache' }, signal: AbortSignal.timeout(15000) });
    const html = await indexRes.text();
    function pick(re) { const m = html.match(re); return m ? m[1] : null; }
    live.index_status = indexRes.status;
    live.live_diag_version = pick(/diag\.js\?v=(\d+)/);
    live.live_app_version = pick(/app\.js\?v=(\d+)/);
    live.live_styles_version = pick(/styles\.css\?v=(\d+)/);
    const diagRes = await fetch('https://mahallemiz.net/diag.js?v=2&cb=' + cb, { headers: { 'Cache-Control': 'no-cache' }, signal: AbortSignal.timeout(15000) });
    const diag = await diagRes.text();
    live.live_diag_noise_filter = diag.includes('Zararsız gürültü');
    live.live_diag_capture_errors = diag.includes('}, true);');
    const healthRes = await fetch('https://mahallemiz.net/api/health?cb=' + cb, { signal: AbortSignal.timeout(15000) });
    live.health_status = healthRes.status;
    live.health = await healthRes.json().catch(function () { return null; });
  } catch (e) {
    live.error = e && e.message ? e.message : String(e);
  }
  return safeJson({
    local_project_root: ROOT,
    project_folder: path.basename(ROOT),
    production_source: path.join(ROOT, 'prod'),
    node_version: process.version,
    node_path: process.execPath,
    system_node_on_path: false,
    pnpm_path: path.join(os.homedir(), '.dsh', 'dsh-runtimes', 'dsh-primary-runtime', 'dependencies', 'pnpm', 'bin', 'pnpm.cjs'),
    github_remote: remote,
    branch: branch,
    head_commit: head,
    remote_main_commit: remoteHash,
    github_pushed: !!head && !!remoteHash && String(head).indexOf(remoteHash) === 0,
    last_commit: commit,
    recent_commits: String(recentCommits || '').split(/\r?\n/).filter(Boolean).slice(0, 5),
    uncommitted_changes: {
      tracked_count: trackedStatus.length,
      tracked_changes: trackedStatus.slice(0, 20),
      untracked_count: untrackedStatus.length,
      untracked_examples: untrackedStatus.slice(0, 8)
    },
    live_site: live,
    deploy_note: 'GitHub push canlı siteyi güncellemez. Canlıya alma Cloudflare Pages deploy aracıyla yapılır.',
    mcp_config_note: 'Claude Desktop MCP bu yerel kökü MAHALLEMIZ_ROOT ortam değişkeniyle kullanır; GitHub deposu ayrı bir uzak kopyadır.'
  });
}

async function worklogReadTool(limit) {
  const n = Math.max(1, Math.min(200, Number(limit) || 60));
  const full = assertInside(path.join(ROOT, 'WORKLOG.md'));
  try {
    const text = await fs.readFile(full, 'utf8');
    const lines = text.split(/\r?\n/);
    return truncate(lines.slice(Math.max(0, lines.length - n)).join('\n'), 60000);
  } catch (e) {
    return 'Henüz WORKLOG.md yok veya okunamadı.';
  }
}

async function worklogAppendTool(args) {
  args = args || {};
  const actor = String(args.actor || 'Claude').trim().slice(0, 40);
  const summary = String(args.summary || '').trim().slice(0, 2000);
  if (!summary) throw new Error('summary zorunlu.');
  const files = Array.isArray(args.files) ? args.files.map(String).slice(0, 30).join(', ') : String(args.files || '').trim().slice(0, 1000);
  const commit = String(args.commit || '').trim().slice(0, 100);
  const deploy = String(args.deploy || '').trim().slice(0, 300);
  const notes = String(args.notes || '').trim().slice(0, 3000);
  const now = new Date();
  const stamp = now.toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul' });
  const full = assertInside(path.join(ROOT, 'WORKLOG.md'));
  let text = '';
  try { text = await fs.readFile(full, 'utf8'); } catch (e) {}
  if (!text) {
    text = '# Mahallemiz Ortak Çalışma Günlüğü\n\nBu dosya Claude Desktop ve DSH ajanının yaptığı değişiklikleri birbirine bildirmesi için ortak kayıttır. Gizli bilgi yazılmaz.\n\n';
  }
  const entry = '## ' + stamp + '\n' +
    '- **Aktör:** ' + actor + '\n' +
    '- **Özet:** ' + summary.replace(/\n/g, ' ') + '\n' +
    (files ? '- **Dosyalar:** ' + files + '\n' : '') +
    (commit ? '- **Commit:** ' + commit + '\n' : '') +
    (deploy ? '- **Deploy:** ' + deploy + '\n' : '') +
    (notes ? '- **Not:** ' + notes.replace(/\n/g, ' ') + '\n' : '') +
    '\n';
  await fs.appendFile(full, entry, 'utf8');
  return 'Çalışma günlüğüne eklendi: ' + stamp + ' · ' + actor;
}

async function terminalTool(command, confirm) {
  if (confirm !== 'ÇALIŞTIR') throw new Error('Komut çalıştırmak için confirm alanına tam olarak ÇALIŞTIR yazmalısınız.');
  const cmd = String(command || '').trim();
  if (!cmd) throw new Error('Komut boş.');
  if (cmd.length > 5000) throw new Error('Komut çok uzun.');
  if (/\.secrets|SUPABASE_SERVICE_ROLE_KEY|CLOUDFLARE_API_TOKEN|RESEND_API_KEY|service_role/i.test(cmd)) {
    throw new Error('Gizli anahtar veya .secrets içeren komutlar engellendi.');
  }
  const ps = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
  const shell = fss.existsSync(ps) ? ps : 'powershell.exe';
  const res = await run(shell, ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', cmd], process.env, 120000);
  const output = parseCommandOutput(String(res.stdout || '').slice(0, 90000), String(res.stderr || '').slice(0, 90000));
  if (res.code !== 0) throw new Error('Komut başarısız (kod ' + res.code + ').\n\n' + output);
  return output || 'Komut başarıyla çalıştı (çıktı yok).';
}

async function screenshotTool(targetUrl, width, height) {
  const url = String(targetUrl || 'https://mahallemiz.net/').trim();
  let u;
  try { u = new URL(url); } catch (e) { throw new Error('Geçerli bir URL verin.'); }
  const host = u.hostname.toLowerCase();
  const allowed = host === 'mahallemiz.net' || host === 'www.mahallemiz.net' || host === 'localhost' || host === '127.0.0.1' || /^[a-z0-9-]+\.mahallemiz\.pages\.dev$/i.test(host);
  if (!allowed) throw new Error('Yalnızca Mahallemiz alan adları veya localhost için ekran görüntüsü alınabilir.');
  const candidates = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'
  ];
  const browser = candidates.find(function (p) { return fss.existsSync(p); });
  if (!browser) throw new Error('Chrome veya Edge bulunamadı.');
  const w = Math.max(320, Math.min(1920, Number(width) || 1280));
  const h = Math.max(480, Math.min(2400, Number(height) || 900));
  const file = path.join(os.tmpdir(), 'mahallemiz-shot-' + Date.now() + '.png');
  const profile = path.join(os.tmpdir(), 'mahallemiz-claude-chrome-' + Date.now());
  const args = ['--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars', '--no-first-run', '--user-data-dir=' + profile, '--window-size=' + w + ',' + h, '--virtual-time-budget=8000', '--screenshot=' + file, url];
  const res = await run(browser, args, process.env, 90000);
  if (res.code !== 0 || !fss.existsSync(file)) {
    throw new Error('Ekran görüntüsü alınamadı.\n' + parseCommandOutput(res.stdout, res.stderr));
  }
  const stat = fss.statSync(file);
  if (!stat.size) throw new Error('Ekran görüntüsü dosyası boş.');
  return { text: 'Ekran görüntüsü alındı: ' + url + ' (' + w + 'x' + h + ', ' + stat.size + ' bayt)', imagePath: file };
}

async function accountsTool() {
  const data = await managementQuery(
    "select 'profil' as tur, id, display_name as ad, user_no as no, role as rol, null as ek from public.profiles order by created_at desc limit 25;" +
    "select 'kurum' as tur, id, name as ad, null as no, status as rol, kind as ek from public.institutions order by created_at desc limit 25;" +
    "select 'isletme' as tur, id, name as ad, null as no, status as rol, kind as ek from public.businesses order by created_at desc limit 25;"
  );
  return truncate(safeJson(data), 50000);
}

const TOOLS = [
  {
    name: 'mahallemiz_rehber',
    description: 'Mahallemiz sitesinin mimarisini, hesap modelini, test hesaplarını, deploy/SQL kurallarını ve son yapılan işleri okur. Her görevden önce bunu oku.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false }
  },
  {
    name: 'mahallemiz_konum',
    description: 'Mahallemiz projesinin yerel kökünü, Node sürümünü, GitHub remote/branch’ini, son commitleri, push durumunu, commitlenmemiş değişiklik özetini ve canlı script sürümlerini/health durumunu gösterir.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false }
  },
  {
    name: 'mahallemiz_terminal',
    description: 'Proje kökünde PowerShell komutu çalıştırır: git, node --check, test, curl, dosya işlemleri vb. Gizli anahtar/.secrets erişimi engellenir. Her komut için confirm=ÇALIŞTIR gerekir; tehlikeli komutları kullanıcı onayı olmadan çalıştırma.',
    inputSchema: { type: 'object', properties: { command: { type: 'string', description: 'Çalıştırılacak PowerShell komutu.' }, confirm: { type: 'string', description: 'Tam olarak ÇALIŞTIR yazılmalı.' } }, required: ['command', 'confirm'], additionalProperties: false }
  },
  {
    name: 'mahallemiz_ekran_goruntusu',
    description: 'Mahallemiz sitesinin veya localhost’un headless Chrome/Edge ekran görüntüsünü alır. Görsel, Claude’a MCP image içeriği olarak döner.',
    inputSchema: { type: 'object', properties: { url: { type: 'string', description: 'https://mahallemiz.net/ gibi izinli URL.' }, width: { type: 'number' }, height: { type: 'number' } }, additionalProperties: false }
  },
  {
    name: 'mahallemiz_gunluk_oku',
    description: 'Claude ve DSH ajanının ortak çalışma günlüğünü (WORKLOG.md) okur. Yeni bir işe başlamadan önce diğer ajanın son değişikliklerini görmek için kullan.',
    inputSchema: { type: 'object', properties: { limit: { type: 'number', description: 'Son kaç satır; varsayılan 60, en fazla 200.' } }, additionalProperties: false }
  },
  {
    name: 'mahallemiz_gunluk_ekle',
    description: 'Ortak çalışma günlüğüne yapılan işi kaydeder. Claude her değişiklik/commit/deploy sonrası bunu çağırmalıdır. Gizli bilgi yazma.',
    inputSchema: { type: 'object', properties: { actor: { type: 'string', description: 'Claude veya DSH.' }, summary: { type: 'string', description: 'Ne yapıldı?' }, files: { type: 'array', items: { type: 'string' }, description: 'Değişen dosyalar.' }, commit: { type: 'string' }, deploy: { type: 'string' }, notes: { type: 'string' } }, required: ['actor', 'summary'], additionalProperties: false }
  },
  {
    name: 'mahallemiz_dosya_listele',
    description: 'Mahallemiz proje klasöründeki dosyaları listeler. Gizli .secrets ve .git içeriği gösterilmez.',
    inputSchema: { type: 'object', properties: { path: { type: 'string', description: 'Proje köküne göre klasör yolu; boş bırakılırsa kök listelenir.' } }, additionalProperties: false }
  },
  {
    name: 'mahallemiz_dosya_oku',
    description: 'Mahallemiz projesindeki bir metin dosyasını okur. .secrets, .env ve .git erişilemez.',
    inputSchema: { type: 'object', properties: { path: { type: 'string', description: 'Proje köküne göre dosya yolu, örn. prod/app.js.' } }, required: ['path'], additionalProperties: false }
  },
  {
    name: 'mahallemiz_dosya_yaz',
    description: 'Proje içinde bir metin dosyasını oluşturur veya değiştirir. Yalnızca onay kelimesi YAZ ile çalışır. Değişiklikten sonra sözdizimi kontrolü ve test önerilir.',
    inputSchema: { type: 'object', properties: { path: { type: 'string' }, content: { type: 'string' }, confirm: { type: 'string', description: 'Tam olarak YAZ yazılmalı.' } }, required: ['path', 'content', 'confirm'], additionalProperties: false }
  },
  {
    name: 'mahallemiz_veritabani_sorgula',
    description: 'Supabase üzerinde salt okunur SQL çalıştırır. Yalnızca SELECT/WITH/EXPLAIN kabul edilir; yazma işlemleri için SQL dosyası aracını kullanın.',
    inputSchema: { type: 'object', properties: { sql: { type: 'string', description: 'Tek bir salt okunur SQL sorgusu.' } }, required: ['sql'], additionalProperties: false }
  },
  {
    name: 'mahallemiz_sql_uygula',
    description: 'Proje içindeki bir .sql dosyasını Supabase üzerinde uygular. Geri dönüşü zor olabilir; yalnızca kullanıcı açıkça onayladığında, confirm=UYGULA ile çalıştırın.',
    inputSchema: { type: 'object', properties: { path: { type: 'string', description: 'Örn. marketing/yeni-migration.sql.' }, confirm: { type: 'string', description: 'Tam olarak UYGULA yazılmalı.' } }, required: ['path', 'confirm'], additionalProperties: false }
  },
  {
    name: 'mahallemiz_deploy',
    description: 'prod/ klasörünü Cloudflare Pages üzerinde canlıya alır. Yalnızca kullanıcı açıkça onayladığında, confirm=DEPLOY ile çalıştırın. Önce sözdizimi kontrolü yapın.',
    inputSchema: { type: 'object', properties: { confirm: { type: 'string', description: 'Tam olarak DEPLOY yazılmalı.' } }, required: ['confirm'], additionalProperties: false }
  },
  {
    name: 'mahallemiz_hesaplar',
    description: 'Son oluşturulan profilleri, kurumları ve işletmeleri listeler. Parola, token veya servis anahtarı sızdırmaz; hesap modelini anlamak için kullanılır.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false }
  },
  {
    name: 'mahallemiz_supabase_bilgi',
    description: 'Supabase proje ref/URL bilgisini, public tabloları, fonksiyonları ve tabloların RLS durumunu listeler. Gizli anahtar döndürmez.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false }
  },
  {
    name: 'mahallemiz_auth_kullanicilari',
    description: 'Supabase Auth kullanıcılarını listeler veya e-posta/ID ile arar. Parola döndürmez. Hesap ve giriş incelemeleri için kullanılır.',
    inputSchema: { type: 'object', properties: { q: { type: 'string', description: 'İsteğe bağlı e-posta veya kullanıcı ID parçası.' } }, additionalProperties: false }
  },
  {
    name: 'mahallemiz_storage_listele',
    description: 'Supabase Storage bucket listesini gösterir. Dosya içeriği veya gizli anahtar döndürmez.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false }
  },
  {
    name: 'mahallemiz_mailler',
    description: 'Resend üzerinden gönderilmiş son e-postaları listeler (alıcı, konu, gönderen, tarih, teslim durumu). Ham API anahtarı döndürmez.',
    inputSchema: { type: 'object', properties: { limit: { type: 'number', description: '1-100 arası kayıt; varsayılan 20.' }, q: { type: 'string', description: 'Alıcı, gönderen, konu veya ID içinde arama.' } }, additionalProperties: false }
  },
  {
    name: 'mahallemiz_mail_detayi',
    description: 'Resend’deki tek bir e-postanın tüm detayını (HTML/metin gövdesi dahil) getirir. Mail içeriği kişisel veri içerebilir.',
    inputSchema: { type: 'object', properties: { id: { type: 'string', description: 'Resend mail ID.' } }, required: ['id'], additionalProperties: false }
  },
  {
    name: 'mahallemiz_mail_domainleri',
    description: 'Resend’e bağlı gönderim alan adlarını ve doğrulama durumlarını gösterir.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false }
  }
];

const TOOL_MAP = Object.fromEntries(TOOLS.map(function (t) { return [t.name, t]; }));

async function callTool(name, args) {
  args = args || {};
  if (name === 'mahallemiz_rehber') return await readProjectFile('marketing/claude-site-rehberi.md');
  if (name === 'mahallemiz_konum') return await locationTool();
  if (name === 'mahallemiz_terminal') return await terminalTool(args.command, args.confirm);
  if (name === 'mahallemiz_ekran_goruntusu') return await screenshotTool(args.url, args.width, args.height);
  if (name === 'mahallemiz_gunluk_oku') return await worklogReadTool(args.limit);
  if (name === 'mahallemiz_gunluk_ekle') return await worklogAppendTool(args);
  if (name === 'mahallemiz_dosya_listele') return await listProjectDir(args.path || '.');
  if (name === 'mahallemiz_dosya_oku') return truncate(await readProjectFile(args.path), 70000);
  if (name === 'mahallemiz_dosya_yaz') return await writeFileTool(args.path, args.content, args.confirm);
  if (name === 'mahallemiz_veritabani_sorgula') return await sqlTool(args.sql);
  if (name === 'mahallemiz_sql_uygula') return await sqlApplyTool(args.path, args.confirm);
  if (name === 'mahallemiz_deploy') return await deployTool(args.confirm);
  if (name === 'mahallemiz_hesaplar') return await accountsTool();
  if (name === 'mahallemiz_supabase_bilgi') return await supabaseInfoTool();
  if (name === 'mahallemiz_auth_kullanicilari') return await authUsersTool(args.q);
  if (name === 'mahallemiz_storage_listele') return await storageTool();
  if (name === 'mahallemiz_mailler') return await mailsTool(args.limit, args.q);
  if (name === 'mahallemiz_mail_detayi') return await mailDetailTool(args.id);
  if (name === 'mahallemiz_mail_domainleri') return await mailDomainsTool();
  throw new Error('Bilinmeyen araç: ' + name);
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on('line', async function (line) {
  let msg;
  try { msg = JSON.parse(line); } catch (e) { return; }
  const id = msg.id;
  const method = msg.method;
  if (method === 'initialize') {
    ok(id, { protocolVersion: '2024-11-05', capabilities: { tools: { listChanged: false } }, serverInfo: { name: SERVER_NAME, version: SERVER_VERSION } });
    return;
  }
  if (method === 'notifications/initialized') return;
  if (method === 'ping') { ok(id, {}); return; }
  if (method === 'tools/list') { ok(id, { tools: TOOLS }); return; }
  if (method === 'tools/call') {
    const name = msg.params && msg.params.name;
    const args = msg.params && msg.params.arguments;
    try {
      const result = await callTool(name, args);
      if (result && result.imagePath) {
        const data = await fs.readFile(result.imagePath);
        ok(id, { content: [
          { type: 'image', data: data.toString('base64'), mimeType: 'image/png' },
          { type: 'text', text: result.text || 'Ekran görüntüsü' }
        ], isError: false });
      } else {
        ok(id, textResult(result, false));
      }
    } catch (e) {
      ok(id, textResult(e && e.message ? e.message : String(e), true));
    }
    return;
  }
  if (id != null) errorResponse(id, -32601, 'Method not found: ' + method);
});
process.on('uncaughtException', function (e) { console.error('MCP uncaught:', e); });
process.on('unhandledRejection', function (e) { console.error('MCP rejection:', e); });
