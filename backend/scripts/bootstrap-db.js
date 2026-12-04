// Variante Node du script de restauration : rejoue infra/db/init_db.sql
// sur la base pointée par DATABASE_URL, sans avoir besoin de psql.
// Usage : DATABASE_URL=... npm run db:bootstrap [-- chemin/vers/init_db.sql]
// Sur Render, il est lancé avant l'API (startCommand) : une base neuve est initialisée seule.
import { readFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { sslFrom } from '../src/config.js';

const here = dirname(fileURLToPath(import.meta.url));
const sqlPath = resolve(process.argv[2] ?? resolve(here, '../../infra/db/init_db.sql'));

if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL est absente.');
  process.exit(1);
}

const client = new pg.Client({
  connectionString: process.env.DATABASE_URL,
  ssl: sslFrom(process.env.DATABASE_URL, process.env.DATABASE_SSL) ? { rejectUnauthorized: false } : false,
});

try {
  const sql = await readFile(sqlPath, 'utf8');
  await client.connect();
  await client.query(sql);
  const { rows } = await client.query(
    'SELECT (SELECT COUNT(*) FROM projects) AS projects, (SELECT COUNT(*) FROM tasks) AS tasks',
  );
  console.log(`Base initialisée depuis ${sqlPath} : ${rows[0].projects} projets, ${rows[0].tasks} tâches.`);
} catch (err) {
  console.error('Échec de l\'initialisation :', err.message);
  process.exitCode = 1;
} finally {
  await client.end();
}
