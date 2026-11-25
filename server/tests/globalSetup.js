// Runs once before all tests: brings the test database up to date.
export async function setup(project) {
  process.env.DATABASE_URL = project.config.env.DATABASE_URL;
  const { migrate } = await import('../src/db/migrate.js');
  const { pool } = await import('../src/db/pool.js');
  await migrate();
  await pool.end();
}
