// =====================================================
//  Database — Applied jobs track karne ke liye
//  Same job per dobara apply nahi hoga
// =====================================================

const Database = require("better-sqlite3");
const path = require("path");
const fs = require("fs");

const DB_PATH = path.join(__dirname, "../../output/jobs.db");

// Ensure output dir exists
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

const db = new Database(DB_PATH);

// Tables create karo
db.exec(`
  CREATE TABLE IF NOT EXISTS applied_jobs (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    job_id      TEXT UNIQUE NOT NULL,
    title       TEXT,
    company     TEXT,
    location    TEXT,
    apply_type  TEXT,              -- 'easy_apply' | 'email' | 'both'
    cv_path     TEXT,
    status      TEXT DEFAULT 'applied',  -- 'applied' | 'failed' | 'skipped'
    error_msg   TEXT,
    applied_at  DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS job_queue (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    job_id      TEXT UNIQUE NOT NULL,
    title       TEXT,
    company     TEXT,
    location    TEXT,
    description TEXT,
    apply_url   TEXT,
    email       TEXT,
    easy_apply  INTEGER DEFAULT 0,  -- 1 = LinkedIn Easy Apply available
    fetched_at  DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

// ---- Helper Functions ----

/**
 * Check karo ke yeh job already apply ho gayi hai
 */
function isAlreadyApplied(jobId) {
  const row = db.prepare("SELECT id FROM applied_jobs WHERE job_id = ?").get(jobId);
  return !!row;
}

/**
 * Job ko applied mark karo
 */
function markApplied(jobData) {
  db.prepare(`
    INSERT OR IGNORE INTO applied_jobs (job_id, title, company, location, apply_type, cv_path, status)
    VALUES (?, ?, ?, ?, ?, ?, 'applied')
  `).run(jobData.jobId, jobData.title, jobData.company, jobData.location, jobData.applyType, jobData.cvPath);
}

/**
 * Job failure record karo
 */
function markFailed(jobId, errorMsg) {
  db.prepare(`
    INSERT OR IGNORE INTO applied_jobs (job_id, status, error_msg)
    VALUES (?, 'failed', ?)
    ON CONFLICT(job_id) DO UPDATE SET status='failed', error_msg=?
  `).run(jobId, errorMsg, errorMsg);
}

/**
 * Jobs ko queue mein add karo
 */
function addToQueue(jobs) {
  const insert = db.prepare(`
    INSERT OR IGNORE INTO job_queue (job_id, title, company, location, description, apply_url, email, easy_apply)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertMany = db.transaction((jobs) => {
    for (const job of jobs) {
      insert.run(job.jobId, job.title, job.company, job.location,
        job.description, job.applyUrl, job.email || null, job.easyApply ? 1 : 0);
    }
  });
  insertMany(jobs);
}

/**
 * Stats dekho
 */
function getStats() {
  return {
    total:   db.prepare("SELECT COUNT(*) as c FROM applied_jobs").get().c,
    success: db.prepare("SELECT COUNT(*) as c FROM applied_jobs WHERE status='applied'").get().c,
    failed:  db.prepare("SELECT COUNT(*) as c FROM applied_jobs WHERE status='failed'").get().c,
  };
}

module.exports = { isAlreadyApplied, markApplied, markFailed, addToQueue, getStats, db };
