require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const crypto = require('node:crypto');
const path = require('node:path');
const { createClient } = require('@supabase/supabase-js');

const app = express();
const PORT = Number(process.env.PORT || 3000);
const secret = process.env.SESSION_SECRET || '';
const username = process.env.ADMIN_USERNAME || '';
const password = process.env.ADMIN_PASSWORD || '';
const supabaseUrl = process.env.SUPABASE_URL || '';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const bucket = process.env.SUPABASE_BUCKET || 'portfolio-files';
const configured = Boolean(supabaseUrl && supabaseKey && username && password && secret.length >= 32);
const supabase = configured ? createClient(supabaseUrl, supabaseKey, { auth: { persistSession: false, autoRefreshToken: false } }) : null;

app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(helmet({ contentSecurityPolicy: false, crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(express.json({ limit: '2mb' }));
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads'))); // compatibility only; cloud uploads use Supabase Storage

const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 8, standardHeaders: 'draft-7', legacyHeaders: false, message: { error: 'Terlalu banyak percobaan. Coba lagi 15 menit.' } });
const safeEqual = (a, b) => { const x = Buffer.from(String(a)); const y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };
function sign(payload) { const body = Buffer.from(JSON.stringify(payload)).toString('base64url'); const mac = crypto.createHmac('sha256', secret).update(body).digest('base64url'); return `${body}.${mac}`; }
function verify(token) { try { const [body, mac] = String(token || '').split('.'); const expected = crypto.createHmac('sha256', secret).update(body).digest('base64url'); if (!safeEqual(mac, expected)) return null; const data = JSON.parse(Buffer.from(body, 'base64url').toString()); return data.exp > Date.now() ? data : null; } catch { return null; } }
function auth(req, res, next) { if (!configured) return res.status(503).json({ error: 'Server belum dikonfigurasi. Ikuti START_HERE.txt.' }); const token = (req.headers.cookie || '').split(';').map(x => x.trim()).find(x => x.startsWith('rp_session='))?.slice('rp_session='.length); const session = verify(token); if (!session || session.u !== username) return res.status(401).json({ error: 'Silakan login kembali.' }); next(); }
async function readContent() {
  const { data, error } = await supabase.from('portfolio_content').select('content').eq('id', 1).single();
  if (error) throw error;
  return data.content;
}
async function writeContent(content) {
  const { error } = await supabase.from('portfolio_content').upsert({ id: 1, content, updated_at: new Date().toISOString() });
  if (error) throw error;
}
app.get('/api/health', (req, res) => res.json({ ok: true, configured, storage: configured ? 'supabase' : 'not-configured' }));
app.get('/api/public', async (req, res) => {
  if (!configured) return res.status(503).json({ error: 'Portfolio belum dikonfigurasi oleh pemilik.' });
  try { res.set('Cache-Control', 'no-store'); res.json(await readContent()); }
  catch (e) { console.error('read public content:', e.message); res.status(503).json({ error: 'Data portfolio sementara tidak dapat dimuat.' }); }
});
app.post('/api/login', loginLimiter, (req, res) => {
  if (!configured) return res.status(503).json({ error: 'Server belum dikonfigurasi. Ikuti START_HERE.txt.' });
  const { user, pass } = req.body || {};
  if (!safeEqual(user || '', username) || !safeEqual(pass || '', password)) return res.status(401).json({ error: 'Username atau password salah.' });
  const token = sign({ u: username, exp: Date.now() + 7 * 24 * 60 * 60 * 1000 });
  res.setHeader('Set-Cookie', `rp_session=${token}; HttpOnly; ${process.env.NODE_ENV === 'production' ? 'Secure; ' : ''}SameSite=Lax; Path=/; Max-Age=${7 * 24 * 60 * 60}`);
  res.json({ ok: true });
});
app.post('/api/logout', (req, res) => { res.setHeader('Set-Cookie', `rp_session=; HttpOnly; ${process.env.NODE_ENV === 'production' ? 'Secure; ' : ''}SameSite=Lax; Path=/; Max-Age=0`); res.json({ ok: true }); });
app.get('/api/admin', auth, async (req, res) => { try { res.set('Cache-Control', 'no-store'); res.json(await readContent()); } catch (e) { console.error(e); res.status(500).json({ error: 'Gagal membaca database.' }); } });
app.put('/api/admin', auth, async (req, res) => {
  const content = req.body;
  if (!content || typeof content !== 'object' || !content.profile || !Array.isArray(content.projects) || !Array.isArray(content.skills) || !Array.isArray(content.certificates) || !Array.isArray(content.experiences)) return res.status(400).json({ error: 'Format data tidak valid.' });
  try { await writeContent(content); res.json({ ok: true, updatedAt: new Date().toISOString() }); }
  catch (e) { console.error('save:', e.message); res.status(500).json({ error: 'Gagal menyimpan ke database. Periksa koneksi Supabase.' }); }
});
app.post('/api/upload', auth, async (req, res) => {
  // Raw upload is streamed into memory with a strict 15 MB cap.
  const chunks = []; let size = 0;
  req.on('data', chunk => { size += chunk.length; if (size > 50 * 1024 * 1024) { res.status(413).json({ error: 'Ukuran file maksimal 50 MB.' }); req.destroy(); } else chunks.push(chunk); });
  req.on('end', async () => {
    if (res.headersSent) return;
    try {
      const type = String(req.headers['x-file-type'] || '');
      const original = String(req.headers['x-file-name'] || 'file').slice(0, 120);
      const allowed = ['image/jpeg','image/png','image/webp','image/gif','application/pdf'];
      if (!allowed.includes(type)) return res.status(415).json({ error: 'Format yang didukung: JPG, PNG, WEBP, GIF, atau PDF.' });
      const ext = ({'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/gif':'gif','application/pdf':'pdf'})[type];
      const safeName = original.normalize('NFKD').replace(/[^a-zA-Z0-9._-]/g, '-').slice(-70);
      const key = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}-${safeName.replace(/\.[^.]+$/, '')}.${ext}`;
      const { error } = await supabase.storage.from(bucket).upload(key, Buffer.concat(chunks), { contentType: type, upsert: false });
      if (error) throw error;
      const { data } = supabase.storage.from(bucket).getPublicUrl(key);
      res.json({ ok: true, url: data.publicUrl, path: key });
    } catch (e) { console.error('upload:', e.message); res.status(500).json({ error: 'Upload gagal. Periksa bucket Storage Supabase.' }); }
  });
});
app.get('/admin', (req, res) => res.sendFile(path.join(__dirname, 'public', 'admin.html')));
app.get('*', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

if (!secret || secret.length < 32) console.warn('WARNING: SESSION_SECRET belum diisi dengan minimal 32 karakter.');
if (!configured) console.warn('Portfolio belum siap: lengkapi environment variables dari .env.example.');
app.listen(PORT, '0.0.0.0', () => console.log(`Rabin Portfolio berjalan pada port ${PORT}`));
