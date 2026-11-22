-- Existing accounts remain students. Only an operator can grant admin=1 in D1.
ALTER TABLE user ADD COLUMN admin INTEGER NOT NULL DEFAULT 0 CHECK (admin IN (0,1));
ALTER TABLE user ADD COLUMN suspended INTEGER NOT NULL DEFAULT 0 CHECK (suspended IN (0,1));
CREATE TABLE admin_audit (
 id TEXT PRIMARY KEY,
 actor_id TEXT NOT NULL,
 actor_name TEXT NOT NULL,
 target_id TEXT NOT NULL,
 target_label TEXT NOT NULL,
 action TEXT NOT NULL,
 details TEXT NOT NULL,
 created_at INTEGER NOT NULL
);
CREATE INDEX admin_audit_created ON admin_audit(created_at DESC,id);
CREATE INDEX admin_audit_target ON admin_audit(target_id,created_at DESC);
