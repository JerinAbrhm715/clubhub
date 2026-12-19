import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import { createApp } from "../src/app.js";
import User from "../src/models/User.js";
import Event from "../src/models/Event.js";
import Registration from "../src/models/Registration.js";
import { setMailTransporter } from "../src/services/emailService.js";

const originals = {
  userFind: User.find,
  userFindOne: User.findOne,
  userFindById: User.findById,
  userCreate: User.create,
  eventFind: Event.find,
  eventFindById: Event.findById,
  eventCreate: Event.create,
  eventFindOneAndUpdate: Event.findOneAndUpdate,
  eventFindByIdAndUpdate: Event.findByIdAndUpdate,
  eventFindByIdAndDelete: Event.findByIdAndDelete,
  regCreate: Registration.create,
  regFind: Registration.find,
  regDeleteMany: Registration.deleteMany,
};

let server;
let baseUrl;
let users;
let events;
let registrations;
let sentEmails;
let idSeq = 1;

const nextId = (prefix) => `${prefix}-${String(idSeq++).padStart(4, "0")}`;

const makeUserDoc = (raw) => ({
  ...raw,
  async save() {
    const idx = users.findIndex((u) => u._id === this._id);
    if (idx !== -1) users[idx] = { ...this };
    return this;
  },
  toPublicJSON() {
    return {
      id: this._id,
      name: this.name,
      email: this.email,
      role: this.role,
      department: this.department || "",
    };
  },
});

const makeEventDoc = (raw) => ({
  ...raw,
  async save() {
    const idx = events.findIndex((e) => e._id === this._id);
    if (idx !== -1) events[idx] = this;
    return this;
  },
});

const installModelStubs = () => {
  User.find = (filter = {}) => ({
    sort: async () =>
      users
        .filter((u) => {
          if (filter.role && u.role !== filter.role) return false;
          if (filter.$or) {
            const pattern = new RegExp(filter.$or[0].name.$regex, "i");
            if (!pattern.test(u.name) && !pattern.test(u.email)) return false;
          }
          return true;
        })
        .map((u) => makeUserDoc(u)),
  });

  User.findOne = (query) => {
    const found = users.find((u) => u.email === query.email) || null;
    const withoutHash = found ? makeUserDoc({ ...found }) : null;
    if (withoutHash) delete withoutHash.passwordHash;
    const withHash = found ? makeUserDoc({ ...found }) : null;
    const promise = Promise.resolve(withoutHash);
    promise.select = async () => withHash;
    return promise;
  };

  User.findById = async (id) => {
    const found = users.find((u) => u._id === id);
    return found ? makeUserDoc(found) : null;
  };

  User.create = async (data) => {
    if (users.some((u) => u.email === data.email)) {
      const err = new Error("duplicate key");
      err.code = 11000;
      err.keyPattern = { email: 1 };
      throw err;
    }
    const doc = makeUserDoc({ _id: nextId("usr"), ...data });
    users.push(doc);
    return doc;
  };

  Event.find = () => ({
    sort: async () => [...events],
  });

  Event.findById = async (id) => events.find((e) => e._id === id) || null;

  Event.create = async (data) => {
    const doc = makeEventDoc({
      _id: nextId("evt"),
      registeredCount: 0,
      status: "open",
      ...data,
    });
    events.push(doc);
    return doc;
  };

  Event.findOneAndUpdate = async (filter, update) => {
    const event = events.find((e) => e._id === filter._id);
    if (!event || event.registeredCount >= event.maxSeats) return null;
    event.registeredCount += update.$inc.registeredCount;
    return event;
  };

  Event.findByIdAndUpdate = async (id, update) => {
    const event = events.find((e) => e._id === id);
    if (!event) return null;
    if (update.$inc?.registeredCount) {
      event.registeredCount += update.$inc.registeredCount;
    }
    if (update.$set?.status) {
      event.status = update.$set.status;
    }
    return event;
  };

  Event.findByIdAndDelete = async (id) => {
    const idx = events.findIndex((e) => e._id === id);
    if (idx === -1) return null;
    const [removed] = events.splice(idx, 1);
    return removed;
  };

  Registration.create = async (data) => {
    const normalizedEmail = data.email.trim().toLowerCase();
    const dup = registrations.some(
      (r) => r.eventId === data.eventId && r.email === normalizedEmail
    );
    if (dup) {
      const err = new Error("duplicate key error on eventId_1_email_1");
      err.code = 11000;
      err.keyPattern = { eventId: 1, email: 1 };
      throw err;
    }
    const doc = {
      _id: nextId("reg"),
      ...data,
      email: normalizedEmail,
    };
    registrations.push(doc);
    return doc;
  };

  Registration.find = (filter) => ({
    sort: async () => registrations.filter((r) => r.eventId === filter.eventId),
  });

  Registration.deleteMany = async (filter) => {
    registrations = registrations.filter((r) => r.eventId !== filter.eventId);
  };
};

