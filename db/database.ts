import * as SQLite from "expo-sqlite";
import { CATEGORIES, CategoryName } from "../services/categorizer";

export type ProcessingStatus = "pending" | "processing" | "completed" | "failed";

export interface ScreenshotRow {
  id: string;
  asset_uri: string;
  thumbnail_uri: string;
  content_hash: string;
  extracted_text: string;
  category: CategoryName;
  created_at: number;
  imported_at: number;
  is_favorite: number;
  processing_status: ProcessingStatus;
}

export interface CollectionCount {
  name: CategoryName;
  count: number;
}

let dbInstance: SQLite.SQLiteDatabase | null = null;

export async function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (dbInstance) return dbInstance;
  const db = await SQLite.openDatabaseAsync("den.db");
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS screenshots (
      id TEXT PRIMARY KEY NOT NULL,
      asset_uri TEXT NOT NULL,
      thumbnail_uri TEXT NOT NULL,
      content_hash TEXT UNIQUE,
      extracted_text TEXT DEFAULT '',
      category TEXT DEFAULT 'Others',
      created_at INTEGER NOT NULL,
      imported_at INTEGER NOT NULL,
      is_favorite INTEGER DEFAULT 0,
      processing_status TEXT DEFAULT 'pending'
    );
    CREATE TABLE IF NOT EXISTS collections (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT UNIQUE NOT NULL,
      created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS collection_items (
      collection_id TEXT NOT NULL,
      screenshot_id TEXT NOT NULL,
      PRIMARY KEY (collection_id, screenshot_id)
    );
    CREATE VIRTUAL TABLE IF NOT EXISTS screenshots_fts USING fts5(
      id UNINDEXED,
      extracted_text,
      category
    );
  `);

  const now = Date.now();
  for (const name of CATEGORIES) {
    const colId = name.toLowerCase().replace(/[^a-z0-9]+/g, "_");
    await db.runAsync(
      "INSERT OR IGNORE INTO collections (id, name, created_at) VALUES (?, ?, ?)",
      [colId, name, now]
    );
  }

  dbInstance = db;
  return db;
}

export async function existsByHash(contentHash: string): Promise<boolean> {
  if (!contentHash) return false;
  const db = await getDb();
  const row = await db.getFirstAsync<{ id: string }>(
    "SELECT id FROM screenshots WHERE content_hash = ? LIMIT 1",
    [contentHash]
  );
  return Boolean(row);
}

export async function insertScreenshot(item: ScreenshotRow): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `INSERT OR IGNORE INTO screenshots
      (id, asset_uri, thumbnail_uri, content_hash, extracted_text, category, created_at, imported_at, is_favorite, processing_status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      item.id,
      item.asset_uri,
      item.thumbnail_uri,
      item.content_hash,
      item.extracted_text,
      item.category,
      item.created_at,
      item.imported_at,
      item.is_favorite,
      item.processing_status,
    ]
  );
  await syncFtsRow(item.id, item.extracted_text, item.category);
}

async function syncFtsRow(id: string, text: string, category: string) {
  const db = await getDb();
  await db.runAsync("DELETE FROM screenshots_fts WHERE id = ?", [id]);
  await db.runAsync(
    "INSERT INTO screenshots_fts (id, extracted_text, category) VALUES (?, ?, ?)",
    [id, text || "", category || "Others"]
  );
}

export async function updateScreenshotOcr(
  id: string,
  extractedText: string,
  category: CategoryName,
  status: ProcessingStatus
): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    "UPDATE screenshots SET extracted_text = ?, category = ?, processing_status = ? WHERE id = ?",
    [extractedText, category, status, id]
  );
  await syncFtsRow(id, extractedText, category);
}

