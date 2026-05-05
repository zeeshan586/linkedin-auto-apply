// =====================================================
//  CV Generator — Muhammad Zeeshan Farooq
//  Claude AI job description padh ke exact tailored
//  CV banata hai — Flutter job = Flutter CV etc.
// =====================================================

require("dotenv").config();
const { execSync } = require("child_process");
const fs   = require("fs");
const path = require("path");
const logger = require("../utils/logger");

const CV_DIR = path.resolve(process.env.CV_OUTPUT_DIR || "./output/cvs");
fs.mkdirSync(CV_DIR, { recursive: true });

// ─────────────────────────────────────────────────
//  ZEESHAN'S REAL PROFILE
// ─────────────────────────────────────────────────
const PROFILE = {
  name:      "Muhammad Zeeshan Farooq",
  title:     "Senior Software Engineer",
  email:     "zeeshanfarooq637@gmail.com",
  phone:     "+92-333-2059674",
  location:  "Karachi, Pakistan",
  linkedin:  "linkedin.com/in/muhammad-zeeshan-farooq",
  portfolio: "zeeshan-dev.web.app",

  education: [
    { degree: "MSc Computer Science",  institution: "University of Karachi",        period: "2025 – Present (In Progress)" },
    { degree: "BSc Computer Science",  institution: "Shah Abdul Latif University",  period: "Completed May 2024" },
  ],

  certifications: [
    "JavaScript (Basic) — HackerRank",
    "Front-End Developer (React) — HackerRank",
  ],
};

// ─────────────────────────────────────────────────
//  STEP 1 — Claude AI: Job analyze → tailored content
// ─────────────────────────────────────────────────
async function generateTailoredContent(job) {
  logger.info(`🤖 Claude AI analyzing: "${job.title}" @ ${job.company}`);

  const prompt = `You are a professional ATS-optimized CV writer specializing in software engineering roles.

═══ JOB POSTING ═══
Title: ${job.title}
Company: ${job.company}
Description:
${job.description.slice(0, 3500)}

═══ CANDIDATE: Muhammad Zeeshan Farooq ═══
Role: Senior Software Engineer | 4+ years | Codebase Technologies, Karachi (Aug 2020–Present)
Portfolio: zeeshan-dev.web.app (AI Chatbot integrated)

REAL SKILLS:
• Mobile:    Flutter, Dart, React Native, Riverpod, GetX, Provider, Redux, Push Notifications
• Frontend:  React.js, Next.js, TypeScript, JavaScript ES6+, Ant Design, Material UI, Tailwind CSS
• Backend:   Node.js, Express.js, GraphQL, REST APIs, Socket.io, WebSockets, Vonage WebRTC
• Fintech:   NADRA KYC, IdWise SDK, Interswitch, Biometric Auth, RBAC, Financial APIs
• Database:  MongoDB, Firebase
• Tools:     Git, Android Studio, Xcode, Postman, Agile/Scrum
• AI:        LLM API, AI Chatbot Integration

REAL EXPERIENCE (Codebase Technologies):
1. Built 6+ production Fintech & Banking apps (Flutter, React Native, React.js) — 99.9% uptime
2. React Native + Redux architecture → code redundancy reduced 25%
3. Clean (Onion) Architecture design → testing time reduced 30%
4. NADRA + IdWise KYC integration → automated identity verification, 99.9% transaction success
5. Socket.io real-time features → communication efficiency improved 40%
6. RBAC systems → 100% data privacy in financial/healthcare apps
7. IdWise biometric auth → user onboarding time reduced 40%
8. Flutter optimization → 15% smaller app size, 35% fewer UI bugs
9. Cross-platform apps → 40% faster dev cycle vs native

REAL PROJECTS:
1. Tabeeby — Telemedicine (React.js, React Native, Redux, Vonage, Socket.io): Web+Mobile+Admin portal, 35% better booking, 99.9% uptime
2. Dakhter — Healthcare (React.js, React Native, Socket.io, Push Notif): 25% more patient engagement
3. Wink Banking (Flutter, Dart, Riverpod, GetX, Provider): 15% smaller app, 35% fewer bugs
4. AAA Finance Interswitch (Flutter, Riverpod, GetX): 40% faster dev, 99.9% payment success
5. Raqami Banking (Flutter, Dart, NADRA, NIC Scanning): Automated KYC, Material Design
6. Ignite Banking (Flutter, Clean Architecture, IdWise): 40% faster onboarding, 30% less memory
7. AI Portfolio + Chatbot (React.js/Next.js, LLM): Live at zeeshan-dev.web.app

Education: BSc CS (2024) + MSc CS in progress (Karachi University)
Certifications: JavaScript Basic (HackerRank), Front-End Developer React (HackerRank)

═══ YOUR TASK ═══
1. Read the job description CAREFULLY — extract every required skill, technology, and keyword
2. From candidate's REAL experience, pick what matches best
3. Rewrite everything to match this specific job — use the job's own keywords
4. Do NOT invent anything — only use candidate's real skills and real experience

Return ONLY valid JSON (no markdown, no backticks, no extra text):
{
  "summary": "2-3 sentences SPECIFIC to this exact job. Mention: this role name, company name if possible, candidate's most relevant tech, one specific achievement with a number. Sound like he was MADE for this role.",
  "jobType": "one of: flutter | react | nextjs | reactnative | fullstack | frontend | backend | mobile | fintech | general",
  "highlightedSkills": ["10 skills from candidate's REAL skillset, ordered by relevance to THIS job — top 4 will be highlighted"],
  "experienceBullets": [
    "6 bullets from candidate's REAL experience. Rewrite each bullet to use keywords from the job description. Keep real numbers. Each bullet must be directly relevant to what this job needs.",
    "...",
    "...",
    "...",
    "...",
    "..."
  ],
  "relevantProjects": [
    { "name": "exact project name", "tech": "exact tech stack", "description": "Rewrite to highlight what THIS job cares about. Include real metrics. 1-2 sentences max." }
  ],
  "coverNote": "3-4 sentence professional email cover paragraph. Mention company name and exact job title. Include 2 specific achievements with numbers. End with why you're a great fit for this specific role."
}

Select 3-4 most relevant projects only. Use ONLY candidate's real data.`;

  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model:      "claude-sonnet-4-20250514",
      max_tokens: 2000,
      system:     "You are a professional CV writer. Output ONLY valid JSON. No markdown. No backticks. No explanation. No extra text whatsoever.",
      messages:   [{ role: "user", content: prompt }],
    }),
  });

  if (!response.ok) {
    throw new Error(`Claude API ${response.status}: ${await response.text()}`);
  }

  const data  = await response.json();
  const raw   = data.content.find(b => b.type === "text")?.text || "{}";
  const clean = raw.replace(/```json|```/g, "").trim();

  try {
    const parsed = JSON.parse(clean);
    logger.success(`✅ AI content ready | jobType: ${parsed.jobType}`);
    return parsed;
  } catch (e) {
    logger.warn(`JSON parse failed — using fallback`);
    return fallbackContent(job);
  }
}

