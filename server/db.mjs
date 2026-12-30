import fs from 'node:fs';
import path from 'node:path';
import initSqlJs from 'sql.js';
import { INITIAL_SEED_BLESSINGS } from './seedData.mjs';

function mapRow(row) {
  return {
    id: row.id,
    content: row.content,
    shortLabel: row.short_label,
    author: row.author,
    createdAt: row.created_at,
    pinned: Boolean(row.pinned),
    isSeed: Boolean(row.is_seed),
    likes: Number(row.likes) || 0,
  };
}

export class BlessingStore {
  constructor(dbPath) {
    this.dbPath = dbPath;
    this.db = null;
  }

  async init() {
    const dir = path.dirname(this.dbPath);
    fs.mkdirSync(dir, { recursive: true });

    const SQL = await initSqlJs();
    if (fs.existsSync(this.dbPath)) {
      const buf = fs.readFileSync(this.dbPath);
      this.db = new SQL.Database(buf);
    } else {
      this.db = new SQL.Database();
    }

    this.db.run(`
      CREATE TABLE IF NOT EXISTS blessings (
        id TEXT PRIMARY KEY,
        content TEXT NOT NULL,
        short_label TEXT NOT NULL,
        author TEXT NOT NULL,
        created_at TEXT NOT NULL,
        pinned INTEGER NOT NULL DEFAULT 0,
        is_seed INTEGER NOT NULL DEFAULT 0,
        likes INTEGER NOT NULL DEFAULT 0,
        client_ip TEXT NOT NULL DEFAULT ''
      );
      CREATE INDEX IF NOT EXISTS idx_blessings_sort
        ON blessings (pinned DESC, is_seed ASC, created_at DESC);
    `);

    const count = this.countAll();
    if (count === 0) {
      const stmt = this.db.prepare(`
        INSERT INTO blessings (id, content, short_label, author, created_at, pinned, is_seed, likes, client_ip)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, '')
      `);
      for (const item of INITIAL_SEED_BLESSINGS) {
        stmt.run([
          item.id,
          item.content,
          item.shortLabel,
          item.author,
          item.createdAt,
          item.pinned,
          item.isSeed,
          item.likes,
        ]);
      }
      stmt.free();
      this.persist();
    } else {
      this.db.run(
        "UPDATE blessings SET author = '我的朋友' WHERE id = 'seed-01' AND author = 'punctum.'"
      );
      if (this.db.getRowsModified() > 0) {
        this.persist();
      }
    }
  }

  /** Atomic write-temp-then-rename so abrupt container restarts never corrupt SQLite */
  persist() {
    const binary = this.db.export();
    const tmpPath = `${this.dbPath}.tmp`;
    fs.writeFileSync(tmpPath, Buffer.from(binary));
    fs.renameSync(tmpPath, this.dbPath);
  }

  countAll() {
    const stmt = this.db.prepare('SELECT COUNT(*) AS cnt FROM blessings');
    stmt.step();
    const row = stmt.getAsObject();
    stmt.free();
    return Number(row.cnt) || 0;
  }

  list(limit = 200) {
    const stmt = this.db.prepare(`
      SELECT id, content, short_label, author, created_at, pinned, is_seed, likes
      FROM blessings
      ORDER BY pinned DESC, is_seed ASC, created_at DESC
      LIMIT ?
    `);
    stmt.bind([limit]);
    const rows = [];
    while (stmt.step()) {
      rows.push(mapRow(stmt.getAsObject()));
    }
    stmt.free();
    return rows;
  }

  getById(id) {
    const stmt = this.db.prepare(`
      SELECT id, content, short_label, author, created_at, pinned, is_seed, likes
      FROM blessings
      WHERE id = ?
    `);
    stmt.bind([id]);
    const found = stmt.step() ? mapRow(stmt.getAsObject()) : null;
    stmt.free();
    return found;
  }

  create({ id, content, shortLabel, author, createdAt, clientIp }) {
    const stmt = this.db.prepare(`
      INSERT INTO blessings (id, content, short_label, author, created_at, pinned, is_seed, likes, client_ip)
      VALUES (?, ?, ?, ?, ?, 0, 0, 1, ?)
    `);
    stmt.run([id, content, shortLabel, author, createdAt, clientIp || '']);
    stmt.free();
    this.persist();
    return this.getById(id);
  }

  like(id) {
    const existing = this.getById(id);
    if (!existing) return null;
    const stmt = this.db.prepare('UPDATE blessings SET likes = likes + 1 WHERE id = ?');
    stmt.run([id]);
    stmt.free();
    this.persist();
    return this.getById(id);
  }

  setPinned(id, pinned) {
    const existing = this.getById(id);
    if (!existing) return null;
    const stmt = this.db.prepare('UPDATE blessings SET pinned = ? WHERE id = ?');
    stmt.run([pinned ? 1 : 0, id]);
    stmt.free();
    this.persist();
    return this.getById(id);
  }

  remove(id) {
    const existing = this.getById(id);
    if (!existing) return false;
    const stmt = this.db.prepare('DELETE FROM blessings WHERE id = ?');
    stmt.run([id]);
    stmt.free();
    this.persist();
    return true;
  }

  close() {
    if (this.db) {
      this.persist();
      this.db.close();
      this.db = null;
    }
  }
}
