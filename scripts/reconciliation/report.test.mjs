import test from "node:test";
import assert from "node:assert/strict";
import { buildReconciliationReport } from "./report-core.mjs";

test("report is read-only and never exports PII or identity secrets", () => {
  const report = buildReconciliationReport([{
    id: "user-1",
    email: "Person@Example.com",
    username: "Person",
    passwordHash: "must-not-appear",
    canonicalAccountId: null,
    identityLinks: [{ provider: "firebase", providerSubject: "private-uid" }],
    profile: {},
    _count: { contributions: 4, validationRecords: 2, sessions: 1 },
  }]);

  assert.equal(report.mode, "READ_ONLY");
  assert.equal(report.summary.websiteUsers, 1);
  assert.equal(report.accounts[0].identityState, "FIREBASE_LINK_ONLY");
  assert.equal(report.accounts[0].counts.contributions, 4);
  assert.equal(report.safety.databaseWrites, 0);
  const serialized = JSON.stringify(report);
  assert.equal(serialized.includes("Person@Example.com"), false);
  assert.equal(serialized.includes("must-not-appear"), false);
  assert.equal(serialized.includes("private-uid"), false);
});

test("detects duplicate emails and usernames after normalization", () => {
  const report = buildReconciliationReport([
    { id: "a", email: "same@example.com", username: "Same", identityLinks: [] },
    { id: "b", email: " SAME@example.com ", username: "same", identityLinks: [] },
  ]);

  assert.equal(report.summary.duplicateNormalizedEmailGroups, 1);
  assert.equal(report.summary.duplicateNormalizedUsernameGroups, 1);
  assert.deepEqual(report.duplicateGroups.normalizedEmails[0].userIds, ["a", "b"]);
  assert.ok(report.accounts.every((account) =>
    account.reviewFlags.includes("DUPLICATE_NORMALIZED_EMAIL") &&
    account.reviewFlags.includes("DUPLICATE_NORMALIZED_USERNAME")
  ));
});

test("canonical mapping is not treated as proof of a verified Firebase link", () => {
  const report = buildReconciliationReport([{
    id: "mapped",
    email: "mapped@example.com",
    canonicalAccountId: "canonical-123",
    identityLinks: [],
  }]);

  assert.equal(report.accounts[0].identityState, "CANONICAL_MAPPING_ONLY");
  assert.ok(report.accounts[0].reviewFlags.includes("MISSING_FIREBASE_PROVIDER_LINK"));
});

test("empty input produces a valid empty report", () => {
  const report = buildReconciliationReport([]);
  assert.equal(report.summary.websiteUsers, 0);
  assert.deepEqual(report.accounts, []);
});
