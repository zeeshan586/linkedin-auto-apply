const fs = require("fs");
const path = require("path");

const LOG_FILE = process.env.LOG_FILE || "./output/logs/activity.log";
fs.mkdirSync(path.dirname(path.resolve(LOG_FILE)), { recursive: true });

function timestamp() {
  return new Date().toLocaleString("en-PK", { timeZone: "Asia/Karachi" });
}

function writeToFile(level, msg) {
  try {
    fs.appendFileSync(LOG_FILE, `[${timestamp()}] [${level}] ${msg}\n`);
  } catch { }
}

const logger = {
  info: (msg) => { console.log(`ℹ [${timestamp()}] ${msg}`); writeToFile("INFO", msg); },
  success: (msg) => { console.log(`✅ [${timestamp()}] ${msg}`); writeToFile("SUCCESS", msg); },
  warn: (msg) => { console.log(`⚠ [${timestamp()}] ${msg}`); writeToFile("WARN", msg); },
  error: (msg) => { console.log(`❌ [${timestamp()}] ${msg}`); writeToFile("ERROR", msg); },
  job: (msg) => { console.log(`\n💼 ${msg}`); writeToFile("JOB", msg); },
  divider: () => { console.log("─".repeat(60)); },
};

module.exports = logger;