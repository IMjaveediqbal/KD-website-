export const adminRoles = ["ADMIN", "SUPER_ADMIN"] as const;
export type AdminRole = (typeof adminRoles)[number];

export function isAdminRole(value: string): value is AdminRole {
  return adminRoles.some((role) => role === value);
}

export function canManageAdministrators(role: string): boolean {
  return role === "SUPER_ADMIN";
}

export function canChangeSecuritySettings(role: string): boolean {
  return role === "SUPER_ADMIN";
}

export const moderationDecisions = [
  "VALIDATED",
  "NEEDS_CORRECTION",
  "REJECTED",
  "DUPLICATE",
] as const;

export type ModerationDecision = (typeof moderationDecisions)[number];

const reviewableContributionStatuses = new Set([
  "SUBMITTED",
  "UNDER_REVIEW",
  "EXPERT_REVIEW",
]);

export function isModerationDecision(value: string): value is ModerationDecision {
  return moderationDecisions.some((decision) => decision === value);
}

export function isContributionReviewable(status: string): boolean {
  return reviewableContributionStatuses.has(status);
}

export function isModerationNoteValid(decision: ModerationDecision, note: string): boolean {
  return note.length <= 1000 && (decision === "VALIDATED" || note.length > 0);
}

export function buildModerationUpdate(
  decision: ModerationDecision,
  note: string,
  adminId: string,
  now = new Date(),
) {
  return {
    status: decision,
    validatedAt: decision === "VALIDATED" ? now : null,
    validatedBy: decision === "VALIDATED" ? adminId : null,
    correctionNote: decision === "NEEDS_CORRECTION" ? note : null,
    rejectionReason: decision === "REJECTED" || decision === "DUPLICATE" ? note : null,
  };
}

export const userRoles = [
  "CONTRIBUTOR",
  "VALIDATOR",
  "EXPERT",
  "RESEARCHER",
  "MODERATOR",
  "DATA_STEWARD",
  "AUDITOR",
  "ADMIN",
  "SUPER_ADMIN",
] as const;

export type UserRole = (typeof userRoles)[number];

export function isUserRole(value: unknown): value is UserRole {
  return typeof value === "string" && userRoles.some((role) => role === value);
}

/**
 * Role changes apply to an existing canonical User. No client operation can
 * grant SUPER_ADMIN. Only SUPER_ADMIN can appoint ADMIN or change an ADMIN.
 */
export function canAssignUserRole(
  actorRole: string,
  targetRole: string,
  nextRole: UserRole,
): boolean {
  if (nextRole === "SUPER_ADMIN" || targetRole === "SUPER_ADMIN") return false;
  if (actorRole === "SUPER_ADMIN") return true;
  if (actorRole !== "ADMIN") return false;
  return targetRole !== "ADMIN" && nextRole !== "ADMIN";
}
