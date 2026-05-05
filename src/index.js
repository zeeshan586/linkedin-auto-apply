// =====================================================
//  Main Orchestrator — LinkedIn Auto Apply System
//  Node.js | React | Next.js | Flutter | TypeScript
// =====================================================

require("dotenv").config();
const cron   = require("node-cron");
const logger = require("./utils/logger");
const { scrapeLinkedInJobs }  = require("./scraper/linkedinScraper");
const { generateCV }          = require("./cv/cvGenerator");
const { applyViaEasyApply }   = require("./apply/easyApply");
const { applyViaEmail }       = require("./apply/emailApply");
const { markApplied, markFailed, addToQueue, getStats, isAlreadyApplied } = require("./db/database");

const delay = (ms) => new Promise(r => setTimeout(r, ms + Math.random() * 1000));

// =====================================================
//  Main Run Function
// =====================================================
async function run() {
  logger.divider();
  logger.job("🚀 LinkedIn Auto Apply System — Starting Run");
  logger.divider();

  try {
    // ---- Step 1: Jobs Scrape karo ----
    logger.info("📡 LinkedIn se jobs scrape ho rahi hain...");
    const jobs = await scrapeLinkedInJobs();

    if (!jobs.length) {
      logger.warn("Koi nai job nahi mili is run mein.");
      return;
    }

    // Jobs ko queue mein add karo
    addToQueue(jobs);
    logger.info(`\n💼 ${jobs.length} jobs processing ke liye ready...\n`);

    let applied = 0, failed = 0, skipped = 0;

    // ---- Step 2: Har job pe kaam karo ----
    for (const job of jobs) {
      if (isAlreadyApplied(job.jobId)) {
        skipped++;
        continue;
      }

      logger.job(`📌 ${job.title} @ ${job.company}`);
      logger.info(`   📍 Location: ${job.location}`);
      logger.info(`   🔗 Easy Apply: ${job.easyApply ? "✓" : "✗"} | Email: ${job.email || "N/A"}`);

      let cvPath     = null;
      let coverNote  = "";
      let easyOk     = false;
      let emailOk    = false;
      let applyType  = "";

      try {
        // ---- Step 2a: AI-Tailored CV banao ----
        logger.info("   🤖 CV generate ho raha hai...");
        const result = await generateCV(job);
        cvPath    = result.cvPath;
        coverNote = result.coverNote;

        // ---- Step 2b: LinkedIn Easy Apply ----
        if (job.easyApply) {
          logger.info("   🖱 Easy Apply try kar raha hai...");
          easyOk = await applyViaEasyApply(job, cvPath);
          if (easyOk) applyType = "easy_apply";
          await delay(3000);
        }

        // ---- Step 2c: Email Apply ----
        if (job.email) {
          logger.info(`   📧 Email apply: ${job.email}`);
          emailOk = await applyViaEmail(job, cvPath, coverNote);
          if (emailOk) applyType = applyType ? "both" : "email";
          await delay(2000);
        }

        if (easyOk || emailOk) {
          markApplied({ jobId: job.jobId, title: job.title, company: job.company, location: job.location, applyType, cvPath });
          applied++;
          logger.success(`   ✅ Applied! (${applyType})`);
        } else if (!job.easyApply && !job.email) {
          logger.warn("   ⚠ Koi apply method nahi mila (na Easy Apply, na Email)");
          markFailed(job.jobId, "No apply method available");
          skipped++;
        } else {
          markFailed(job.jobId, "Apply attempt failed");
          failed++;
        }

      } catch (err) {
        logger.error(`   ❌ Error: ${err.message}`);
        markFailed(job.jobId, err.message);
        failed++;
      }

      logger.divider();
      await delay(parseInt(process.env.APPLY_DELAY_MS || "5000"));
    }

    // ---- Summary ----
    const stats = getStats();
    logger.divider();
    logger.job("📊 Run Complete — Summary");
    logger.success(`✅ Applied this run: ${applied}`);
    logger.warn(`⏭  Skipped (already applied): ${skipped}`);
    logger.error(`❌ Failed: ${failed}`);
    logger.info(`📈 Total all-time: ${stats.total} applied, ${stats.failed} failed`);
    logger.divider();

  } catch (err) {
    logger.error(`Run failed: ${err.message}`);
    console.error(err);
  }
}

// =====================================================
//  Entry Point
// =====================================================

const runNow = process.argv.includes("--now");

if (runNow) {
  // Fauran run karo
  logger.info("▶ Manual run (--now flag)");
  run();
} else {
  // Cron ke sath run karo
  const schedule = process.env.CRON_SCHEDULE || "0 */3 * * *";
  logger.info(`⏰ Scheduler active: "${schedule}" (har 3 ghante)`);
  logger.info('   Abhi bhi run karne ke liye: node src/index.js --now\n');

  // Pehli baar fauran bhi run karo
  run();

  // Phir schedule pe
  cron.schedule(schedule, () => {
    logger.info(`\n⏰ Scheduled run shuru ho raha hai...`);
    run();
  });
}
