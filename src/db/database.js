const fs = require("fs");
const path = require("path");

const DB_PATH = path.join(__dirname, "../../output/jobs.json");
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

function loadDB() {
  if (!fs.existsSync(DB_PATH)) return { applied: {}, failed: {} };
  try { return JSON.parse(fs.readFileSync(DB_PATH, "utf-8")); }
  catch { return { applied: {}, failed: {} }; }
}

function saveDB(db) {
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), "utf-8");
}

function isAlreadyApplied(jobId) {
  return !!loadDB().applied[jobId];
}

function markApplied(jobData) {
  const db = loadDB();
  db.applied[jobData.jobId] = {
    title: jobData.title,
    company: jobData.company,
    location: jobData.location,
    applyType: jobData.applyType,
    cvPath: jobData.cvPath,
    appliedAt: new Date().toISOString(),
  };
  saveDB(db);
}

function markFailed(jobId, errorMsg) {
  const db = loadDB();
  db.failed[jobId] = { error: errorMsg, failedAt: new Date().toISOString() };
  saveDB(db);
}

function addToQueue(jobs) { }

function getStats() {
  const db = loadDB();
  return {
    total: Object.keys(db.applied).length + Object.keys(db.failed).length,
    success: Object.keys(db.applied).length,
    failed: Object.keys(db.failed).length,
  };
}

module.exports = { isAlreadyApplied, markApplied, markFailed, addToQueue, getStats };