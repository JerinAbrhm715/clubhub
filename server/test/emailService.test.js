import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import {
  escapeHtml,
  buildRegistrationEmail,
  sendRegistrationConfirmation,
  setMailTransporter,
} from "../src/services/emailService.js";

const sampleEvent = {
  _id: "65f1a2b3c4d5e6f7a8b9c001",
  title: "Hackathon <2026> & \"Demo\"",
  clubName: "FOSS Club",
  date: "2026-12-30T00:00:00.000Z",
  venue: "Main Auditorium",
};

const sampleRegistration = {
  _id: "65f1a2b3c4d5e6f7a8b9c999",
  studentName: "Asha <Student>",
  email: "asha@college.edu",
  department: "CSE",
};

beforeEach(() => {
  process.env.NODE_ENV = "test";
  delete process.env.SMTP_HOST;
  delete process.env.SMTP_PORT;
  setMailTransporter(null);
});

afterEach(() => {
  setMailTransporter(null);
});

test("escapeHtml escapes dangerous HTML characters", () => {
  assert.equal(
    escapeHtml(`<script>alert("x")</script> & 'y'`),
    "&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; &#39;y&#39;"
  );
});

test("buildRegistrationEmail escapes HTML while keeping plain text readable", () => {
  const { subject, text, html } = buildRegistrationEmail({
    registration: sampleRegistration,
    event: sampleEvent,
  });

  assert.equal(subject, "Registration confirmed: Hackathon <2026> & \"Demo\"");
  assert.match(text, /Hi Asha <Student>,/);
  assert.match(text, /Registration ID: 65f1a2b3c4d5e6f7a8b9c999/);
  assert.match(html, /Asha &lt;Student&gt;/);
  assert.match(html, /Hackathon &lt;2026&gt; &amp; &quot;Demo&quot;/);
  assert.doesNotMatch(html, /<Student>/);
});

test("sendRegistrationConfirmation falls back to preview mode without SMTP env", async () => {
  const result = await sendRegistrationConfirmation({
    registration: sampleRegistration,
    event: sampleEvent,
  });

  assert.equal(result.delivered, false);
  assert.equal(result.mode, "preview");
  assert.ok(result.messageId);
});

test("sendRegistrationConfirmation sends via configured transporter", async () => {
  const sent = [];
  setMailTransporter({
    async sendMail(mail) {
      sent.push(mail);
      return { messageId: "smtp-test-123" };
    },
  });

  const result = await sendRegistrationConfirmation({
    registration: sampleRegistration,
    event: sampleEvent,
  });

  assert.equal(result.delivered, true);
  assert.equal(result.mode, "smtp");
  assert.equal(result.messageId, "smtp-test-123");
  assert.equal(sent.length, 1);
  assert.equal(sent[0].to, "asha@college.edu");
});

test("sendRegistrationConfirmation does not throw when transporter fails", async () => {
  setMailTransporter({
    async sendMail() {
      throw new Error("SMTP connection refused");
    },
  });

  const result = await sendRegistrationConfirmation({
    registration: sampleRegistration,
    event: sampleEvent,
  });

  assert.equal(result.delivered, false);
  assert.equal(result.mode, "failed");
  assert.match(result.error, /SMTP connection refused/);
});
