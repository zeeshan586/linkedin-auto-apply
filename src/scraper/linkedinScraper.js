const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "../../.env") });

const puppeteerExtra = require("puppeteer-extra");
const StealthPlugin = require("puppeteer-extra-plugin-stealth");
const fs = require("fs");
const os = require("os");
const logger = require("../utils/logger");
const { isAlreadyApplied } = require("../db/database");

puppeteerExtra.use(StealthPlugin());

const COOKIES_PATH = path.join(__dirname, "../../output/linkedin-cookies.json");
const delay = (ms) => new Promise(r => setTimeout(r, ms + Math.random() * 1000));

async function isJobRelevant(job) {
  try {
    const GEMINI_KEY = process.env.ANTHROPIC_API_KEY;
    if (!GEMINI_KEY) return true;

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: `You are a job relevance checker.

CANDIDATE SKILLS: Flutter, Dart, React Native, React.js, Next.js, TypeScript, JavaScript, Node.js, Firebase, Firestore, iOS, SwiftUI, Full Stack Web, Mobile Development, Fintech, AI Tools, LLM Integration, Chatbot Development

JOB TITLE: "${job.title}"
JOB COMPANY: "${job.company}"
JOB DESCRIPTION (first 500 chars): "${(job.description || "").slice(0, 500)}"

Question: Is this job relevant for this candidate?

- YES if job requires any of: Flutter, Dart, React, React Native, Next.js, Node.js, TypeScript, JavaScript, Full Stack, Frontend, MERN, Mobile Developer, Web Developer, Fintech Developer, Software Engineer (web/mobile), Firebase, Firestore, iOS, Swift, SwiftUI, AI Tools, LLM, Chatbot Developer, App Developer, Cross-platform Developer

- NO if job is mainly about: QA, Quality Assurance, DevOps, Blockchain, Solidity, Python only, Django, Ruby, PHP, Java Backend, Data Science, Data Analyst, ML Engineer, Prompt Engineer, SEO, HR, Sales, Marketing, Intern, Internship, Embedded Systems, UI/UX Designer only, Manager, Admin, Scrum Master, DevRel, Bioinformatics, Game Developer, Network Engineer, System Admin, Cloud Engineer, Cyber Security

Reply with ONLY one word: YES or NO`
            }]
          }],
          generationConfig: { temperature: 0, maxOutputTokens: 5 },
        }),
      }
    );

    const data = await res.json();
    const answer = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim()?.toUpperCase();
    logger.info(`  🤖 AI result: ${answer} — ${job.title}`);
    return answer === "YES";

  } catch (err) {
    logger.warn(`AI check failed — default allow: ${err.message}`);
    return true;
  }
}

function getChromePath() {
  const user = os.userInfo().username;
  const paths = [
    `C:\\Users\\${user}\\.cache\\puppeteer\\chrome\\win64-121.0.6167.85\\chrome-win64\\chrome.exe`,
    `C:\\Users\\${user}\\.cache\\puppeteer\\chrome\\win64-120.0.6099.109\\chrome-win64\\chrome.exe`,
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    `C:\\Users\\${user}\\AppData\\Local\\Google\\Chrome\\Application\\chrome.exe`,
    "/usr/bin/chromium-browser",
    "/usr/bin/chromium",
    "/usr/bin/google-chrome",
  ];
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  for (const p of paths) { if (fs.existsSync(p)) return p; }
  return null;
}

async function launchBrowser() {
  const cp = getChromePath();
  if (cp) logger.info(`Chrome: ${cp}`);
  const opts = {
    headless: process.env.RUN_HEADLESS !== "false",
    args: [
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--disable-blink-features=AutomationControlled",
      "--disable-dev-shm-usage",
      "--window-size=1280,800",
    ],
    defaultViewport: { width: 1280, height: 800 },
  };
  if (cp) opts.executablePath = cp;
  return puppeteerExtra.launch(opts);
}

async function loadCookies(page) {
  // Railway pe env variable se cookies load karo
  if (process.env.LINKEDIN_COOKIES) {
    const cookies = JSON.parse(process.env.LINKEDIN_COOKIES);
    await page.setCookie(...cookies);
    return;
  }
  if (!fs.existsSync(COOKIES_PATH)) {
    throw new Error("Cookies nahi mili! Pehle: npm run login");
  }
  const cookies = JSON.parse(fs.readFileSync(COOKIES_PATH, "utf-8"));
  await page.setCookie(...cookies);
}

function buildSearchUrl(keyword) {
  const params = new URLSearchParams({
    keywords: keyword,
    // location: process.env.JOB_LOCATION || "Pakistan",
    f_TPR: "r86400",
    // f_LF: "f_AL",       // ← Sirf Easy Apply jobs
    start: "0",
    sortBy: "DD",
    f_JT: "F,P,C",   // Full-time, Part-time, Contract (internship nahi)
    f_WT: "1,2,3",
  });
  if (process.env.JOB_LOCATION) {
    params.append("location", process.env.JOB_LOCATION);
  }
  return `https://www.linkedin.com/jobs/search/?${params.toString()}`;
}

