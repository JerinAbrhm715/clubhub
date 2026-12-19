import nodemailer from "nodemailer";

let customTransporter = null;

export const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

export const setMailTransporter = (transporter) => {
  customTransporter = transporter;
};

const isSmtpConfigured = () =>
  Boolean(process.env.SMTP_HOST && process.env.SMTP_PORT);

const createTransporter = () => {
  if (customTransporter) {
    return { transporter: customTransporter, mode: "smtp" };
  }

  if (isSmtpConfigured()) {
    const port = Number(process.env.SMTP_PORT);
    const secure =
      process.env.SMTP_SECURE !== undefined
        ? process.env.SMTP_SECURE === "true"
        : port === 465;

    const config = {
      host: process.env.SMTP_HOST,
      port,
      secure,
    };

    if (process.env.SMTP_USER && process.env.SMTP_PASS) {
      config.auth = {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      };
    }

    return {
      transporter: nodemailer.createTransport(config),
      mode: "smtp",
    };
  }

  return {
    transporter: nodemailer.createTransport({ jsonTransport: true }),
    mode: "preview",
  };
};

export const buildRegistrationEmail = ({ registration, event }) => {
  const formattedDate = new Date(event.date).toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });

  const registrationId = registration._id?.toString() || "";
  const subject = `Registration confirmed: ${event.title}`;

  const text = [
    `Hi ${registration.studentName},`,
    "",
    `Your seat is confirmed for ${event.title} hosted by ${event.clubName}.`,
    "",
    `Date: ${formattedDate}`,
    `Venue: ${event.venue}`,
    `Department: ${registration.department}`,
    `Registration ID: ${registrationId}`,
    "",
    "See you there!",
    "ClubHub",
  ].join("\n");

  const html = `<!doctype html>
<html>
  <body style="font-family: Arial, sans-serif; color: #111827; line-height: 1.5;">
    <h2 style="margin-bottom: 8px;">Registration confirmed</h2>
    <p>Hi ${escapeHtml(registration.studentName)},</p>
    <p>Your seat is confirmed for <strong>${escapeHtml(event.title)}</strong> hosted by ${escapeHtml(event.clubName)}.</p>
    <table style="border-collapse: collapse; margin: 16px 0;">
      <tr>
        <td style="padding: 4px 12px 4px 0; color: #4b5563;">Date</td>
        <td style="padding: 4px 0;"><strong>${escapeHtml(formattedDate)}</strong></td>
      </tr>
      <tr>
        <td style="padding: 4px 12px 4px 0; color: #4b5563;">Venue</td>
        <td style="padding: 4px 0;"><strong>${escapeHtml(event.venue)}</strong></td>
      </tr>
      <tr>
        <td style="padding: 4px 12px 4px 0; color: #4b5563;">Department</td>
        <td style="padding: 4px 0;">${escapeHtml(registration.department)}</td>
      </tr>
      <tr>
        <td style="padding: 4px 12px 4px 0; color: #4b5563;">Registration ID</td>
        <td style="padding: 4px 0;"><code>${escapeHtml(registrationId)}</code></td>
      </tr>
    </table>
    <p style="color: #4b5563; font-size: 13px;">Keep this email for check-in at the venue.</p>
  </body>
</html>`;

  return { subject, text, html };
};

export const sendRegistrationConfirmation = async ({ registration, event }) => {
  const from = process.env.MAIL_FROM || "ClubHub <noreply@clubhub.local>";
  const { subject, text, html } = buildRegistrationEmail({ registration, event });
  const { transporter, mode } = createTransporter();

  try {
    const info = await transporter.sendMail({
      from,
      to: registration.email,
      subject,
      text,
      html,
    });

    if (mode === "preview" && process.env.NODE_ENV !== "test") {
      console.log(
        `[Email preview] To: ${registration.email} | Subject: ${subject} | MessageId: ${info.messageId}`
      );
    }

    return {
      delivered: mode === "smtp",
      mode,
      messageId: info.messageId || null,
    };
  } catch (error) {
    if (process.env.NODE_ENV !== "test") {
      console.error(`Failed to send registration email to ${registration.email}:`, error.message);
    }
    return {
      delivered: false,
      mode: "failed",
      error: error.message,
    };
  }
};
