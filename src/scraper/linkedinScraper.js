// =====================================================
//  LinkedIn Job Scraper
//  Jobs dhundho, details extract karo, email nikalo
// =====================================================

require("dotenv").config();
const puppeteerExtra = require("puppeteer-extra");
const StealthPlugin   = require("puppeteer-extra-plugin-stealth");
const fs = require("fs");
const path = require("path");
const logger = require("../utils/logger");
const { isAlreadyApplied } = require("../db/database");

puppeteerExtra.use(StealthPlugin());

const COOKIES_PATH = path.join(__dirname, "../../output/linkedin-cookies.json");

// ---- Delay helper (human-like) ----
const delay = (ms) => new Promise(r => setTimeout(r, ms + Math.random() * 1000));

// ---- Browser launch ----
async function launchBrowser() {
  return puppeteerExtra.launch({
    headless: process.env.RUN_HEADLESS !== "false",
    args: [
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--disable-blink-features=AutomationControlled",
      "--window-size=1280,800",
    ],
    defaultViewport: { width: 1280, height: 800 },
  });
}

// ---- Load saved cookies ----
async function loadCookies(page) {
  if (!fs.existsSync(COOKIES_PATH)) {
    throw new Error("Cookies nahi mili! Pehle: npm run login");
  }
  const cookies = JSON.parse(fs.readFileSync(COOKIES_PATH, "utf-8"));
  await page.setCookie(...cookies);
}

// ---- Build LinkedIn job search URL ----
function buildSearchUrl(keyword, page = 0) {
  const params = new URLSearchParams({
    keywords:        keyword,
    location:        process.env.JOB_LOCATION || "Pakistan",
    f_TPR:           "r86400",          // Last 24 hours
    f_LF:            "f_AL",            // Easy Apply filter (comment out to remove)
    start:           String(page * 25),
    sortBy:          "DD",              // Most recent
  });

  // Experience level
  const expMap = { internship: "1", entry: "2", associate: "3", senior: "4", director: "5" };
  const expLevel = process.env.EXPERIENCE_LEVEL;
  if (expLevel && expMap[expLevel]) params.append("f_E", expMap[expLevel]);

  // Job type
  const typeMap = { "full-time": "F", "part-time": "P", "contract": "C", "internship": "I" };
  const jobType = process.env.JOB_TYPE;
  if (jobType && typeMap[jobType]) params.append("f_JT", typeMap[jobType]);

  return `https://www.linkedin.com/jobs/search/?${params.toString()}`;
}

// ---- Extract email from text ----
function extractEmail(text) {
  const match = text.match(/[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}/);
  return match ? match[0] : null;
}

// ---- Scrape job listings for one keyword ----
async function scrapeJobsForKeyword(page, keyword) {
  const jobs = [];
  const maxJobs = parseInt(process.env.MAX_JOBS_PER_RUN || "20");

  logger.info(`🔍 Searching: "${keyword}"`);
  const url = buildSearchUrl(keyword);
  await page.goto(url, { waitUntil: "networkidle2", timeout: 30000 });
  await delay(2000);

  // Job cards extract karo
  const jobCards = await page.evaluate(() => {
    const cards = document.querySelectorAll(".job-card-container, .jobs-search-results__list-item");
    return Array.from(cards).slice(0, 25).map(card => {
      const link = card.querySelector("a.job-card-container__link, a[href*='/jobs/view/']");
      const title = card.querySelector(".job-card-list__title, .job-card-container__link");
      const company = card.querySelector(".job-card-container__primary-description, .artdeco-entity-lockup__subtitle");
      const location = card.querySelector(".job-card-container__metadata-item");
      const jobId = link?.href?.match(/\/jobs\/view\/(\d+)/)?.[1];

      return {
        jobId:   jobId || null,
        title:   title?.innerText?.trim() || "Unknown Title",
        company: company?.innerText?.trim() || "Unknown Company",
        location: location?.innerText?.trim() || "",
        applyUrl: link?.href || null,
      };
    }).filter(j => j.jobId && j.applyUrl);
  });

  logger.info(`📋 ${jobCards.length} jobs mile "${keyword}" ke liye`);

  // Har job ka detail page visit karo
  for (const job of jobCards) {
    if (jobs.length >= maxJobs) break;
    if (isAlreadyApplied(job.jobId)) {
      logger.warn(`⏭ Skip (already applied): ${job.title} @ ${job.company}`);
      continue;
    }

    try {
      await page.goto(job.applyUrl, { waitUntil: "networkidle2", timeout: 20000 });
      await delay(1500);

      const details = await page.evaluate(() => {
        const desc = document.querySelector(".jobs-description__content, .jobs-description-content__text");
        const easyApplyBtn = document.querySelector(".jobs-apply-button--top-card");
        const easyApply = easyApplyBtn?.innerText?.includes("Easy Apply") || false;

        return {
          description: desc?.innerText?.trim() || "",
          easyApply,
        };
      });

      const email = extractEmail(details.description);

      jobs.push({
        ...job,
        description: details.description,
        easyApply:   details.easyApply,
        email,
        keyword,
      });

      logger.info(`  📄 ${job.title} @ ${job.company} | Easy Apply: ${details.easyApply} | Email: ${email || "N/A"}`);
      await delay(parseInt(process.env.APPLY_DELAY_MS || "3000"));

    } catch (err) {
      logger.warn(`  ⚠ Job detail load nahi hua: ${job.title} — ${err.message}`);
    }
  }

  return jobs;
}

// ---- Main Scraper Function ----
async function scrapeLinkedInJobs() {
  const browser = await launchBrowser();
  const page = await browser.newPage();

  await page.setUserAgent(
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
  );

  try {
    await loadCookies(page);
    await page.goto("https://www.linkedin.com/feed", { waitUntil: "networkidle2" });
    await delay(2000);

    // Check login status
    const isLoggedIn = await page.evaluate(() =>
      document.querySelector(".global-nav__primary-link") !== null
    );
    if (!isLoggedIn) throw new Error("LinkedIn session expire ho gayi. Dobara: npm run login");

    const keywords = (process.env.JOB_KEYWORDS || "Node.js,React,Next.js").split(",").map(k => k.trim());
    let allJobs = [];

    for (const keyword of keywords) {
      const jobs = await scrapeJobsForKeyword(page, keyword);
      allJobs.push(...jobs);
      await delay(3000);
    }

    // Duplicates remove karo (same jobId)
    const uniqueJobs = [...new Map(allJobs.map(j => [j.jobId, j])).values()];
    logger.success(`\n📊 Total unique jobs mili: ${uniqueJobs.length}`);

    await browser.close();
    return uniqueJobs;

  } catch (err) {
    await browser.close();
    throw err;
  }
}

module.exports = { scrapeLinkedInJobs };