function extractEmail(text) {
  const match = text.match(/[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}/);
  return match ? match[0] : null;
}

async function scrapeJobsForKeyword(page, keyword) {
  const jobs = [];
  const maxJobs = parseInt(process.env.MAX_JOBS_PER_RUN || "20");

  logger.info(`🔍 Searching: "${keyword}"`);
  await page.goto(buildSearchUrl(keyword), { waitUntil: "domcontentloaded", timeout: 60000 });
  const currentUrl = page.url();
  if (currentUrl.includes("/login") || currentUrl.includes("/authwall") || currentUrl.includes("/checkpoint")) {
    throw new Error("LinkedIn session invalid or login required. Run npm run login again.");
  }
  await page.waitForSelector(".job-card-container, .jobs-search-results__list-item", { timeout: 20000 }).catch(() => { });
  await delay(2000);

  const jobCards = await page.evaluate(() => {
    const cards = document.querySelectorAll(".job-card-container, .jobs-search-results__list-item");
    return Array.from(cards).slice(0, 25).map(card => {
      const link = card.querySelector("a.job-card-container__link, a[href*='/jobs/view/']");
      const title = card.querySelector(".job-card-list__title, .job-card-container__link");
      const company = card.querySelector(".job-card-container__primary-description, .artdeco-entity-lockup__subtitle");
      const location = card.querySelector(".job-card-container__metadata-item");
      const jobId = link?.href?.match(/\/jobs\/view\/(\d+)/)?.[1];
      return {
        jobId: jobId || null,
        title: title?.innerText?.trim() || "Unknown",
        company: company?.innerText?.trim() || "Unknown",
        location: location?.innerText?.trim() || "",
        applyUrl: link?.href || null,
      };
    }).filter(j => j.jobId && j.applyUrl);
  });

  logger.info(`📋 ${jobCards.length} jobs mile`);

  for (const job of jobCards) {
    if (jobs.length >= maxJobs) break;
    try {
      await page.goto(job.applyUrl, { waitUntil: "domcontentloaded", timeout: 60000 });
      await delay(1500);
      const details = await page.evaluate(() => {
        const desc = document.querySelector(".jobs-description__content, .jobs-description-content__text");
        const btn = document.querySelector(".jobs-apply-button--top-card");
        return {
          description: desc?.innerText?.trim() || "",
          easyApply: btn?.innerText?.includes("Easy Apply") || false,
        };
      });
      const email = extractEmail(details.description);
      const relevant = await isJobRelevant({ ...job, ...details });
      if (!relevant) {
        logger.warn(`⏭ AI ne skip kiya: ${job.title} @ ${job.company}`);
        continue;
      }
      logger.success(`  ✅ AI ne approve kiya: ${job.title}`);
      jobs.push({ ...job, ...details, email, keyword });
      logger.info(`  📄 ${job.title} @ ${job.company} | EasyApply:${details.easyApply} | Email:${email || "N/A"}`);
      await delay(parseInt(process.env.APPLY_DELAY_MS || "3000"));
    } catch (err) {
      logger.warn(`  ⚠ Skip: ${job.title} — ${err.message}`);
    }
  }
  return jobs;
}

async function scrapeLinkedInJobs() {
  const browser = await launchBrowser();
  const page = await browser.newPage();
  await page.setUserAgent("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36");

  // Timeout badha do
  page.setDefaultNavigationTimeout(60000);
  page.setDefaultTimeout(60000);

  try {
    await loadCookies(page);

    // Feed ki jagah seedha jobs page pe jao
    await page.goto("https://www.linkedin.com/jobs/", {
      waitUntil: "domcontentloaded",  // networkidle2 ki jagah
      timeout: 60000
    });
    await delay(3000);
    const url = page.url();
    const isLoggedIn = !url.includes("/login") && !url.includes("/authwall") && !url.includes("/checkpoint");
    if (!isLoggedIn) throw new Error("Session expire — npm run login dobara karo");

    const keywords = (process.env.JOB_KEYWORDS || "Node.js,React,Flutter,Next.js,TypeScript")
      .split(",").map(k => k.trim());

    let allJobs = [];
    for (const kw of keywords) {
      allJobs.push(...await scrapeJobsForKeyword(page, kw));
      await delay(3000);
    }

    const unique = [...new Map(allJobs.map(j => [j.jobId, j])).values()];
    logger.success(`📊 Total unique jobs: ${unique.length}`);
    await browser.close();
    return unique;

  } catch (err) {
    await browser.close();
    throw err;
  }
}

module.exports = { scrapeLinkedInJobs };