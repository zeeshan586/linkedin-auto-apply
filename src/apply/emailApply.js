const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "../../.env") });

const nodemailer = require("nodemailer");
const fs = require("fs");
const logger = require("../utils/logger");

function createTransporter() {
  return nodemailer.createTransport({
    host: process.env.EMAIL_HOST || "smtp.gmail.com",
    port: parseInt(process.env.EMAIL_PORT || "587"),
    secure: false,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });
}

async function applyViaEmail(job, cvPath, coverNote = "") {
  if (!job.email) { logger.warn(`  ⏭ Email nahi: ${job.title}`); return false; }
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    logger.error("  EMAIL_USER ya EMAIL_PASS missing"); return false;
  }
  if (!fs.existsSync(cvPath)) { logger.error(`  CV nahi mila: ${cvPath}`); return false; }

  const body = coverNote || `I am excited to apply for the ${job.title} position at ${job.company}. With 4+ years of experience building production-grade Fintech and Banking applications at Codebase Technologies, I bring deep expertise in Flutter, React Native, React.js, Next.js, and TypeScript. My work has consistently delivered 99.9% uptime, 40% faster onboarding, and high-security integrations including NADRA KYC and biometric authentication. I look forward to contributing to your team.`;

  try {
    await createTransporter().sendMail({
      from: process.env.EMAIL_FROM || `Muhammad Zeeshan Farooq <${process.env.EMAIL_USER}>`,
      to: job.email,
      subject: `Application for ${job.title} — Muhammad Zeeshan Farooq`,
      html: `
        <p>Dear Hiring Manager,</p>
        <p>${body}</p>
        <p>Please find my tailored CV attached.</p>
        <p>Thank you for your consideration.</p>
        <br>
        <p><strong>Muhammad Zeeshan Farooq</strong><br>
        Senior Software Engineer<br>
        📞 +92-333-2059674<br>
        📧 zeeshanfarooq637@gmail.com<br>
        🔗 linkedin.com/in/muhammad-zeeshan-farooq<br>
        🌐 zeeshan-dev.web.app</p>`,
      attachments: [{ filename: path.basename(cvPath), path: cvPath, contentType: "application/pdf" }],
    });
    logger.success(`  📧 Email sent → ${job.email}`);
    return true;
  } catch (err) {
    logger.error(`  Email failed: ${err.message}`);
    return false;
  }
}

module.exports = { applyViaEmail };