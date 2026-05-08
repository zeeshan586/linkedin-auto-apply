const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "../.env") });

const fs = require("fs");
const cron = require("node-cron");
const logger = require("./utils/logger");
const { scrapeLinkedInJobs } = require("./scraper/linkedinScraper");
const { generateCV } = require("./cv/cvGenerator");
const { applyViaEasyApply } = require("./apply/easyApply");
const { applyViaEmail } = require("./apply/emailApply");
const { markApplied, markFailed, addToQueue, getStats, isAlreadyApplied } = require("./db/database");

const delay = (ms) => new Promise(r => setTimeout(r, ms + Math.random() * 1000));

// External jobs log file
const EXTERNAL_LOG = path.resolve("./output/logs/external_apply.log");
fs.mkdirSync(path.dirname(EXTERNAL_LOG), { recursive: true });

async function run() {
  logger.divider();
  logger.job("🚀 LinkedIn Auto Apply System — Starting");
  logger.divider();

  try {
    logger.info("📡 Jobs scrape ho rahi hain...");
    const jobs = await scrapeLinkedInJobs();

    if (!jobs.length) { logger.warn("Koi nai job nahi mili."); return; }

    addToQueue(jobs);
    logger.info(`\n💼 ${jobs.length} jobs processing...\n`);

    let applied = 0, failed = 0, skipped = 0;

    for (const job of jobs) {
      if (isAlreadyApplied(job.jobId)) { skipped++; continue; }

      logger.job(`📌 ${job.title} @ ${job.company}`);
      logger.info(`   📍 ${job.location}`);
      logger.info(`   EasyApply: ${job.easyApply ? "✓" : "✗"} | Email: ${job.email || "N/A"} | URL: ${job.applyUrl}`);

      let cvPath = "", coverNote = "", easyOk = false, emailOk = false, externalOk = false, applyType = "";

      try {
        // ── Step 1: CV Generate ──
        logger.info("   🤖 CV generate ho raha hai...");
        const result = await generateCV(job);
        cvPath = result.cvPath;
        coverNote = result.coverNote;

        // ── Step 2: LinkedIn Easy Apply ──
        if (job.easyApply) {
          logger.info("   🖱 Easy Apply try kar raha hai...");
          easyOk = await applyViaEasyApply(job, cvPath);
          if (easyOk) applyType = "easy_apply";
          await delay(3000);
        }

        // ── Step 3: Email Apply ──
        if (job.email) {
          logger.info(`   📧 Email apply: ${job.email}`);
          emailOk = await applyViaEmail(job, cvPath, coverNote);
          if (emailOk) applyType = applyType ? applyType + "+email" : "email";
          await delay(2000);
        }

        // ── Step 4: External Link (Easy Apply nahi, Email nahi) ──
        if (!job.easyApply && !job.email && job.applyUrl) {
          logger.info(`   🌐 External apply link save ho raha hai...`);
          const logLine = `[${new Date().toISOString()}] | ${job.title} | ${job.company} | ${job.location} | ${job.applyUrl}\n`;
          fs.appendFileSync(EXTERNAL_LOG, logLine);
          externalOk = true;
          applyType = "external_link";
          logger.success(`   📋 External link saved: ${job.applyUrl}`);
        }

        // ── Step 5: Mark Result ──
        if (easyOk || emailOk || externalOk) {
          markApplied({
            jobId: job.jobId,
            title: job.title,
            company: job.company,
            location: job.location,
            applyType,
            cvPath,
          });
          applied++;
          logger.success(`   ✅ Done! (${applyType})`);
        } else {
          markFailed(job.jobId, "No apply method succeeded");
          failed++;
          logger.warn(`   ⚠ Apply nahi hua: ${job.title}`);
        }

      } catch (err) {
        logger.error(`   ❌ ${err.message}`);
        markFailed(job.jobId, err.message);
        failed++;
      }

      logger.divider();
      await delay(parseInt(process.env.APPLY_DELAY_MS || "5000"));
    }

    // ── Summary ──
    const stats = getStats();
    logger.divider();
    logger.job("📊 Run Complete");
    logger.success(`✅ Applied this run: ${applied}`);
    logger.warn(`⏭  Skipped (already done): ${skipped}`);
    logger.error(`❌ Failed: ${failed}`);
    logger.info(`📈 All-time total: ${stats.success} applied`);
    logger.info(`📁 External links: ${EXTERNAL_LOG}`);
    logger.divider();

  } catch (err) {
    logger.error(`Run failed: ${err.message}`);
    console.error(err);
  }
}

if (process.argv.includes("--now")) {
  logger.info("▶ Manual run");
  run();
} else {
  const schedule = process.env.CRON_SCHEDULE || "0 */3 * * *";
  logger.info(`⏰ Scheduler: "${schedule}"`);
  run();
  cron.schedule(schedule, () => {
    logger.info("⏰ Scheduled run...");
    run();
  });
}