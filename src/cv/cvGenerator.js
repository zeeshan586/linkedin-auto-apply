// =====================================================
//  CV Generator — Muhammad Zeeshan Farooq
//  Claude AI job description padh ke exact tailored
//  CV banata hai — Flutter job = Flutter CV etc.
// =====================================================
const path = require("path");
require("dotenv").config({ path: path.resolve(process.cwd(), ".env") });

const puppeteerExtra = require("puppeteer-extra");
const StealthPlugin = require("puppeteer-extra-plugin-stealth");
const fs = require("fs");
const os = require("os");
const logger = require("../utils/logger");

puppeteerExtra.use(StealthPlugin());

const CV_DIR = path.resolve(process.env.CV_OUTPUT_DIR || "./output/cvs");
fs.mkdirSync(CV_DIR, { recursive: true });

const PROFILE = {
  name: "Muhammad Zeeshan Farooq",
  title: "Senior Software Engineer",
  email: "zeeshanfarooq637@gmail.com",
  phone: "+92-333-2059674",
  location: "Karachi, Pakistan",
  linkedin: "linkedin.com/in/muhammad-zeeshan-farooq",
  portfolio: "zeeshan-dev.web.app",
  education: [
    { degree: "MSc Computer Science", institution: "University of Karachi", period: "2025 – Present (In Progress)" },
    { degree: "BSc Computer Science", institution: "Shah Abdul Latif University", period: "Completed May 2024" },
  ],
  certifications: [
    "JavaScript (Basic) — HackerRank",
    "Front-End Developer (React) — HackerRank",
  ],
};

function getChromePath() {
  const user = os.userInfo().username;
  const paths = [
    `C:\\Users\\${user}\\.cache\\puppeteer\\chrome\\win64-121.0.6167.85\\chrome-win64\\chrome.exe`,
    `C:\\Users\\${user}\\.cache\\puppeteer\\chrome\\win64-120.0.6099.109\\chrome-win64\\chrome.exe`,
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    `C:\\Users\\${user}\\AppData\\Local\\Google\\Chrome\\Application\\chrome.exe`,
    "/usr/bin/chromium-browser",
    "/usr/bin/google-chrome",
  ];
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  for (const p of paths) { if (fs.existsSync(p)) return p; }
  return null;
}

