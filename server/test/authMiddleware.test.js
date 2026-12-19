import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import User from "../src/models/User.js";
import {
  signToken,
  protect,
  authorize,
  canManageEvent,
} from "../src/middleware/auth.js";

const originalFindById = User.findById;

const createRes = () => ({
  statusCode: 200,
  status(code) {
    this.statusCode = code;
    return this;
  },
});

const runMiddleware = (middleware, req, res) =>
  new Promise((resolve) => {
    middleware(req, res, (err) => resolve(err || null));
  });

beforeEach(() => {
  process.env.NODE_ENV = "test";
  process.env.JWT_SECRET = "unit-test-secret-value";
});

afterEach(() => {
  User.findById = originalFindById;
});

test("canManageEvent enforces admin and organizer ownership", () => {
  const owner = { _id: "org-1", role: "organizer" };
  const otherOrg = { _id: "org-2", role: "organizer" };
  const student = { _id: "stu-1", role: "student" };
  const admin = { _id: "adm-1", role: "admin" };

  const ownedEvent = { createdBy: "org-1" };
  const legacyEvent = { createdBy: null };

  assert.equal(canManageEvent(ownedEvent, owner), true);
  assert.equal(canManageEvent(ownedEvent, otherOrg), false);
  assert.equal(canManageEvent(ownedEvent, student), false);
  assert.equal(canManageEvent(ownedEvent, admin), true);
  assert.equal(canManageEvent(legacyEvent, owner), false);
  assert.equal(canManageEvent(legacyEvent, admin), true);
  assert.equal(canManageEvent(ownedEvent, null), false);
});

test("protect rejects missing, malformed, wrong-secret, and expired tokens", async () => {
  const expiredToken = jwt.sign(
    { sub: "user-1", role: "organizer" },
    process.env.JWT_SECRET,
    { expiresIn: -10 }
  );
  const wrongSecretToken = jwt.sign(
    { sub: "user-1", role: "organizer" },
    "different-secret"
  );

  for (const header of [undefined, "Basic abc", "Bearer ", `Bearer ${wrongSecretToken}`, `Bearer ${expiredToken}`]) {
    const req = { headers: header ? { authorization: header } : {} };
    const res = createRes();
    const err = await runMiddleware(protect, req, res);
    assert.ok(err);
    assert.equal(res.statusCode, 401);
  }
});

test("protect loads user for valid JWT and rejects deleted user", async () => {
  const mockUser = { _id: "user-1", role: "organizer", email: "org@college.edu" };
  const token = signToken(mockUser);

  User.findById = async (id) => (id === "user-1" ? mockUser : null);

  const reqOk = { headers: { authorization: `Bearer ${token}` } };
  const resOk = createRes();
  const errOk = await runMiddleware(protect, reqOk, resOk);
  assert.equal(errOk, null);
  assert.deepEqual(reqOk.user, mockUser);

  User.findById = async () => null;
  const reqMissing = { headers: { authorization: `Bearer ${token}` } };
  const resMissing = createRes();
  const errMissing = await runMiddleware(protect, reqMissing, resMissing);
  assert.ok(errMissing);
  assert.equal(resMissing.statusCode, 401);
});

test("authorize allows listed roles and returns 403 otherwise", async () => {
  const guard = authorize("organizer", "admin");

  const reqStudent = { user: { role: "student" } };
  const resStudent = createRes();
  const errStudent = await runMiddleware(guard, reqStudent, resStudent);
  assert.ok(errStudent);
  assert.equal(resStudent.statusCode, 403);

  const reqOrg = { user: { role: "organizer" } };
  const resOrg = createRes();
  const errOrg = await runMiddleware(guard, reqOrg, resOrg);
  assert.equal(errOrg, null);
});
