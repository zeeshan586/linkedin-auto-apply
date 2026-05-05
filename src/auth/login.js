// =====================================================
//  LinkedIn Login — Pehli baar yeh run karo
//  npm run login
//  Browser khulega, login karo, cookies save ho jainge
// =====================================================

require("dotenv").config();
const puppeteerExtra = require("puppeteer-extra");
const StealthPlugin   = require("puppeteer-extra-plugin-stealth");
const fs = require("fs");
const path = require("path");

puppeteerExtra.use(StealthPlugin());

const COOKIES_PATH = path.join(__dirname, "../../output/linkedin-cookies.json");
const STORAGE_PATH = path.join(__dirname, "../../output/linkedin-storage.json");

async function login() {
  console.log("\n🔐 LinkedIn Login Script");
  console.log("─".repeat(50));

  const browser = await puppeteerExtra.launch({
    headless: false,   // Browser dikhao taake manually login kar sako
    args: [
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--window-size=1280,800",
    ],
    defaultViewport: { width: 1280, height: 800 },
  });

  const page = await browser.newPage();

  // Human-like user agent
  await page.setUserAgent(
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
  );

  console.log("\n📌 LinkedIn khul raha hai...");
  await page.goto("https://www.linkedin.com/login", { waitUntil: "networkidle2" });

  // Agar credentials .env mein hain to auto-fill karo
  if (process.env.LINKEDIN_EMAIL && process.env.LINKEDIN_PASSWORD) {
    console.log("📧 Credentials .env se fill ho rahe hain...");
    await delay(1000);
    await page.type("#username", process.env.LINKEDIN_EMAIL, { delay: 80 });
    await delay(500);
    await page.type("#password", process.env.LINKEDIN_PASSWORD, { delay: 80 });
    await delay(500);
    await page.click('[type="submit"]');
    console.log("⏳ Login ho raha hai...");
    await page.waitForNavigation({ waitUntil: "networkidle2", timeout: 30000 }).catch(() => {});
  } else {
    console.log("\n⚠️  .env mein LINKEDIN_EMAIL/PASSWORD nahi hai.");
    console.log("   Browser mein manually login karo...");
  }

  // Check karo login hua ya nahi
  const url = page.url();
  if (url.includes("/feed") || url.includes("/in/")) {
    console.log("\n✅ Login successful!");

    // Cookies save karo
    const cookies = await page.cookies();
    fs.mkdirSync(path.dirname(COOKIES_PATH), { recursive: true });
    fs.writeFileSync(COOKIES_PATH, JSON.stringify(cookies, null, 2));
    console.log(`💾 Cookies save ho gayi: ${COOKIES_PATH}`);

    await browser.close();
    console.log("\n🎉 Ab npm start run karo!\n");
  } else {
    console.log("\n⏳ Agar CAPTCHA ya 2FA aa gaya to manually complete karo...");
    console.log("   Login complete hone ke baad yeh script khtam ho jaegi.");

    // Wait for manual login
    await page.waitForFunction(
      () => window.location.href.includes("/feed") || window.location.href.includes("/in/"),
      { timeout: 120000 }
    ).catch(() => console.log("⏱️ Timeout — dobara try karo."));

    const cookies = await page.cookies();
    fs.writeFileSync(COOKIES_PATH, JSON.stringify(cookies, null, 2));
    console.log(`💾 Cookies save: ${COOKIES_PATH}`);
    await browser.close();
  }
}

function delay(ms) {
  return new Promise(r => setTimeout(r, ms));
}

login().catch(console.error);