async function generateTailoredContent(job) {
  logger.info(`🤖 Gemini AI: "${job.title}" @ ${job.company}`);

  const GEMINI_KEY = process.env.ANTHROPIC_API_KEY;
  if (!GEMINI_KEY) throw new Error("ANTHROPIC_API_KEY (Gemini) missing");

  const prompt = `You are a professional ATS-optimized CV writer for software engineering roles.

JOB POSTING:
Title: ${job.title}
Company: ${job.company}
Description: ${job.description.slice(0, 3000)}

CANDIDATE: Muhammad Zeeshan Farooq
Role: Senior Software Engineer | 4+ years | Codebase Technologies Karachi (Aug 2020–Present)
Portfolio: zeeshan-dev.web.app (AI Chatbot integrated)

REAL SKILLS:
- Mobile:    Flutter, Dart, React Native, Riverpod, GetX, Provider, Redux, Push Notifications, iOS, SwiftUI
- Frontend:  React.js, Next.js, TypeScript, JavaScript ES6+, Ant Design, Material UI, Tailwind CSS
- Backend:   Node.js, Express.js, GraphQL, REST APIs, Socket.io, WebSockets, Vonage WebRTC
- Database:  MongoDB, Firebase, Firestore, Firebase Auth, Firebase Cloud Functions
- Fintech:   NADRA KYC, IdWise SDK, Interswitch, Biometric Auth, RBAC, Financial APIs
- AI Tools:  LLM API, AI Chatbot Integration, AI-powered Portfolio
- Tools:     Git, Android Studio, Xcode, Postman, Agile/Scrum

REAL EXPERIENCE (Codebase Technologies):
1. Built 6+ production Fintech & Banking apps (Flutter, React Native, React.js) — 99.9% uptime
2. React Native + Redux → code redundancy -25%
3. Clean (Onion) Architecture → testing time -30%
4. NADRA + IdWise KYC → 99.9% transaction success
5. Socket.io real-time → communication efficiency +40%
6. RBAC systems → 100% data privacy compliance
7. Biometric auth (IdWise) → onboarding time -40%
8. Flutter optimization → app size -15%, UI bugs -35%
9. Cross-platform → dev cycle 40% faster vs native

REAL PROJECTS:
1. Tabeeby (React.js, React Native, Redux, Vonage, Socket.io) — Telemedicine: booking +35%, 99.9% uptime
2. Dakhter (React.js, React Native, Socket.io) — Healthcare: engagement +25%
3. Wink Banking (Flutter, Dart, Riverpod, GetX, Firebase) — app -15%, bugs -35%
4. AAA Finance Interswitch (Flutter, Riverpod, GetX) — dev 40% faster, 99.9% success
5. Raqami Banking (Flutter, NADRA, NIC Scanning) — Automated KYC
6. Ignite Banking (Flutter, Clean Architecture, IdWise) — onboarding -40%
7. AI Portfolio + Chatbot (Next.js, LLM, Firebase) — Live: zeeshan-dev.web.app

Education: BSc CS 2024 + MSc CS in progress (Karachi University)
Certifications: JavaScript Basic (HackerRank), Front-End Developer React (HackerRank)

TASK:
1. Read job description carefully — extract ALL required skills and keywords
2. Match candidate's REAL experience to job requirements
3. Rewrite everything using job's own keywords
4. Do NOT invent anything

Return ONLY valid JSON (no markdown, no backticks):
{
  "summary": "2-3 sentences SPECIFIC to this job. Mention role name, key tech from JD, one metric. Sound perfect for this role.",
  "jobType": "flutter|react|nextjs|reactnative|fullstack|frontend|backend|firebase|ios|fintech|ai|general",
  "highlightedSkills": ["10 most relevant skills for THIS job from candidate's real skills — top 4 highlighted"],
  "experienceBullets": [
    "6 real bullets rewritten with THIS job's keywords. Keep real numbers. Each directly relevant to job needs."
  ],
  "relevantProjects": [
    { "name": "exact name", "tech": "exact stack", "description": "1-2 sentences with real metrics relevant to THIS job" }
  ],
  "coverNote": "3-4 sentence email. Mention company name, job title, 2 achievements with numbers. Why perfect fit."
}
Pick 3-4 most relevant projects only. ONLY real data.`;

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_KEY}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.3, maxOutputTokens: 2000 },
      }),
    }
  );

  if (!res.ok) throw new Error(`Gemini ${res.status}: ${await res.text()}`);

  const data = await res.json();
  const raw = data.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
  const clean = raw.replace(/```json|```/g, "").trim();

  try {
    const parsed = JSON.parse(clean);
    logger.success(`✅ CV content ready | jobType: ${parsed.jobType}`);
    return parsed;
  } catch {
    logger.warn("JSON parse failed — fallback use ho raha hai");
    return fallbackContent(job);
  }
}

function fallbackContent(job) {
  return {
    summary: `Senior Software Engineer with 4+ years building Fintech & Banking apps at Codebase Technologies using Flutter, React Native, React.js, Next.js, TypeScript, and Firebase. Proven 99.9% uptime, 40% faster onboarding, NADRA KYC and biometric auth integrations. Ready to bring this expertise to ${job.company}.`,
    jobType: "general",
    highlightedSkills: ["Flutter", "React.js", "React Native", "Next.js", "TypeScript", "Firebase", "Node.js", "Redux", "Socket.io", "NADRA KYC"],
    experienceBullets: [
      "Engineered 6+ Fintech & Banking apps using Flutter & Dart with 99.9% uptime across iOS and Android",
      "Built cross-platform solutions with React Native & Redux reducing code redundancy by 25%",
      "Designed Clean Architecture for fintech platforms cutting testing time by 30%",
      "Integrated NADRA KYC, IdWise biometric auth, and Interswitch with 99.9% transaction success",
      "Implemented Socket.io real-time features improving communication efficiency by 40%",
      "Built RBAC and Firebase security rules ensuring 100% data privacy compliance",
    ],
    relevantProjects: [
      { name: "Tabeeby — Telemedicine", tech: "React.js, React Native, Redux, Vonage, Socket.io", description: "Complete telemedicine ecosystem (Web+Mobile+Admin) — 35% better booking, 99.9% uptime." },
      { name: "Raqami & Ignite Banking", tech: "Flutter, NADRA, IdWise, Clean Architecture, Firebase", description: "Secure banking apps with NADRA KYC and biometric auth — 40% faster onboarding, 99.9% transaction success." },
      { name: "AI Portfolio + Chatbot", tech: "Next.js, Firebase, LLM Integration", description: "AI-powered portfolio with integrated chatbot — live at zeeshan-dev.web.app." },
    ],
    coverNote: `I am excited to apply for the ${job.title} position at ${job.company}. With 4+ years building Fintech and Banking apps at Codebase Technologies using Flutter, React Native, React.js, and Firebase, I bring deep expertise in clean architecture and high-security integrations. My work delivers 99.9% uptime and 40% faster onboarding consistently. I look forward to contributing to ${job.company}'s success.`,
  };
}

