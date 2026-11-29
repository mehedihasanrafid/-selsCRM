import fs from 'node:fs';
import path from 'node:path';
import mysql from 'mysql2/promise';
import { env } from '../config/env';

export async function runMigrations(targetDbName = env.DB_NAME): Promise<void> {
  if (!/^[a-zA-Z0-9_]+$/.test(targetDbName)) throw new Error('Invalid database name.');
  const adminConn = await mysql.createConnection({
    host: env.DB_HOST,
    port: env.DB_PORT,
    user: env.DB_USER,
    password: env.DB_PASSWORD,
    timezone: 'Z',
    multipleStatements: true,
  });

  try {
    await adminConn.query("SET time_zone = '+00:00'");
    await adminConn.query(
      `CREATE DATABASE IF NOT EXISTS \`${targetDbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`
    );
    await adminConn.query(`USE \`${targetDbName}\`;`);
    await adminConn.query(`
      CREATE TABLE IF NOT EXISTS _schema_migrations (
        id VARCHAR(128) NOT NULL PRIMARY KEY,
        applied_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    const migrationsRoot = [path.resolve(__dirname, '../../prisma/migrations'),path.resolve(process.cwd(), 'prisma/migrations')].find(candidate=>fs.existsSync(candidate));
    if (!migrationsRoot) throw new Error('Packaged SQL migrations are missing.');
    const dirs = fs
      .readdirSync(migrationsRoot, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name)
      .sort();

    for (const dirName of dirs) {
      const sqlPath = path.join(migrationsRoot, dirName, 'migration.sql');
      if (!fs.existsSync(sqlPath)) continue;
      const [existing] = await adminConn.query<any[]>(
        'SELECT id FROM _schema_migrations WHERE id = ? LIMIT 1',
        [dirName]
      );
      if (existing.length > 0) continue;

      const sql = fs.readFileSync(sqlPath, 'utf8');
      await adminConn.query(sql);
      await adminConn.query('INSERT INTO _schema_migrations (id) VALUES (?)', [dirName]);
    }
  } finally {
    await adminConn.end();
  }
}

if (typeof require !== "undefined" && require.main === module) {
  runMigrations()
    .then(() => {
      console.log(`Migrations applied successfully to ${env.DB_NAME} on ${env.DB_HOST}:${env.DB_PORT}`);
      process.exit(0);
    })
    .catch((err) => {
      console.error('Migration failed:', err);
      process.exit(1);
    });
}