const api = async (path, { method = "GET", body, token } = {}) => {
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json();
  return { status: res.status, body: json };
};

const signupAndGetToken = async (overrides = {}) => {
  const res = await api("/api/auth/register", {
    method: "POST",
    body: {
      name: "Test User",
      email: `user-${idSeq}@college.edu`,
      password: "Password123!",
      department: "CSE",
      ...overrides,
    },
  });
  assert.equal(res.status, 201);
  return res.body.data;
};

before(async () => {
  process.env.NODE_ENV = "test";
  process.env.JWT_SECRET = "integration-test-secret";
  process.env.ORGANIZER_INVITE_CODE = "CLUB-ORG-2026";
  installModelStubs();

  const app = createApp();
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;
});

after(async () => {
  setMailTransporter(null);
  User.find = originals.userFind;
  User.findOne = originals.userFindOne;
  User.findById = originals.userFindById;
  User.create = originals.userCreate;
  Event.find = originals.eventFind;
  Event.findById = originals.eventFindById;
  Event.create = originals.eventCreate;
  Event.findOneAndUpdate = originals.eventFindOneAndUpdate;
  Event.findByIdAndUpdate = originals.eventFindByIdAndUpdate;
  Event.findByIdAndDelete = originals.eventFindByIdAndDelete;
  Registration.create = originals.regCreate;
  Registration.find = originals.regFind;
  Registration.deleteMany = originals.regDeleteMany;

  await new Promise((resolve) => server.close(resolve));
});

beforeEach(async () => {
  users = [];
  events = [];
  registrations = [];
  sentEmails = [];
  setMailTransporter({
    async sendMail(mail) {
      sentEmails.push(mail);
      return { messageId: `msg-${sentEmails.length}` };
    },
  });
});

test("health endpoint returns 200", async () => {
  const res = await api("/api/health");
  assert.equal(res.status, 200);
  assert.equal(res.body.success, true);
});

test("auth signup ignores self-assigned admin role, honors invite code, and blocks duplicate emails", async () => {
  const student = await signupAndGetToken({
    email: "student@college.edu",
    role: "admin",
  });
  assert.equal(student.user.role, "student");

  const dup = await api("/api/auth/register", {
    method: "POST",
    body: { name: "Dup", email: "student@college.edu", password: "Password123!" },
  });
  assert.equal(dup.status, 409);
  assert.match(dup.body.message, /account with this email/i);

  const badCode = await api("/api/auth/register", {
    method: "POST",
    body: {
      name: "Bad Org",
      email: "badorg@college.edu",
      password: "Password123!",
      inviteCode: "WRONG",
    },
  });
  assert.equal(badCode.status, 403);

  const org = await signupAndGetToken({
    email: "org@college.edu",
    inviteCode: "CLUB-ORG-2026",
  });
  assert.equal(org.user.role, "organizer");
});

test("auth login and /me validate credentials and JWT", async () => {
  await signupAndGetToken({
    email: "login@college.edu",
    password: "CorrectPassword1",
  });

  const wrong = await api("/api/auth/login", {
    method: "POST",
    body: { email: "login@college.edu", password: "WrongPassword1" },
  });
  assert.equal(wrong.status, 401);

  const ok = await api("/api/auth/login", {
    method: "POST",
    body: { email: "login@college.edu", password: "CorrectPassword1" },
  });
  assert.equal(ok.status, 200);
  assert.equal(ok.body.data.user.passwordHash, undefined);

  const meNoAuth = await api("/api/auth/me");
  assert.equal(meNoAuth.status, 401);

  const meOk = await api("/api/auth/me", { token: ok.body.data.token });
  assert.equal(meOk.status, 200);
  assert.equal(meOk.body.data.email, "login@college.edu");
});

