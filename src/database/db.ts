import * as SQLite from 'expo-sqlite';

let db: SQLite.SQLiteDatabase;

export function getDB(): SQLite.SQLiteDatabase {
  if (!db) {
    db = SQLite.openDatabaseSync('apteki_kyiv.db');
  }
  return db;
}

export function initDatabase(): void {
  const database = getDB();

  database.execSync(`
    CREATE TABLE IF NOT EXISTS pharmacies (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      name          TEXT NOT NULL,
      address       TEXT NOT NULL,
      district      TEXT NOT NULL,
      latitude      REAL NOT NULL,
      longitude     REAL NOT NULL,
      phone         TEXT DEFAULT '',
      is_24h        INTEGER DEFAULT 0,
      opening_hours TEXT DEFAULT '{}',
      rating        REAL DEFAULT 0.0,
      created_at    TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  database.execSync(`
    CREATE TABLE IF NOT EXISTS medicines (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      name        TEXT NOT NULL,
      inn         TEXT DEFAULT '',
      category    TEXT DEFAULT '',
      requires_rx INTEGER DEFAULT 0,
      barcode     TEXT DEFAULT '',
      description TEXT DEFAULT ''
    )
  `);

  database.execSync(`
    CREATE TABLE IF NOT EXISTS pharmacy_medicines (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      pharmacy_id INTEGER NOT NULL,
      medicine_id INTEGER NOT NULL,
      price       REAL NOT NULL DEFAULT 0,
      in_stock    INTEGER DEFAULT 1,
      quantity    INTEGER DEFAULT 0,
      updated_at  TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (pharmacy_id) REFERENCES pharmacies(id) ON DELETE CASCADE,
      FOREIGN KEY (medicine_id) REFERENCES medicines(id) ON DELETE CASCADE
    )
  `);

  database.execSync(`
    CREATE VIRTUAL TABLE IF NOT EXISTS medicines_fts
    USING fts5(name, inn, content=medicines, content_rowid=id)
  `);

  database.execSync(`
    CREATE TABLE IF NOT EXISTS favourites (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      pharmacy_id INTEGER NOT NULL UNIQUE,
      added_at    TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  try {
    database.execSync(`
      CREATE TRIGGER IF NOT EXISTS medicines_ai
      AFTER INSERT ON medicines BEGIN
        INSERT INTO medicines_fts(rowid, name, inn) VALUES (new.id, new.name, new.inn);
      END
    `);
  } catch (_) {}

  try {
    database.execSync(`
      CREATE TRIGGER IF NOT EXISTS medicines_ad
      AFTER DELETE ON medicines BEGIN
        INSERT INTO medicines_fts(medicines_fts, rowid, name, inn)
        VALUES ('delete', old.id, old.name, old.inn);
      END
    `);
  } catch (_) {}
}