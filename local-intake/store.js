import {DatabaseSync} from 'node:sqlite';
import {randomUUID} from 'node:crypto';
import {inquiry} from './fixture.js';

// Local fixture storage only. Each read starts with the server's reviewer ID.
export function openStore(filename) {
  const db = new DatabaseSync(filename);
  db.exec(`
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS inquiries (
      reviewer TEXT NOT NULL, id TEXT NOT NULL, subject TEXT NOT NULL,
      PRIMARY KEY (reviewer, id)
    );
    CREATE TABLE IF NOT EXISTS sources (
      reviewer TEXT NOT NULL, inquiry TEXT NOT NULL, id TEXT NOT NULL,
      title TEXT NOT NULL, content TEXT NOT NULL, fact TEXT NOT NULL,
      PRIMARY KEY (reviewer, inquiry, id),
      FOREIGN KEY (reviewer, inquiry) REFERENCES inquiries(reviewer, id)
    );
    CREATE TABLE IF NOT EXISTS reviews (
      reviewer TEXT NOT NULL, inquiry TEXT NOT NULL, item TEXT UNIQUE NOT NULL,
      summary TEXT NOT NULL, draft TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status = 'unsent'),
      PRIMARY KEY (reviewer, inquiry),
      FOREIGN KEY (reviewer, inquiry) REFERENCES inquiries(reviewer, id)
    );
  `);
  function transaction(fn) {
    db.exec('BEGIN IMMEDIATE');
    try {
      const result = fn();
      db.exec('COMMIT');
      return result;
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }

  const owner = 'reviewer';
  const assigned = db.prepare('SELECT id, subject FROM inquiries WHERE reviewer = ? AND id = ?');
  const sources = db.prepare('SELECT id, title, fact FROM sources WHERE reviewer = ? AND inquiry = ? ORDER BY rowid');
  const read = db.prepare('SELECT title, content FROM sources WHERE reviewer = ? AND inquiry = ? AND id = ?');
  const queued = db.prepare('SELECT item, summary, draft, status FROM reviews WHERE reviewer = ? AND inquiry = ?');

  // Seed only the initial source material, never a queue entry or saved draft.
  transaction(() => {
    if (assigned.get(owner, inquiry.id)) return;
    db.prepare('INSERT INTO inquiries VALUES (?,?,?)').run(owner, inquiry.id, inquiry.subject);
    const insert = db.prepare('INSERT INTO sources VALUES (?,?,?,?,?,?)');
    for (const source of inquiry.sources) {
      insert.run(owner, inquiry.id, source.id, source.title, source.text, source.fact);
    }
  });

  function get(reviewer) {
    const record = assigned.get(reviewer, inquiry.id);
    if (!record) return null;
    const review = queued.get(reviewer, record.id);
    if (review) review.summary = JSON.parse(review.summary);
    return {...record, sources: sources.all(reviewer, record.id).map(({id,title}) => ({id,title})), review};
  }

  function prepare(reviewer) {
    return transaction(() => {
      const record = get(reviewer);
      if (!record || record.review) return record;
      const summary = sources.all(reviewer, record.id);
      if (summary.length !== inquiry.sources.length || !inquiry.sources.every(s => summary.some(row => row.id === s.id))) {
        throw new Error('Incomplete source set');
      }
      db.prepare("INSERT INTO reviews VALUES (?,?,?,?,?,'unsent')")
        .run(reviewer, record.id, randomUUID(), JSON.stringify(summary), inquiry.draft);
      return get(reviewer);
    });
  }

  return {
    get, prepare,
    source: (reviewer, id) => read.get(reviewer, inquiry.id, id),
    close: () => db.close()
  };
}