test("event CRUD enforces RBAC and organizer ownership", async () => {
  const student = await signupAndGetToken({ email: "s@college.edu" });
  const org1 = await signupAndGetToken({
    email: "org1@college.edu",
    inviteCode: "CLUB-ORG-2026",
  });
  const org2 = await signupAndGetToken({
    email: "org2@college.edu",
    inviteCode: "CLUB-ORG-2026",
  });

  const adminHash = await bcrypt.hash("AdminPass123!", 4);
  users.push(
    makeUserDoc({
      _id: nextId("usr"),
      name: "Admin",
      email: "admin@college.edu",
      passwordHash: adminHash,
      role: "admin",
    })
  );
  const adminLogin = await api("/api/auth/login", {
    method: "POST",
    body: { email: "admin@college.edu", password: "AdminPass123!" },
  });
  const adminToken = adminLogin.body.data.token;

  const payload = {
    title: "Code Sprint",
    clubName: "FOSS",
    category: "tech",
    description: "Build something cool.",
    date: "2027-01-15",
    venue: "CS Lab",
    maxSeats: 2,
  };

  assert.equal((await api("/api/events", { method: "POST", body: payload })).status, 401);
  assert.equal(
    (await api("/api/events", { method: "POST", body: payload, token: student.token })).status,
    403
  );

  const created = await api("/api/events", {
    method: "POST",
    body: payload,
    token: org1.token,
  });
  assert.equal(created.status, 201);
  const eventId = created.body.data._id;
  assert.equal(created.body.data.createdBy, org1.user.id);

  assert.equal(
    (await api(`/api/events/${eventId}`, {
      method: "PATCH",
      body: { title: "Hijack" },
      token: org2.token,
    })).status,
    403
  );
  assert.equal(
    (await api(`/api/events/${eventId}/registrations`, { token: org2.token })).status,
    403
  );
  assert.equal(
    (await api(`/api/events/${eventId}`, { method: "DELETE", token: org2.token })).status,
    403
  );

  const editedByOwner = await api(`/api/events/${eventId}`, {
    method: "PATCH",
    body: { title: "Code Sprint v2" },
    token: org1.token,
  });
  assert.equal(editedByOwner.status, 200);
  assert.equal(editedByOwner.body.data.title, "Code Sprint v2");

  const deletedByAdmin = await api(`/api/events/${eventId}`, {
    method: "DELETE",
    token: adminToken,
  });
  assert.equal(deletedByAdmin.status, 200);
});

test("registration flips full status, rolls back duplicate conflict, updates capacity, and sends confirmation email", async () => {
  const org = await signupAndGetToken({
    email: "owner@college.edu",
    inviteCode: "CLUB-ORG-2026",
  });

  const created = await api("/api/events", {
    method: "POST",
    body: {
      title: "Design Jam",
      clubName: "UI Club",
      category: "cultural",
      description: "Rapid prototyping session.",
      date: "2027-02-10",
      venue: "Studio 2",
      maxSeats: 1,
    },
    token: org.token,
  });
  const eventId = created.body.data._id;

  const reg1 = await api(`/api/events/${eventId}/register`, {
    method: "POST",
    body: { studentName: "Maya", email: "maya@college.edu", department: "ECE" },
  });
  assert.equal(reg1.status, 201);
  assert.equal(reg1.body.data.event.status, "full");
  assert.equal(reg1.body.data.emailNotification.delivered, true);
  assert.equal(sentEmails.length, 1);
  assert.equal(sentEmails[0].to, "maya@college.edu");

  const lowerCap = await api(`/api/events/${eventId}`, {
    method: "PATCH",
    body: { maxSeats: 0 },
    token: org.token,
  });
  assert.equal(lowerCap.status, 400);

  const expand = await api(`/api/events/${eventId}`, {
    method: "PATCH",
    body: { maxSeats: 2 },
    token: org.token,
  });
  assert.equal(expand.status, 200);
  assert.equal(expand.body.data.status, "open");

  const dupReg = await api(`/api/events/${eventId}/register`, {
    method: "POST",
    body: { studentName: "Maya Again", email: "maya@college.edu", department: "ECE" },
  });
  assert.equal(dupReg.status, 409);
  assert.match(dupReg.body.message, /already registered/i);

  const eventAfterRollback = await api(`/api/events/${eventId}`);
  assert.equal(eventAfterRollback.body.data.registeredCount, 1);
  assert.equal(eventAfterRollback.body.data.status, "open");

  setMailTransporter({
    async sendMail() {
      throw new Error("SMTP down");
    },
  });

  const reg2 = await api(`/api/events/${eventId}/register`, {
    method: "POST",
    body: { studentName: "Rohan", email: "rohan@college.edu", department: "ME" },
  });
  assert.equal(reg2.status, 201);
  assert.equal(reg2.body.data.event.status, "full");
  assert.equal(reg2.body.data.emailNotification.delivered, false);
  assert.equal(reg2.body.data.emailNotification.mode, "failed");

  const list = await api(`/api/events/${eventId}/registrations`, {
    token: org.token,
  });
  assert.equal(list.status, 200);
  assert.equal(list.body.count, 2);

  const overbook = await api(`/api/events/${eventId}/register`, {
    method: "POST",
    body: { studentName: "Extra", email: "extra@college.edu", department: "CSE" },
  });
  assert.equal(overbook.status, 400);
});

