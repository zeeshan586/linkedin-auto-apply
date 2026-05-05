// =====================================================
//  Logger — Console + File dono mein log karta hai
// =====================================================

const fs = require("fs");
const path = require("path");

const LOG_FILE = process.env.LOG_FILE || "./output/logs/activity.log";
fs.mkdirSync(path.dirname(path.resolve(LOG_FILE)), { recursive: true });

let chalk;
try { chalk = require("chalk"); } catch { chalk = { green: s=>s, red: s=>s, yellow: s=>s, blue: s=>s, gray: s=>s, bold: { white: s=>s } }; }

function timestamp() {
  return new Date().toLocaleString("en-PK", { timeZone: "Asia/Karachi" });
}

function writeToFile(level, msg) {
  const line = `[${timestamp()}] [${level}] ${msg}\n`;
  fs.appendFileSync(LOG_FILE, line);
}

const logger = {
  info:    (msg) => { console.log(chalk.blue(`ℹ [${timestamp()}] ${msg}`));    writeToFile("INFO",    msg); },
  success: (msg) => { console.log(chalk.green(`✅ [${timestamp()}] ${msg}`));  writeToFile("SUCCESS", msg); },
  warn:    (msg) => { console.log(chalk.yellow(`⚠ [${timestamp()}] ${msg}`));  writeToFile("WARN",    msg); },
  error:   (msg) => { console.log(chalk.red(`❌ [${timestamp()}] ${msg}`));    writeToFile("ERROR",   msg); },
  job:     (msg) => { console.log(chalk.bold.white(`\n💼 ${msg}`));            writeToFile("JOB",     msg); },
  divider: ()    => { console.log(chalk.gray("─".repeat(60)));                 },
};

module.exports = logger;
