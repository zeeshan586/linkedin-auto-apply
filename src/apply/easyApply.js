const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "../../.env") });

const puppeteerExtra = require("puppeteer-extra");
const StealthPlugin = require("puppeteer-extra-plugin-stealth");
const fs = require("fs");
const os = require("os");
const logger = require("../utils/logger");

puppeteerExtra.use(StealthPlugin());

const COOKIES_PATH = path.join(__dirname, "../../output/linkedin-cookies.json");
const delay = (ms) => new Promise(r => setTimeout(r, ms + Math.random() * 500));

function getChromePath() {
  const user = os.userInfo().username;
  const paths = [
    `C:\\Users\\${user}\\.cache\\puppeteer\\chrome\\win64-121.0.6167.85\\chrome-win64\\chrome.exe`,
    `C:\\Users\\${user}\\.cache\\puppeteer\\chrome\\win64-120.0.6099.109\\chrome-win64\\chrome.exe`,
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    `C:\\Users\\${user}\\AppData\\Local\\Google\\Chrome\\Application\\chrome.exe`,
    "/usr/bin/chromium-browser",
    "/usr/bin/chromium",
    "/usr/bin/google-chrome",
  ];
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  for (const p of paths) { if (fs.existsSync(p)) return p; }
  return null;
}

async function safeType(page, selector, text) {
  try {
    await page.waitForSelector(selector, { timeout: 3000 });
    await page.click(selector);
    await page.keyboard.down("Control");
    await page.keyboard.press("a");
    await page.keyboard.up("Control");
    await page.type(selector, text, { delay: 60 });
  } catch { }
}

async function fillFormFields(page) {
  await safeType(page, 'input[id*="phone"], input[name*="phone"]', "+92-333-2059674");
  await safeType(page, 'input[id*="email"], input[name*="email"]', "zeeshanfarooq637@gmail.com");
  await safeType(page, 'input[id*="city"], input[id*="location"]', "Karachi, Pakistan");

  const expInputs = await page.$$('input[id*="experience"], input[id*="years"]');
  for (const inp of expInputs) { await inp.click(); await inp.type("4", { delay: 60 }); }

  const radios = await page.$$('input[type="radio"][value="Yes"], input[type="radio"][id*="yes"]');
  for (const r of radios) { await r.click().catch(() => { }); }

  const selects = await page.$$("select");
  for (const sel of selects) {
    await page.evaluate(el => {
      if (el.options.length > 1) el.selectedIndex = 1;
      el.dispatchEvent(new Event("change", { bubbles: true }));
    }, sel);
  }

  const tas = await page.$$("textarea");
  for (const ta of tas) {
    const val = await page.evaluate(el => el.value, ta);
    if (!val.trim()) {
      await ta.click();
      await ta.type("Senior Software Engineer with 4+ years of experience in Flutter, React Native, React.js, Next.js, and TypeScript. Specialized in Fintech and Banking applications with expertise in NADRA KYC, Clean Architecture, and high-security API integrations.", { delay: 30 });
    }
  }
}

async function handleModal(page, cvPath) {
  for (let step = 0; step < 8; step++) {
    await delay(1500);

    const fileInputs = await page.$$('input[type="file"]');
    for (const fi of fileInputs) {
      logger.info(`  📎 CV upload (step ${step + 1})...`);
      await fi.uploadFile(cvPath);
      await delay(2000);
      break;
    }

    await fillFormFields(page);
    await delay(1000);

    const btns = await page.$$('button[aria-label*="Submit"], button[aria-label*="Next"], button[aria-label*="Review"]');

    let submitted = false;
    for (const btn of btns) {
      const lbl = await page.evaluate(el => (el.getAttribute("aria-label") || el.innerText || "").toLowerCase(), btn);
      if (lbl.includes("submit")) { await btn.click(); await delay(2000); submitted = true; break; }
    }
    if (submitted) return true;

    let clicked = false;
    for (const btn of btns) {
      const lbl = await page.evaluate(el => (el.getAttribute("aria-label") || el.innerText || "").toLowerCase(), btn);
      if (lbl.includes("next") || lbl.includes("review") || lbl.includes("continue")) {
        await btn.click(); clicked = true; await delay(1500); break;
      }
    }

    const modal = await page.$(".jobs-easy-apply-modal, .artdeco-modal");
    if (!modal) return true;
    if (!clicked) break;
  }
  return false;
}

async function applyViaEasyApply(job, cvPath) {
  if (!job.easyApply) { logger.warn(`  ⏭ Easy Apply nahi: ${job.title}`); return false; }

  const cp = getChromePath();
  const browser = await puppeteerExtra.launch({
    headless: process.env.RUN_HEADLESS !== "false",
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage", "--window-size=1280,800"],
    defaultViewport: { width: 1280, height: 800 },
    ...(cp ? { executablePath: cp } : {}),
  });

  const page = await browser.newPage();
  await page.setUserAgent("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36");

  try {
    // Cookies load karo
    if (process.env.LINKEDIN_COOKIES) {
      await page.setCookie(...JSON.parse(process.env.LINKEDIN_COOKIES));
    } else {
      const cookies = JSON.parse(fs.readFileSync(COOKIES_PATH, "utf-8"));
      await page.setCookie(...cookies);
    }

    await page.goto(job.applyUrl, { waitUntil: "networkidle2", timeout: 20000 });
    await delay(2000);

    const btn = await page.$('.jobs-apply-button--top-card button, button[aria-label*="Easy Apply"]');
    if (!btn) { logger.warn(`  ⚠ Easy Apply button nahi mila`); await browser.close(); return false; }

    await btn.click();
    logger.info(`  🖱 Easy Apply: ${job.title} @ ${job.company}`);
    await delay(2000);

    const ok = await handleModal(page, cvPath);
    await browser.close();
    if (ok) logger.success(`  ✅ Easy Apply done: ${job.title} @ ${job.company}`);
    return ok;

  } catch (err) {
    await browser.close();
    logger.error(`  Easy Apply failed: ${err.message}`);
    return false;
  }
}

module.exports = { applyViaEasyApply };