test("student can upgrade to organizer with valid invite code", async () => {
  const student = await signupAndGetToken({ email: "up@college.edu" });
  assert.equal(student.user.role, "student");

  assert.equal(
    (await api("/api/auth/upgrade", { method: "POST", body: { inviteCode: "CLUB-ORG-2026" } }))
      .status,
    401
  );

  const wrong = await api("/api/auth/upgrade", {
    method: "POST",
    token: student.token,
    body: { inviteCode: "NOPE" },
  });
  assert.equal(wrong.status, 403);

  const upgraded = await api("/api/auth/upgrade", {
    method: "POST",
    token: student.token,
    body: { inviteCode: "CLUB-ORG-2026" },
  });
  assert.equal(upgraded.status, 200);
  assert.equal(upgraded.body.data.user.role, "organizer");
  assert.ok(upgraded.body.data.token);

  const repeat = await api("/api/auth/upgrade", {
    method: "POST",
    token: upgraded.body.data.token,
    body: { inviteCode: "CLUB-ORG-2026" },
  });
  assert.equal(repeat.status, 400);

  const created = await api("/api/events", {
    method: "POST",
    token: upgraded.body.data.token,
    body: {
      title: "Upgraded Event",
      clubName: "Maker Club",
      category: "tech",
      description: "Created right after upgrading.",
      date: "2027-03-01",
      venue: "Lab 1",
      maxSeats: 20,
    },
  });
  assert.equal(created.status, 201);
});

test("admin can list users and promote or demote between student and organizer", async () => {
  const student = await signupAndGetToken({
    name: "Neha",
    email: "neha@college.edu",
  });
  const org = await signupAndGetToken({
    name: "Arjun",
    email: "arjun@college.edu",
    inviteCode: "CLUB-ORG-2026",
  });

  const adminHash = await bcrypt.hash("AdminPass123!", 4);
  const adminDoc = makeUserDoc({
    _id: nextId("usr"),
    name: "Chief Admin",
    email: "chief@college.edu",
    passwordHash: adminHash,
    role: "admin",
  });
  users.push(adminDoc);
  const adminLogin = await api("/api/auth/login", {
    method: "POST",
    body: { email: "chief@college.edu", password: "AdminPass123!" },
  });
  const adminToken = adminLogin.body.data.token;

  assert.equal((await api("/api/users")).status, 401);
  assert.equal((await api("/api/users", { token: student.token })).status, 403);
  assert.equal((await api("/api/users", { token: org.token })).status, 403);

  const list = await api("/api/users?search=neha", { token: adminToken });
  assert.equal(list.status, 200);
  assert.equal(list.body.count, 1);
  assert.equal(list.body.data[0].passwordHash, undefined);

  const promoted = await api(`/api/users/${student.user.id}/role`, {
    method: "PATCH",
    token: adminToken,
    body: { role: "organizer" },
  });
  assert.equal(promoted.status, 200);
  assert.equal(promoted.body.data.role, "organizer");

  const demoted = await api(`/api/users/${org.user.id}/role`, {
    method: "PATCH",
    token: adminToken,
    body: { role: "student" },
  });
  assert.equal(demoted.status, 200);
  assert.equal(demoted.body.data.role, "student");

  assert.equal(
    (
      await api(`/api/users/${student.user.id}/role`, {
        method: "PATCH",
        token: adminToken,
        body: { role: "admin" },
      })
    ).status,
    400
  );
  assert.equal(
    (
      await api(`/api/users/${adminDoc._id}/role`, {
        method: "PATCH",
        token: adminToken,
        body: { role: "student" },
      })
    ).status,
    400
  );
});
