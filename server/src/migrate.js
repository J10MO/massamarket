// Apply the schema to an existing database (idempotent): `npm run db:migrate`
import 'dotenv/config';
import fs from 'node:fs';
import { query, pool } from './db.js';

await query(fs.readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'));
console.log('Schema applied.');
await pool.end();
