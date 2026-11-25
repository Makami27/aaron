-- Admin sign-ins. Only a hash of the token is kept, so a leaked table gives nobody a session.
CREATE TABLE admin_sessions (
  token_hash TEXT PRIMARY KEY,
  expires_at TIMESTAMPTZ NOT NULL
);
