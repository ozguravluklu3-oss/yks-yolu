CREATE TABLE IF NOT EXISTS app_meta (
 user_id TEXT PRIMARY KEY REFERENCES user(id) ON DELETE CASCADE,
 revision INTEGER NOT NULL DEFAULT 0,
 created_date TEXT NOT NULL,
 storage_bytes INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS app_records (
 user_id TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,
 collection TEXT NOT NULL,
 record_id TEXT NOT NULL,
 data TEXT,
 revision INTEGER NOT NULL,
 PRIMARY KEY (user_id,collection,record_id)
);
CREATE INDEX IF NOT EXISTS app_records_revision ON app_records(user_id,revision);
CREATE TABLE IF NOT EXISTS applied_operations (
 user_id TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,
 operation_id TEXT NOT NULL,
 revision INTEGER NOT NULL,
 created_at INTEGER NOT NULL,
 PRIMARY KEY(user_id,operation_id)
);
CREATE TABLE IF NOT EXISTS recovery_keys (
 user_id TEXT PRIMARY KEY REFERENCES user(id) ON DELETE CASCADE,
 token_hash TEXT NOT NULL,
 created_at INTEGER NOT NULL
);
