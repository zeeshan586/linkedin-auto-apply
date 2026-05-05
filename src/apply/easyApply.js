// =====================================================
//  LinkedIn Easy Apply — Puppeteer se form fill karo
// =====================================================

require("dotenv").config();
const puppeteerExtra = require("puppeteer-extra");
const StealthPlugin   = require("puppeteer-extra-plugin-stealth");
const fs = require("fs");
const path = require("path");
const logger = require("../utils/logger");
const USER_PROFILE = require("../config/userProfile");

puppeteerExtra.use(StealthPlugin());

const COOKIES_PATH = path.join(__dirname, "../../output/linkedin-cookies.json");
const delay = (ms) => new Promise(r => setTimeout(r, ms + Math.random() * 500));

// ---- Safe type function ----
async function safeType(page, selector, text) {
  try {
    await page.waitForSelector(selector, { timeout: 3000 });
    await page.click(selector);
    await page.keyboard.down("Control");
    await page.keyboard.press("a");
    await page.keyboard.up("Control");
    await page.type(selector, text, { delay: 60 });
  } catch { /* Field nahi mila — skip */ }
}

// ---- Fill common Easy Apply form fields ----
async function fillFormFields(page) {
  // Phone number
  await safeType(page, 'input[id*="phone"], input[name*="phone"]', USER_PROFILE.phone);

  // Email
  await safeType(page, 'input[id*="email"], input[name*="email"]', USER_PROFILE.email);

  // City / Location
  await safeType(page, 'input[id*="city"], input[id*="location"]', USER_PROFILE.location);

  // Years of experience (agar field aye)
  const expInputs = await page.$$('input[id*="experience"], input[id*="years"]');
  for (const input of expInputs) {
    await input.click();
    await input.type("3", { delay: 60 });
  }

  // Yes/No radio buttons — hamesha "Yes" select karo
  const radioYes = await page.$$('input[type="radio"][value="Yes"], input[type="radio"][id*="yes"]');
  for (const radio of radioYes) {
    await radio.click().catch(() => {});
  }

  // Dropdowns — pehla valid option select karo
  const selects = await page.$$("select");
  for (const select of selects) {
    await page.evaluate((el) => {
      if (el.options.length > 1) el.selectedIndex = 1;
      el.dispatchEvent(new Event("change", { bubbles: true }));
    }, select);
  }

  // Text areas (cover letter fields)
  const textareas = await page.$$("textarea");
  for (const textarea of textareas) {
    const val = await page.evaluate(el => el.value, textarea);
    if (!val.trim()) {
      await textarea.click();
      await textarea.type(
        `I am applying for this ${USER_PROFILE.experience[0].title} role. With ${USER_PROFILE.experience.length > 0 ? "3+" : "2+"} years of experience in ${Object.values(USER_PROFILE.skills).flat().slice(0, 5).join(", ")}, I am confident in my ability to contribute to your team.`,
        { delay: 30 }
      );
    }
  }
}

// ---- Handle multi-step Easy Apply modal ----
async function handleEasyApplyModal(page, cvPath) {
  let maxSteps = 8;
  let step = 0;

  while (step < maxSteps) {
    step++;
    await delay(1500);

    // Upload CV agar file input aye
    const fileInputs = await page.$$('input[type="file"]');
    for (const fileInput of fileInputs) {
      const accept = await page.evaluate(el => el.accept, fileInput);
      if (accept?.includes("pdf") || accept === "" || accept?.includes("*")) {
        logger.info(`  📎 CV upload ho raha hai (step ${step})...`);
        await fileInput.uploadFile(cvPath);
        await delay(2000);
        break;
      }
    }

    // Form fields fill karo
    await fillFormFields(page);
    await delay(1000);

    // Next/Submit button dhundo
    const buttons = await page.$$('button[aria-label*="Next"], button[aria-label*="Submit"], button[aria-label*="Review"], button[data-easy-apply-next-button]');

    let submitted = false;
    for (const btn of buttons) {
      const label = await page.evaluate(el => el.getAttribute("aria-label") || el.innerText, btn);
      if (label?.toLowerCase().includes("submit")) {
        logger.info(`  ✅ Submitting application (step ${step})...`);
        await btn.click();
        await delay(2000);
        submitted = true;
        break;
      }
    }

    if (submitted) return true;

    // "Next" click karo
    let nextClicked = false;
    for (const btn of buttons) {
      const label = await page.evaluate(el => el.getAttribute("aria-label") || el.innerText, btn);
      if (label?.toLowerCase().includes("next") || label?.toLowerCase().includes("review") || label?.toLowerCase().includes("continue")) {
        await btn.click();
        nextClicked = true;
        await delay(1500);
        break;
      }
    }

    // Agar koi button nahi mila aur dialog close hua to done
    const modalExists = await page.$(".jobs-easy-apply-modal, .artdeco-modal");
    if (!modalExists) {
      logger.info(`  ✅ Application submitted (modal closed)`);
      return true;
    }

    if (!nextClicked && !submitted) {
      logger.warn(`  ⚠ Step ${step}: No actionable button found`);
      break;
    }
  }

  return false;
}

// ---- Main Easy Apply Function ----
async function applyViaEasyApply(job, cvPath) {
  if (!job.easyApply) {
    logger.warn(`  ⏭ Easy Apply nahi hai: ${job.title}`);
    return false;
  }

  const browser = await puppeteerExtra.launch({
    headless: process.env.RUN_HEADLESS !== "false",
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--window-size=1280,800"],
    defaultViewport: { width: 1280, height: 800 },
  });

  const page = await browser.newPage();
  await page.setUserAgent("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36");

  try {
    // Cookies load karo
    const cookies = JSON.parse(fs.readFileSync(COOKIES_PATH, "utf-8"));
    await page.setCookie(...cookies);

    // Job page pe jao
    await page.goto(job.applyUrl, { waitUntil: "networkidle2", timeout: 20000 });
    await delay(2000);

    // Easy Apply button click karo
    const easyApplyBtn = await page.$('.jobs-apply-button--top-card button, button[aria-label*="Easy Apply"]');
    if (!easyApplyBtn) {
      logger.warn(`  ⚠ Easy Apply button nahi mila: ${job.title}`);
      await browser.close();
      return false;
    }

    await easyApplyBtn.click();
    logger.info(`  🖱 Easy Apply clicked: ${job.title} @ ${job.company}`);
    await delay(2000);

    // Modal handle karo
    const success = await handleEasyApplyModal(page, cvPath);
    await browser.close();

    if (success) {
      logger.success(`  ✅ Easy Apply done: ${job.title} @ ${job.company}`);
    }
    return success;

  } catch (err) {
    await browser.close();
    logger.error(`  Easy Apply failed: ${err.message}`);
    return false;
  }
}

module.exports = { applyViaEasyApply };
