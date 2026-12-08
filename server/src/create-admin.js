// Creates or promotes an administrator.
//   node src/create-admin.js <email> <password> [name]
// or set ADMIN_EMAIL / ADMIN_PASSWORD (used automatically at startup too).
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { query, pool } from './db.js';

export async function ensureAdmin({ email, password, name = 'المدير' } = {}) {
  const mail = String(email || '').trim().toLowerCase();
  const pass = String(password || '');
  if (!mail || !pass) return { ok: false, reason: 'ADMIN_EMAIL and ADMIN_PASSWORD are required' };
  if (pass.length < 6) return { ok: false, reason: 'ADMIN_PASSWORD must be at least 6 characters' };

  const { rows } = await query('SELECT id, role FROM users WHERE email = $1', [mail]);
  const existing = rows[0];

  // already an admin: never touch the password on every boot
  if (existing && existing.role === 'admin') return { ok: true, created: false, email: mail };

  const hash = await bcrypt.hash(pass, 10);
  if (existing) {
    await query("UPDATE users SET role = 'admin', password_hash = $1 WHERE id = $2", [hash, existing.id]);
    return { ok: true, created: false, promoted: true, email: mail };
  }
  await query(
    "INSERT INTO users (name, email, password_hash, role, phone) VALUES ($1, $2, $3, 'admin', NULL)",
    [name, mail, hash]
  );
  return { ok: true, created: true, email: mail };
}

// CLI mode
import { pathToFileURL } from 'node:url';

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [email, password, name] = process.argv.slice(2);
  const res = await ensureAdmin({ email, password, name });
  console.log(res.ok ? `admin ${res.created ? 'created' : 'already exists/updated'}: ${res.email}` : `failed: ${res.reason}`);
  await pool.end();
  process.exit(res.ok ? 0 : 1);
}
