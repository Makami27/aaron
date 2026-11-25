// All SQL about admin sign-ins.

export async function insertSession(db, tokenHash, hours) {
  await db.query(
    'INSERT INTO admin_sessions (token_hash, expires_at) VALUES ($1, now() + make_interval(hours => $2))',
    [tokenHash, hours],
  );
}

export async function sessionExists(db, tokenHash) {
  const { rowCount } = await db.query(
    'SELECT 1 FROM admin_sessions WHERE token_hash = $1 AND expires_at > now()',
    [tokenHash],
  );
  return rowCount === 1;
}

export async function deleteSession(db, tokenHash) {
  await db.query('DELETE FROM admin_sessions WHERE token_hash = $1 OR expires_at <= now()', [
    tokenHash,
  ]);
}
