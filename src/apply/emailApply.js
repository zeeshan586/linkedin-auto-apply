// =====================================================
//  Email Apply — CV attach kar ke email bhejo
// =====================================================

require("dotenv").config();
const nodemailer = require("nodemailer");
const fs = require("fs");
const path = require("path");
const logger = require("../utils/logger");
const USER_PROFILE = require("../config/userProfile");

// ---- Email transporter ----
function createTransporter() {
  return nodemailer.createTransport({
    host:   process.env.EMAIL_HOST || "smtp.gmail.com",
    port:   parseInt(process.env.EMAIL_PORT || "587"),
    secure: false,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });
}

// ---- Build email subject ----
function buildSubject(job) {
  return `Application for ${job.title} — ${USER_PROFILE.name}`;
}

// ---- Build email body (HTML) ----
function buildEmailBody(job, coverNote) {
  const cover = coverNote || `I am writing to express my strong interest in the ${job.title} position at ${job.company}. 
With ${USER_PROFILE.experience.length > 0 ? "3+" : "2+"} years of experience in full-stack development, 
including proficiency in Node.js, React, Next.js, Flutter, and TypeScript, 
I am confident that I would be a valuable addition to your team.`;

  return `
<!DOCTYPE html>
<html>
<body style="font-family: Arial, sans-serif; font-size: 13px; color: #333; max-width: 600px; margin: 0 auto; line-height: 1.6;">

  <p>Dear Hiring Manager,</p>

  <p>${cover}</p>

  <p>Please find my tailored CV attached for your review. I would welcome the opportunity to discuss how my skills align with your requirements.</p>

  <p>Key highlights relevant to this role:</p>
  <ul>
    ${USER_PROFILE.experience[0]?.bullets?.slice(0, 3).map(b => `<li>${b}</li>`).join("") || ""}
  </ul>

  <p>I am available for an interview at your earliest convenience and look forward to the possibility of joining your team.</p>

  <p>Thank you for your time and consideration.</p>

  <br>
  <p>
    <strong>${USER_PROFILE.name}</strong><br>
    Full-Stack Developer<br>
    📞 ${USER_PROFILE.phone}<br>
    📧 ${USER_PROFILE.email}<br>
    ${USER_PROFILE.linkedin ? `🔗 <a href="${USER_PROFILE.linkedin}">${USER_PROFILE.linkedin}</a><br>` : ""}
    ${USER_PROFILE.github ? `💻 <a href="${USER_PROFILE.github}">${USER_PROFILE.github}</a><br>` : ""}
    ${USER_PROFILE.portfolio ? `🌐 <a href="${USER_PROFILE.portfolio}">${USER_PROFILE.portfolio}</a>` : ""}
  </p>

</body>
</html>`;
}

// ---- Main Email Function ----
async function applyViaEmail(job, cvPath, coverNote = "") {
  if (!job.email) {
    logger.warn(`  ⏭ Email nahi mili job mein: ${job.title}`);
    return false;
  }

  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    logger.error("  EMAIL_USER ya EMAIL_PASS .env mein nahi hai!");
    return false;
  }

  if (!fs.existsSync(cvPath)) {
    logger.error(`  CV file nahi mili: ${cvPath}`);
    return false;
  }

  try {
    const transporter = createTransporter();
    const filename = path.basename(cvPath);

    const mailOptions = {
      from:    process.env.EMAIL_FROM || `${USER_PROFILE.name} <${process.env.EMAIL_USER}>`,
      to:      job.email,
      subject: buildSubject(job),
      html:    buildEmailBody(job, coverNote),
      attachments: [{
        filename,
        path: cvPath,
        contentType: "application/pdf",
      }],
    };

    await transporter.sendMail(mailOptions);
    logger.success(`  📧 Email sent → ${job.email} | ${job.title} @ ${job.company}`);
    return true;

  } catch (err) {
    logger.error(`  Email send nahi hua: ${err.message}`);
    return false;
  }
}

module.exports = { applyViaEmail };
