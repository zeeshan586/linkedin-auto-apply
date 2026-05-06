const path = require("path");
const dotenvPath = path.resolve(__dirname, "../../.env");
const dotenvResult = require("dotenv").config({ path: dotenvPath });
if (dotenvResult.error) {
  console.warn(`⚠️ .env file not loaded from ${dotenvPath}. Copy .env.example to .env and add your LinkedIn credentials.`);
}
// DEBUG — yeh add karo
console.log("EMAIL:", process.env.LINKEDIN_EMAIL);
console.log("PASS:", process.env.LINKEDIN_PASSWORD ? "✅ Loaded" : "❌ Missing");
const puppeteerExtra = require("puppeteer-extra");
const StealthPlugin = require("puppeteer-extra-plugin-stealth");
const fs = require("fs");
const os = require("os");

puppeteerExtra.use(StealthPlugin());

const COOKIES_PATH = path.join(__dirname, "../../output/linkedin-cookies.json");
const delay = (ms) => new Promise(r => setTimeout(r, ms));

function getChromePath() {
  const user = os.userInfo().username;
  const paths = [
    `C:\\Users\\${user}\\.cache\\puppeteer\\chrome\\win64-121.0.6167.85\\chrome-win64\\chrome.exe`,
    `C:\\Users\\${user}\\.cache\\puppeteer\\chrome\\win64-120.0.6099.109\\chrome-win64\\chrome.exe`,
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    `C:\\Users\\${user}\\AppData\\Local\\Google\\Chrome\\Application\\chrome.exe`,
  ];
  for (const p of paths) { if (fs.existsSync(p)) return p; }
  return null;
}

async function login() {
  console.log("\n🔐 LinkedIn Login Script");
  console.log("─".repeat(50));

  fs.mkdirSync(path.dirname(COOKIES_PATH), { recursive: true });

  const chromePath = getChromePath();
  console.log(chromePath ? `✅ Chrome: ${chromePath}` : "⚠ System Chrome nahi mila — puppeteer ka use hoga");

  const opts = {
    headless: false,
    args: [
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--start-maximized",
      "--disable-blink-features=AutomationControlled",
    ],
    defaultViewport: null,
  };
  if (chromePath) opts.executablePath = chromePath;

  const browser = await puppeteerExtra.launch(opts);
  const page = await browser.newPage();
  await page.setUserAgent("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36");

  console.log("\n📌 LinkedIn khul raha hai...");
  await page.goto("https://www.linkedin.com/login", { waitUntil: "domcontentloaded", timeout: 60000 });
  await delay(2000);

  const email = process.env.LINKEDIN_EMAIL;
  const password = process.env.LINKEDIN_PASSWORD;

  if (email && password) {
    console.log(`📧 Auto login: ${email}`);

    async function findLoginField(fieldType) {
      const candidates = await page.$$('input');
      for (const candidate of candidates) {
        const props = await page.evaluate(el => ({
          type: el.type || '',
          name: el.name || '',
          aria: el.getAttribute('aria-label') || '',
          placeholder: el.getAttribute('placeholder') || '',
          visible: !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length)
        }), candidate);
        if (!props.visible) continue;
        const text = `${props.name} ${props.type} ${props.aria} ${props.placeholder}`.toLowerCase();
        if (fieldType === 'email') {
          if (text.includes('email') || text.includes('username') || text.includes('user id') || props.type === 'email') {
            return candidate;
          }
        } else if (fieldType === 'password') {
          if (props.type === 'password' || text.includes('password')) {
            return candidate;
          }
        }
      }
      return null;
    }

    await page.waitForTimeout(2000);
    let emailInput = await findLoginField('email');
    let passwordInput = await findLoginField('password');

    if (!emailInput || !passwordInput) {
      console.warn("   ⚠ Login fields not found immediately, trying alternate sign-in flow...");
      const clicked = await page.evaluate(() => {
        const buttons = Array.from(document.querySelectorAll('button, input[type="button"], input[type="submit"]'));
        const candidate = buttons.find(btn => /sign in|continue|next|log in/i.test(btn.innerText || btn.value || ''));
        if (candidate) {
          candidate.click();
          return true;
        }
        return false;
      });
      if (clicked) {
        await delay(4000);
      }
      emailInput = emailInput || await findLoginField('email');
      passwordInput = passwordInput || await findLoginField('password');
    }

    if (!emailInput || !passwordInput) {
      const url = page.url();
      const title = await page.title();
      throw new Error(`LinkedIn login form not detected. URL=${url} TITLE=${title}`);
    }

    await emailInput.click({ clickCount: 3 });
    await emailInput.type(email, { delay: 80 });
    await delay(500);
    await passwordInput.click({ clickCount: 3 });
    await passwordInput.type(password, { delay: 80 });
    await delay(500);

    const submitButton = await page.$(
      '[type="submit"], button[type="submit"], input[type="submit"], button[class*="sign-in"], button[class*="submit"]'
    );
    if (submitButton) {
      await submitButton.click();
    } else {
      await page.keyboard.press("Enter");
    }

    console.log("⏳ Login ho raha hai...");
    await page.waitForNavigation({ waitUntil: "networkidle2", timeout: 40000 }).catch(() => { });
    await delay(2000);
  } else {
    console.log("\n👆 Browser mein MANUALLY login karo");
  }

  console.log("⏳ 3 minute wait — login karo browser mein...");

  let loggedIn = false;
  for (let i = 0; i < 36; i++) {
    await delay(5000);
    const url = page.url();
    if (url.includes("/feed") || url.includes("/mynetwork") || url.includes("/jobs")) {
      loggedIn = true;
      break;
    }
    if (i % 6 === 5) console.log(`   ⏳ ${3 - Math.floor(i / 12)} minute baaki...`);
  }

  if (loggedIn) {
    const cookies = await page.cookies();
    fs.writeFileSync(COOKIES_PATH, JSON.stringify(cookies, null, 2));
    console.log(`\n✅ Login successful!`);
    console.log(`💾 Cookies save: ${COOKIES_PATH}`);
    console.log("\n🎉 Ab chalao: npm run apply-now\n");
  } else {
    console.log("\n❌ Login nahi hua — dobara try karo");
  }

  await browser.close();
}

login().catch(err => {
  console.error("❌ Error:", err.message);
  process.exit(1);
});