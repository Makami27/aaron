// Runs once before all tests: updates the test database and starts the fake Paystack.
import { createFakePaystack } from '../dev/fake-paystack.js';

const FAKE_PAYSTACK_PORT = 5051;

export async function setup(project) {
  Object.assign(process.env, project.config.env);
  const { migrate } = await import('../src/db/migrate.js');
  const { pool } = await import('../src/db/pool.js');
  await migrate();
  await pool.end();

  const fakePaystack = createFakePaystack({
    publicUrl: `http://localhost:${FAKE_PAYSTACK_PORT}`,
    webhookUrl: 'http://localhost:1/unused',
    secretKey: process.env.PAYSTACK_SECRET_KEY,
  }).listen(FAKE_PAYSTACK_PORT);
  return () => fakePaystack.close();
}
