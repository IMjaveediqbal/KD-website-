import test from "node:test";
import assert from "node:assert/strict";
import {
  buildModerationUpdate,
  canChangeSecuritySettings,
  canManageAdministrators,
  canAssignUserRole,
  isAdminRole,
  isContributionReviewable,
  isModerationDecision,
  isModerationNoteValid,
} from "../lib/admin-policy";

const now = new Date("2026-11-09T12:00:00.000Z");

test("admin roles are separate and Super Admin alone manages administrators and security", () => {
  assert.equal(isAdminRole("ADMIN"), true);
  assert.equal(isAdminRole("SUPER_ADMIN"), true);
  assert.equal(isAdminRole("CONTRIBUTOR"), false);
  assert.equal(canManageAdministrators("ADMIN"), false);
  assert.equal(canManageAdministrators("SUPER_ADMIN"), true);
  assert.equal(canChangeSecuritySettings("ADMIN"), false);
  assert.equal(canChangeSecuritySettings("SUPER_ADMIN"), true);
});

test("only submitted and active review-queue contributions can be moderated", () => {
  for (const status of ["SUBMITTED", "UNDER_REVIEW", "EXPERT_REVIEW"]) {
    assert.equal(isContributionReviewable(status), true);
  }
  for (const status of ["DRAFT", "QUEUED", "NEEDS_CORRECTION", "REVISION_PENDING", "VALIDATED", "REJECTED", "DUPLICATE", "ARCHIVED"]) {
    assert.equal(isContributionReviewable(status), false);
  }
});

test("moderation accepts only the four supported decisions", () => {
  for (const decision of ["VALIDATED", "NEEDS_CORRECTION", "REJECTED", "DUPLICATE"]) {
    assert.equal(isModerationDecision(decision), true);
  }
  for (const decision of ["APPROVED", "PUBLISHED", "", "DELETE"]) {
    assert.equal(isModerationDecision(decision), false);
  }
});

test("validation may omit a note, but other decisions require a non-empty note", () => {
  assert.equal(isModerationNoteValid("VALIDATED", ""), true);
  assert.equal(isModerationNoteValid("NEEDS_CORRECTION", ""), false);
  assert.equal(isModerationNoteValid("REJECTED", "Insufficient source context"), true);
  assert.equal(isModerationNoteValid("DUPLICATE", "Duplicate entry"), true);
  assert.equal(isModerationNoteValid("REJECTED", "x".repeat(1001)), false);
});

test("moderation update fields are mutually exclusive and preserve reviewer identity", () => {
  assert.deepEqual(buildModerationUpdate("VALIDATED", "", "admin-1", now), {
    status: "VALIDATED", validatedAt: now, validatedBy: "admin-1", correctionNote: null, rejectionReason: null,
  });
  assert.deepEqual(buildModerationUpdate("NEEDS_CORRECTION", "Fix dialect", "admin-1", now), {
    status: "NEEDS_CORRECTION", validatedAt: null, validatedBy: null, correctionNote: "Fix dialect", rejectionReason: null,
  });
  assert.deepEqual(buildModerationUpdate("REJECTED", "Not sourced", "admin-1", now), {
    status: "REJECTED", validatedAt: null, validatedBy: null, correctionNote: null, rejectionReason: "Not sourced",
  });
  assert.deepEqual(buildModerationUpdate("DUPLICATE", "Already exists", "admin-1", now), {
    status: "DUPLICATE", validatedAt: null, validatedBy: null, correctionNote: null, rejectionReason: "Already exists",
  });
});

test("role promotion applies to existing contributors with strict admin boundaries", () => {
  for (const role of ["VALIDATOR", "EXPERT", "RESEARCHER", "MODERATOR", "DATA_STEWARD", "AUDITOR", "CONTRIBUTOR"]) {
    assert.equal(canAssignUserRole("ADMIN", "CONTRIBUTOR", role), true);
    assert.equal(canAssignUserRole("SUPER_ADMIN", "CONTRIBUTOR", role), true);
  }
  assert.equal(canAssignUserRole("ADMIN", "CONTRIBUTOR", "ADMIN"), false);
  assert.equal(canAssignUserRole("ADMIN", "CONTRIBUTOR", "SUPER_ADMIN"), false);
  assert.equal(canAssignUserRole("ADMIN", "ADMIN", "CONTRIBUTOR"), false);
  assert.equal(canAssignUserRole("ADMIN", "SUPER_ADMIN", "CONTRIBUTOR"), false);
  assert.equal(canAssignUserRole("SUPER_ADMIN", "CONTRIBUTOR", "ADMIN"), true);
  assert.equal(canAssignUserRole("SUPER_ADMIN", "ADMIN", "CONTRIBUTOR"), true);
  assert.equal(canAssignUserRole("SUPER_ADMIN", "SUPER_ADMIN", "CONTRIBUTOR"), false);
  assert.equal(canAssignUserRole("SUPER_ADMIN", "CONTRIBUTOR", "SUPER_ADMIN"), false);
  assert.equal(canAssignUserRole("CONTRIBUTOR", "CONTRIBUTOR", "VALIDATOR"), false);
});