function buildCvHtml(job, ai) {
  const p = PROFILE;
  const skills = ai.highlightedSkills || [];
  const bullets = ai.experienceBullets || [];
  const projects = ai.relevantProjects || [];

  return `<!DOCTYPE html><html><head><meta charset="UTF-8">
<style>
* { margin:0; padding:0; box-sizing:border-box; }
body { font-family:Arial,sans-serif; font-size:10.5px; color:#1a1a2e; background:#fff; }
.header { background:linear-gradient(135deg,#0a3d62,#1565c0); color:white; padding:20px 28px 16px; }
.name { font-size:24px; font-weight:700; margin-bottom:3px; }
.tagline { font-size:10.5px; opacity:0.88; border-left:3px solid rgba(255,255,255,0.5); padding-left:10px; margin-bottom:11px; }
.contacts { display:flex; flex-wrap:wrap; gap:4px 18px; font-size:9px; opacity:0.9; }
.wrap { display:flex; }
.side { width:188px; min-width:188px; background:#f0f4fb; padding:16px 13px; }
.main { flex:1; padding:16px 20px; }
.sec { font-size:9px; font-weight:700; text-transform:uppercase; letter-spacing:1.5px; color:#0a3d62; border-bottom:2px solid #1565c0; padding-bottom:3px; margin-bottom:9px; margin-top:15px; }
.sec:first-child { margin-top:0; }
.stats { display:flex; margin-bottom:14px; }
.stat { flex:1; text-align:center; padding:7px 2px; background:#e8f0fb; border-right:1px solid #c5d5e8; }
.stat:last-child { border-right:none; }
.stat-n { font-size:15px; font-weight:700; color:#1565c0; display:block; }
.stat-l { font-size:7.5px; color:#666; text-transform:uppercase; }
.tags { display:flex; flex-wrap:wrap; gap:3px; }
.tag { background:white; border:1px solid #c5d5e8; border-radius:3px; padding:2px 6px; font-size:8.5px; }
.hot { background:#1565c0; color:white; border-color:#1565c0; }
.edu { margin-bottom:9px; }
.edu-deg { font-weight:700; font-size:10px; color:#0a3d62; }
.edu-uni { font-size:9.5px; color:#444; }
.edu-yr { font-size:9px; color:#1565c0; font-weight:600; }
.cert { font-size:9px; color:#333; margin-bottom:4px; padding-left:7px; border-left:2px solid #1565c0; }
.summary { font-size:10px; line-height:1.65; color:#2c2c2c; }
.exp-row { display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:3px; }
.exp-ttl { font-weight:700; font-size:11px; color:#0a3d62; }
.exp-co { font-size:10px; color:#444; }
.badge { background:#1565c0; color:white; font-size:7.5px; padding:1px 7px; border-radius:10px; font-weight:600; }
.period { font-size:9px; color:#1565c0; font-weight:600; margin-top:2px; text-align:right; }
.blist { margin-left:13px; margin-top:4px; }
.blist li { font-size:10px; color:#333; line-height:1.55; margin-bottom:2.5px; }
.proj { margin-bottom:10px; border-left:3px solid #1565c0; padding-left:9px; }
.proj-row { display:flex; justify-content:space-between; margin-bottom:2px; }
.proj-name { font-weight:700; font-size:10.5px; color:#0a3d62; }
.proj-tech { font-size:8px; background:#e3eaf6; color:#0a3d62; padding:1px 7px; border-radius:10px; margin-left:6px; }
.proj-desc { font-size:9.5px; color:#444; line-height:1.5; }
.jobfor { background:#fff8e1; border:1px solid #ffc107; border-radius:4px; padding:4px 10px; font-size:9px; color:#7b5500; margin-bottom:14px; }
</style></head><body>

<div class="header">
  <div class="name">${p.name.toUpperCase()}</div>
  <div class="tagline">Senior Software Engineer &nbsp;|&nbsp; Flutter &bull; React Native &bull; React.js &bull; Next.js &bull; TypeScript &bull; Firebase &bull; Fintech</div>
  <div class="contacts">
    <span>&#9993; ${p.email}</span>
    <span>&#9990; ${p.phone}</span>
    <span>&#128205; ${p.location}</span>
    <span>&#128101; ${p.linkedin}</span>
    <span>&#127760; ${p.portfolio} (AI Chatbot)</span>
  </div>
</div>

<div class="wrap">
<div class="side">
  <div class="sec">Top Skills</div>
  <div class="tags">${skills.map((s, i) => `<span class="tag ${i < 4 ? "hot" : ""}">${s}</span>`).join("")}</div>

  <div class="sec">Education</div>
  ${p.education.map(e => `
  <div class="edu">
    <div class="edu-deg">${e.degree}</div>
    <div class="edu-uni">${e.institution}</div>
    <div class="edu-yr">${e.period}</div>
  </div>`).join("")}

  <div class="sec">Certifications</div>
  ${p.certifications.map(c => `<div class="cert">${c}</div>`).join("")}

  <div class="sec">Languages</div>
  <div class="cert">English &mdash; Fluent</div>
  <div class="cert">Urdu &mdash; Native</div>

  <div class="sec">Portfolio</div>
  <div class="cert" style="word-break:break-all;font-size:8.5px">${p.portfolio}<br>
  <span style="color:#888;font-size:8px">AI Chatbot Integrated</span></div>
</div>

<div class="main">
  <div class="jobfor">&#127919; Tailored for: <strong>${job.title}</strong> at ${job.company}</div>

  <div class="stats">
    <div class="stat"><span class="stat-n">4+</span><span class="stat-l">Years Exp</span></div>
    <div class="stat"><span class="stat-n">6+</span><span class="stat-l">Apps Live</span></div>
    <div class="stat"><span class="stat-n">99.9%</span><span class="stat-l">Uptime</span></div>
    <div class="stat"><span class="stat-n">3</span><span class="stat-l">Platforms</span></div>
  </div>

  <div class="sec">Professional Summary</div>
  <p class="summary">${ai.summary}</p>

  <div class="sec">Work Experience</div>
  <div class="exp-row">
    <div>
      <div class="exp-ttl">Senior Software Engineer</div>
      <div class="exp-co">Codebase Technologies &mdash; <span style="color:#777">Karachi, Pakistan</span></div>
    </div>
    <div>
      <span class="badge">Current</span>
      <div class="period">Aug 2020 &ndash; Present</div>
    </div>
  </div>
  <ul class="blist">${bullets.map(b => `<li>${b}</li>`).join("")}</ul>

  <div class="sec">Key Projects</div>
  ${projects.map(pr => `
  <div class="proj">
    <div class="proj-row">
      <span class="proj-name">${pr.name}</span>
      <span class="proj-tech">${pr.tech}</span>
    </div>
    <div class="proj-desc">${pr.description}</div>
  </div>`).join("")}
</div>
</div>
</body></html>`;
}

