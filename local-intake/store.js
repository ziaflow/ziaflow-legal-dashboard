import {DatabaseSync} from 'node:sqlite';
import {randomUUID, createHash} from 'node:crypto';
import {inquiry} from './fixture.js';

// Local fixture storage only. Each read starts with the server's reviewer ID.
export function openStore(filename) {
  const db = new DatabaseSync(filename);
  db.exec(`
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS packet_reviews (
      item TEXT PRIMARY KEY, revision INTEGER NOT NULL DEFAULT 1,
      authority TEXT NOT NULL DEFAULT 'DEMO-RULE-1', approved TEXT
    );
    CREATE TABLE IF NOT EXISTS reviewer_revocations (reviewer TEXT PRIMARY KEY);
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
    CREATE TRIGGER IF NOT EXISTS invalidate_source_update AFTER UPDATE ON sources
    BEGIN UPDATE packet_reviews SET revision=revision+1, approved=NULL
      WHERE item IN (SELECT item FROM reviews WHERE reviewer=OLD.reviewer AND inquiry=OLD.inquiry);
    END;
    CREATE TRIGGER IF NOT EXISTS invalidate_source_delete AFTER DELETE ON sources
    BEGIN UPDATE packet_reviews SET revision=revision+1, approved=NULL
      WHERE item IN (SELECT item FROM reviews WHERE reviewer=OLD.reviewer AND inquiry=OLD.inquiry);
    END;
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
    if (db.prepare('SELECT 1 FROM reviewer_revocations WHERE reviewer=?').get(reviewer)) return null;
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

  // Fixed demo authorities and evidence. Only the enumerated draft is supported.
  const authorities = new Map([
    ['DEMO-RULE-1', ['2025-01-01','2025-12-31']],
    ['DEMO-RULE-OLD', ['2024-01-01','2024-12-31']]
  ]);
  function packet(reviewer, action, input) {
    return transaction(() => {
      const record = get(reviewer);
      if (!record?.review) return null;
      const {item} = record.review;
      db.prepare('INSERT OR IGNORE INTO packet_reviews(item) VALUES (?)').run(item);
      const state = db.prepare('SELECT * FROM packet_reviews WHERE item=?').get(item);
      if (action === 'edit') {
        if (input.revision !== state.revision) return {blocked:'Draft revision changed. Reopen the review.'};
        if (typeof input.draft !== 'string' || typeof input.authority !== 'string') return {blocked:'Invalid edit.'};
        db.prepare('UPDATE reviews SET draft=? WHERE item=?').run(input.draft,item);
        db.prepare('UPDATE packet_reviews SET authority=?,revision=revision+1,approved=NULL WHERE item=?').run(input.authority,item);
        return {saved:true};
      }
      const evidence = [];
      const reasons = [];
      for (const ref of inquiry.sources) {
        const current = read.get(reviewer,record.id,ref.id);
        const claim = record.review.summary.find(row=>row.id===ref.id);
        if (!current) reasons.push('Inaccessible exhibit: '+ref.id);
        else if (current.content !== ref.text || current.title !== ref.title) reasons.push('Conflicting exhibit: '+ref.id);
        else if (claim?.fact !== ref.fact || claim.title !== ref.title) reasons.push('Unsupported claim or missing pinpoint: '+ref.id);
        else evidence.push({id:ref.id,...current,fact:claim.fact});
      }
      if (record.review.summary.length !== inquiry.sources.length || record.review.draft !== inquiry.draft) reasons.push('Draft contains unsupported or unreviewed material.');
      const dates = authorities.get(state.authority);
      if (!dates) reasons.push('Missing synthetic authority.');
      else if ('2025-10-14' < dates[0] || '2025-10-14' > dates[1]) reasons.push('Authority outside incident date.');
      const body = JSON.stringify({watermark:'INTERNAL ONLY · SYNTHETIC · UNSENT',item,revision:state.revision,
        draft:record.review.draft,authority:state.authority,authorityDates:dates,evidence},null,2);
      const fingerprint = createHash('sha256').update(body).digest('hex');
      if (action === 'inspect') return {revision:state.revision,authority:state.authority,fingerprint,reasons,approved:state.approved===fingerprint};
      if (reasons.length) return {blocked:reasons.join(' ')};
      if (input.fingerprint !== fingerprint) return {blocked:'Reviewed revision changed.'};
      if (action === 'approve') {
        db.prepare('UPDATE packet_reviews SET approved=? WHERE item=?').run(fingerprint,item);
        return {approved:true};
      }
      return state.approved===fingerprint ? {body} : {blocked:'Approve this revision before export.'};
    });
  }
  return {
    get, prepare, packet,
    source: (reviewer, id) => get(reviewer) && read.get(reviewer, inquiry.id, id),
    close: () => db.close()
  };
}