function fallbackContent(job) {
  return {
    summary: `Senior Software Engineer with 4+ years of experience building mission-critical Fintech & Banking applications at Codebase Technologies. Expert in Flutter, React Native, React.js, Next.js, and TypeScript with proven track record delivering cross-platform solutions with 99.9% uptime. Bringing deep expertise in clean architecture, secure API integration, and real-time systems to ${job.company}.`,
    jobType: "general",
    highlightedSkills: ["Flutter","React.js","React Native","Next.js","TypeScript","JavaScript ES6+","Node.js","Redux","Socket.io","Clean Architecture"],
    experienceBullets: [
      "Engineered 6+ mission-critical Fintech & Banking applications using Flutter & Dart with 99.9% uptime and high availability in production",
      "Architected cross-platform mobile and web solutions with React Native & Redux, reducing code redundancy by 25% through optimized state management",
      "Designed Clean (Onion) Architecture for healthcare and fintech platforms, reducing testing time by 30% and improving long-term maintainability",
      "Integrated NADRA verification, IdWise biometric KYC, and Interswitch payment gateway achieving 99.9% transaction success rate",
      "Implemented real-time features using Socket.io & WebSockets, improving communication efficiency by 40% across telemedicine platforms",
      "Built Role-Based Access Control (RBAC) systems ensuring 100% data privacy compliance in regulated financial and healthcare environments",
    ],
    relevantProjects: [
      { name: "Tabeeby — Telemedicine Ecosystem", tech: "React.js, React Native, Redux, Vonage WebRTC, Socket.io", description: "Complete Web, Mobile & Admin telemedicine platform with real-time video consultations, RBAC, and scheduling — improved booking efficiency by 35% with 99.9% uptime." },
      { name: "Raqami & Ignite Digital Banking", tech: "Flutter, Dart, NADRA, IdWise SDK, Clean Architecture", description: "Secure digital banking apps with automated NADRA KYC and biometric authentication — reduced onboarding time by 40%, maintained 99.9% transaction success rate." },
      { name: "AAA Finance Interswitch Apps", tech: "Flutter, Riverpod, GetX, Interswitch Payment Gateway", description: "Cross-platform banking apps with Interswitch integration achieving 40% faster development cycle vs native platforms and 99.9% payment success rate." },
    ],
    coverNote: `I am excited to apply for the ${job.title} position at ${job.company}. With 4+ years of experience building production-grade Fintech and Banking applications at Codebase Technologies, I bring expertise in cross-platform development using Flutter, React Native, and React.js alongside high-security integrations including NADRA KYC and biometric authentication. My work has consistently delivered results — including 99.9% API uptime, 40% faster onboarding, and 40% improvement in development cycles. I am confident my background is an excellent match for your team and I look forward to contributing to ${job.company}'s success.`,
  };
}

