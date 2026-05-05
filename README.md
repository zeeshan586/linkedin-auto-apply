# 🤖 LinkedIn Auto Apply System
### Node.js | React | Next.js | Flutter | TypeScript Jobs

Job dhundo → Claude AI se tailored CV banao (PDF) → Easy Apply + Email se apply karo

---

## 📁 Project Structure

```
linkedin-auto-apply/
├── src/
│   ├── index.js                  ← Main entry point (scheduler)
│   ├── auth/login.js             ← LinkedIn login (pehli baar)
│   ├── config/userProfile.js     ← Apni info yahan bharo ⭐
│   ├── scraper/linkedinScraper.js← Jobs dhundne ka engine
│   ├── cv/cvGenerator.js         ← Claude AI + PDF CV maker
│   ├── apply/easyApply.js        ← LinkedIn Easy Apply bot
│   ├── apply/emailApply.js       ← Email sender
│   ├── db/database.js            ← SQLite tracking
│   └── utils/logger.js           ← Logging
├── output/
│   ├── cvs/                      ← Generated PDFs yahan
│   ├── logs/activity.log         ← Sab kuch log hota hai
│   └── jobs.db                   ← Applied jobs database
├── .env                          ← Apni credentials (secret!)
└── package.json
```

---

## ⚡ Setup — Step by Step

### Step 1: Dependencies install karo
```bash
cd linkedin-auto-apply
npm install
```

### Step 2: .env file banao
```bash
cp .env.example .env
```
`.env` file kholo aur fill karo:
- `LINKEDIN_EMAIL` aur `LINKEDIN_PASSWORD`
- `ANTHROPIC_API_KEY` (claude.ai se lao)
- `EMAIL_USER` aur `EMAIL_PASS` (Gmail App Password chahiye)
- `JOB_LOCATION` (Pakistan / Remote / Karachi)

### Step 3: Apni Profile Update karo ⭐ (Important!)
```
src/config/userProfile.js
```
Apna naam, email, experience, skills sab wahan likho.  
Claude AI woh info use karega har job ke liye tailored CV banane ke liye.

### Step 4: LinkedIn Login (sirf pehli baar)
```bash
npm run login
```
Browser khulega. Login karo. Cookies automatically save ho jaengi.

### Step 5: Run karo!
```bash
# Fauran run karo
npm run apply-now

# Ya scheduler ke sath (har 3 ghante)
npm start
```

---

## 📧 Gmail App Password Kaise Banayein?

1. Google Account → Security → 2-Step Verification ON karo
2. "App passwords" search karo
3. App: Mail, Device: Windows → Generate
4. Woh 16-character password `.env` mein `EMAIL_PASS` mein daalo

---

## 🔧 Settings Customize Karo (.env)

| Setting | Default | Description |
|---------|---------|-------------|
| `JOB_KEYWORDS` | Node.js,React,Next.js,Flutter,TypeScript,JavaScript | Kis job ko dhundo |
| `JOB_LOCATION` | Pakistan | Location |
| `JOB_TYPE` | full-time | full-time / part-time / contract |
| `MAX_JOBS_PER_RUN` | 20 | Ek run mein kitni jobs |
| `APPLY_DELAY_MS` | 5000 | Actions ke beech delay (ms) |
| `CRON_SCHEDULE` | `0 */3 * * *` | Har 3 ghante |
| `RUN_HEADLESS` | true | false = browser dikhega (debug) |

---

## 📊 Logs & Stats

```bash
# Applied jobs dekho
cat output/logs/activity.log

# Database query
node -e "const db=require('better-sqlite3')('./output/jobs.db'); console.table(db.prepare('SELECT title,company,apply_type,applied_at FROM applied_jobs').all())"
```

---

## ⚠️ Important Notes

1. **LinkedIn Rate Limiting**: System already slow hai by design. Zyada fast mat karo.
2. **Cookies Expire**: Agar "session expire" aaye to `npm run login` dobara karo.
3. **Gmail App Password**: Normal password kaam nahi karega, App Password chahiye.
4. **Easy Apply Forms**: Kuch complex forms manually fill karni padti hain.
5. **Ethical Use**: Sirf apni real application ke liye use karo. ✅

---

## 🚀 Flow Diagram

```
npm start
    ↓
LinkedIn Jobs Scrape (keywords: Node.js, React, Next.js, Flutter, TypeScript)
    ↓
Filter (already applied? skip)
    ↓
Claude AI → Tailored CV Content (job ke hisaab se)
    ↓
PDF CV Generate (professional design)
    ↓
LinkedIn Easy Apply + Email Apply (dono)
    ↓
Database mein save (track)
    ↓
3 ghante baad phir se...
```

---

Made with ❤️ using Node.js + Puppeteer + Claude AI