async function htmlToPdf(html, pdfPath) {
  const cp = getChromePath();
  const browser = await puppeteerExtra.launch({
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"],
    ...(cp ? { executablePath: cp } : {}),
  });
  const page = await browser.newPage();
  await page.setContent(html, { waitUntil: "networkidle0" });
  await page.pdf({
    path: pdfPath, format: "A4", printBackground: true,
    margin: { top: "0mm", right: "0mm", bottom: "8mm", left: "0mm" },
  });
  await browser.close();
}

async function generateCV(job) {
  const safe = s => s.replace(/[^a-z0-9]/gi, "_").toLowerCase().slice(0, 22);
  const pdfPath = path.join(CV_DIR, `CV_Zeeshan_${safe(job.title)}_${safe(job.company)}.pdf`);

  try {
    const ai = await generateTailoredContent(job);
    const html = buildCvHtml(job, ai);
    await htmlToPdf(html, pdfPath);
    if (!fs.existsSync(pdfPath)) throw new Error("PDF nahi bana");
    logger.success(`📄 CV ready: ${path.basename(pdfPath)}`);
    return { cvPath: pdfPath, coverNote: ai.coverNote || "" };
  } catch (err) {
    logger.error(`CV failed: ${err.message}`);
    const fb = fallbackContent(job);
    await htmlToPdf(buildCvHtml(job, fb), pdfPath);
    return { cvPath: pdfPath, coverNote: fb.coverNote };
  }
}

module.exports = { generateCV };