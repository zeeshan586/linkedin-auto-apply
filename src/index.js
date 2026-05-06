const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "../.env") });

const cron = require("node-cron");
const logger = require("./utils/logger");
const { scrapeLinkedInJobs } = require("./scraper/linkedinScraper");
const { generateCV } = require("./cv/cvGenerator");
const { applyViaEasyApply } = require("./apply/easyApply");
const { applyViaEmail } = require("./apply/emailApply");
const { markApplied, markFailed, addToQueue, getStats, isAlreadyApplied } = require("./db/database");

const delay = (ms) => new Promise(r => setTimeout(r, ms + Math.random() * 1000));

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
      logger.info(`   EasyApply: ${job.easyApply ? "✓" : "✗"} | Email: ${job.email || "N/A"}`);

      let cvPath = "", coverNote = "", easyOk = false, emailOk = false, applyType = "";

      try {
        logger.info("   🤖 CV generate ho raha hai...");
        const result = await generateCV(job);
        cvPath = result.cvPath;
        coverNote = result.coverNote;

        if (job.easyApply) {
          easyOk = await applyViaEasyApply(job, cvPath);
          if (easyOk) applyType = "easy_apply";
          await delay(3000);
        }

        if (job.email) {
          emailOk = await applyViaEmail(job, cvPath, coverNote);
          if (emailOk) applyType = applyType ? "both" : "email";
          await delay(2000);
        }

        if (easyOk || emailOk) {
          markApplied({ jobId: job.jobId, title: job.title, company: job.company, location: job.location, applyType, cvPath });
          applied++;
          logger.success(`   ✅ Applied! (${applyType})`);
        } else {
          markFailed(job.jobId, "No apply method succeeded");
          failed++;
        }

      } catch (err) {
        logger.error(`   ❌ ${err.message}`);
        markFailed(job.jobId, err.message);
        failed++;
      }

      logger.divider();
      await delay(parseInt(process.env.APPLY_DELAY_MS || "5000"));
    }

    const stats = getStats();
    logger.divider();
    logger.job("📊 Run Complete");
    logger.success(`✅ Applied: ${applied}`);
    logger.warn(`⏭ Skipped: ${skipped}`);
    logger.error(`❌ Failed: ${failed}`);
    logger.info(`📈 Total all-time: ${stats.success} applied`);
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
  run(); // pehli baar fauran
  cron.schedule(schedule, () => {
    logger.info("⏰ Scheduled run...");
    run();
  });
}