export async function updateScreenshotCategory(
  id: string,
  category: CategoryName
): Promise<void> {
  const db = await getDb();
  const existing = await db.getFirstAsync<ScreenshotRow>(
    "SELECT * FROM screenshots WHERE id = ?",
    [id]
  );
  await db.runAsync("UPDATE screenshots SET category = ? WHERE id = ?", [
    category,
    id,
  ]);
  if (existing) {
    await syncFtsRow(id, existing.extracted_text, category);
  }
}

export async function toggleScreenshotFavorite(
  id: string,
  nextFav: boolean
): Promise<void> {
  const db = await getDb();
  await db.runAsync("UPDATE screenshots SET is_favorite = ? WHERE id = ?", [
    nextFav ? 1 : 0,
    id,
  ]);
}

export async function deleteScreenshotFromLibrary(id: string): Promise<void> {
  const db = await getDb();
  await db.runAsync("DELETE FROM screenshots WHERE id = ?", [id]);
  await db.runAsync("DELETE FROM screenshots_fts WHERE id = ?", [id]);
  await db.runAsync("DELETE FROM collection_items WHERE screenshot_id = ?", [id]);
}

export async function clearAllScreenshots(): Promise<void> {
  const db = await getDb();
  await db.execAsync(`
    DELETE FROM screenshots;
    DELETE FROM screenshots_fts;
    DELETE FROM collection_items;
  `);
}

export async function listScreenshots(options?: {
  query?: string;
  category?: CategoryName | "All";
  favoritesOnly?: boolean;
}): Promise<ScreenshotRow[]> {
  const db = await getDb();
  const q = (options?.query || "").trim();
  const category = options?.category;
  const favoritesOnly = options?.favoritesOnly;

  if (q) {
    // Use FTS5 prefix search for instant matching, with LIKE fallback for punctuation/numbers
    const tokens = q
      .replace(/['"*()]/g, " ")
      .split(/\s+/)
      .filter(Boolean)
      .map((t) => `${t}*`);
    const ftsQuery = tokens.join(" ");

    let rows: ScreenshotRow[] = [];
    if (ftsQuery) {
      try {
        rows = await db.getAllAsync<ScreenshotRow>(
          `SELECT s.* FROM screenshots s
           JOIN screenshots_fts f ON s.id = f.id
           WHERE screenshots_fts MATCH ?
           ORDER BY s.imported_at DESC`,
          [ftsQuery]
        );
      } catch {
        rows = [];
      }
    }

    if (rows.length === 0) {
      const like = `%${q}%`;
      rows = await db.getAllAsync<ScreenshotRow>(
        `SELECT * FROM screenshots
         WHERE extracted_text LIKE ? OR category LIKE ?
         ORDER BY imported_at DESC`,
        [like, like]
      );
    }

    return rows.filter((r) => {
      if (favoritesOnly && r.is_favorite !== 1) return false;
      if (category && category !== "All" && r.category !== category) return false;
      return true;
    });
  }

  const conditions: string[] = [];
  const params: any[] = [];
  if (favoritesOnly) {
    conditions.push("is_favorite = 1");
  }
  if (category && category !== "All") {
    conditions.push("category = ?");
    params.push(category);
  }
  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  return db.getAllAsync<ScreenshotRow>(
    `SELECT * FROM screenshots ${where} ORDER BY imported_at DESC`,
    params
  );
}

export async function getCollectionCounts(): Promise<CollectionCount[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ category: string; cnt: number }>(
    "SELECT category, COUNT(*) as cnt FROM screenshots GROUP BY category"
  );
  const map = new Map<string, number>();
  for (const r of rows) map.set(r.category, r.cnt);
  return CATEGORIES.map((name) => ({
    name,
    count: map.get(name) || 0,
  }));
}

export async function listFailedOrPendingScreenshots(): Promise<ScreenshotRow[]> {
  const db = await getDb();
  return db.getAllAsync<ScreenshotRow>(
    "SELECT * FROM screenshots WHERE processing_status IN ('failed', 'pending') ORDER BY imported_at DESC"
  );
}