// ─────────────────────────────────────────────────
//  STEP 2 — Build professional HTML CV
// ─────────────────────────────────────────────────
function buildCvHtml(job, ai) {
  const p        = PROFILE;
  const skills   = ai.highlightedSkills || [];
  const bullets  = ai.experienceBullets || [];
  const projects = ai.relevantProjects  || [];

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<style>
  * { margin:0; padding:0; box-sizing:border-box; }
  body { font-family: Arial, Helvetica, sans-serif; font-size:10.5px; color:#1a1a2e; background:#fff; }

  /* ── HEADER ── */
  .header { background:linear-gradient(135deg,#0a3d62 0%,#1565c0 100%); color:white; padding:20px 28px 16px; }
  .name   { font-size:24px; font-weight:700; letter-spacing:0.5px; margin-bottom:3px; }
  .tagline { font-size:10.5px; opacity:0.88; border-left:3px solid rgba(255,255,255,0.5); padding-left:10px; margin-bottom:11px; }
  .contacts { display:flex; flex-wrap:wrap; gap:4px 18px; font-size:9px; opacity:0.9; }

  /* ── LAYOUT ── */
  .wrap { display:flex; }
  .side { width:188px; min-width:188px; background:#f0f4fb; padding:16px 13px; }
  .main { flex:1; padding:16px 20px; }

  /* ── SECTION TITLE ── */
  .sec { font-size:9px; font-weight:700; text-transform:uppercase; letter-spacing:1.5px;
         color:#0a3d62; border-bottom:2px solid #1565c0; padding-bottom:3px;
         margin-bottom:9px; margin-top:15px; }
  .sec:first-child { margin-top:0; }

  /* ── STATS ── */
  .stats { display:flex; margin-bottom:14px; }
  .stat  { flex:1; text-align:center; padding:7px 2px; background:#e8f0fb; border-right:1px solid #c5d5e8; }
  .stat:last-child { border-right:none; }
  .stat-n { font-size:15px; font-weight:700; color:#1565c0; display:block; }
  .stat-l { font-size:7.5px; color:#666; text-transform:uppercase; letter-spacing:0.5px; }

  /* ── SKILLS ── */
  .tags { display:flex; flex-wrap:wrap; gap:3px; }
  .tag  { background:white; border:1px solid #c5d5e8; border-radius:3px; padding:2px 6px; font-size:8.5px; }
  .hot  { background:#1565c0; color:white; border-color:#1565c0; }

  /* ── EDUCATION ── */
  .edu     { margin-bottom:9px; }
  .edu-deg { font-weight:700; font-size:10px; color:#0a3d62; }
  .edu-uni { font-size:9.5px; color:#444; }
  .edu-yr  { font-size:9px; color:#1565c0; font-weight:600; }

  /* ── CERT ── */
  .cert { font-size:9px; color:#333; margin-bottom:4px; padding-left:7px; border-left:2px solid #1565c0; }

  /* ── SUMMARY ── */
  .summary { font-size:10px; line-height:1.65; color:#2c2c2c; }

  /* ── EXPERIENCE ── */
  .exp-row  { display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:3px; }
  .exp-ttl  { font-weight:700; font-size:11px; color:#0a3d62; }
  .exp-co   { font-size:10px; color:#444; }
  .badge    { background:#1565c0; color:white; font-size:7.5px; padding:1px 7px; border-radius:10px; font-weight:600; }
  .period   { font-size:9px; color:#1565c0; font-weight:600; margin-top:2px; text-align:right; }
  .blist    { margin-left:13px; margin-top:4px; }
  .blist li { font-size:10px; color:#333; line-height:1.55; margin-bottom:2.5px; }

  /* ── PROJECTS ── */
  .proj       { margin-bottom:10px; border-left:3px solid #1565c0; padding-left:9px; }
  .proj-row   { display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:2px; }
  .proj-name  { font-weight:700; font-size:10.5px; color:#0a3d62; }
  .proj-tech  { font-size:8px; background:#e3eaf6; color:#0a3d62; padding:1px 7px; border-radius:10px; white-space:nowrap; margin-left:6px; }
  .proj-desc  { font-size:9.5px; color:#444; line-height:1.5; }
</style>
</head>
<body>

<!-- HEADER -->
<div class="header">
  <div class="name">${p.name.toUpperCase()}</div>
  <div class="tagline">Senior Software Engineer &nbsp;|&nbsp; Flutter &bull; React Native &bull; React.js &bull; Next.js &bull; TypeScript &bull; Fintech &amp; Banking</div>
  <div class="contacts">
    <span>&#9993; ${p.email}</span>
    <span>&#9990; ${p.phone}</span>
    <span>&#128205; ${p.location}</span>
    <span>&#128101; ${p.linkedin}</span>
    <span>&#127760; ${p.portfolio} (AI Chatbot)</span>
  </div>
</div>

<div class="wrap">

<!-- ═══ SIDEBAR ═══ -->
<div class="side">

  <div class="sec">Top Skills</div>
  <div class="tags">
    ${skills.map((s,i) => `<span class="tag ${i < 4 ? "hot" : ""}">${s}</span>`).join("")}
  </div>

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
  <div class="cert" style="word-break:break-all; font-size:8.5px">${p.portfolio}<br><span style="color:#888;font-size:8px">Includes AI Chatbot</span></div>

</div>

<!-- ═══ MAIN ═══ -->
<div class="main">

  <!-- Stats Bar -->
  <div class="stats">
    <div class="stat"><span class="stat-n">4+</span><span class="stat-l">Years Exp</span></div>
    <div class="stat"><span class="stat-n">6+</span><span class="stat-l">Apps Live</span></div>
    <div class="stat"><span class="stat-n">99.9%</span><span class="stat-l">API Uptime</span></div>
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
  <ul class="blist">
    ${bullets.map(b => `<li>${b}</li>`).join("")}
  </ul>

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

</body>
</html>`;
}

// ─────────────────────────────────────────────────
//  STEP 3 — HTML → PDF via wkhtmltopdf
// ─────────────────────────────────────────────────
function htmlToPdf(html, pdfPath) {
  const tmp = pdfPath.replace(".pdf", "_tmp.html");
  fs.writeFileSync(tmp, html, "utf-8");
  try {
    execSync(
      `wkhtmltopdf --quiet --page-size A4 \
        --margin-top 0mm --margin-right 0mm \
        --margin-bottom 8mm --margin-left 0mm \
        --encoding UTF-8 --disable-smart-shrinking \
        --zoom 1.0 --dpi 200 --enable-local-file-access \
        "${tmp}" "${pdfPath}"`,
      { stdio: "pipe" }
    );
  } finally {
    if (fs.existsSync(tmp)) fs.unlinkSync(tmp);
  }
}

// ─────────────────────────────────────────────────
//  MAIN EXPORT: generateCV(job) → { cvPath, coverNote }
// ─────────────────────────────────────────────────
async function generateCV(job) {
  const safe = s => s.replace(/[^a-z0-9]/gi, "_").toLowerCase().slice(0, 22);
  const filename  = `CV_Zeeshan_${safe(job.title)}_${safe(job.company)}.pdf`;
  const pdfPath   = path.join(CV_DIR, filename);

  try {
    const ai   = await generateTailoredContent(job);
    const html = buildCvHtml(job, ai);
    htmlToPdf(html, pdfPath);

    if (!fs.existsSync(pdfPath)) throw new Error("PDF not created");

    logger.success(`📄 CV ready: ${filename}`);
    return { cvPath: pdfPath, coverNote: ai.coverNote || "" };

  } catch (err) {
    logger.error(`CV generation failed: ${err.message}`);
    // Fallback
    const fb   = fallbackContent(job);
    const html = buildCvHtml(job, fb);
    htmlToPdf(html, pdfPath);
    return { cvPath: pdfPath, coverNote: fb.coverNote };
  }
}

module.exports = { generateCV };
