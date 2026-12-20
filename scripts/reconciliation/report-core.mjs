import { createHash } from "node:crypto";

const normalize = (value) => typeof value === "string" ? value.trim().toLowerCase() : null;

function digest(value) {
  return createHash("sha256").update(value).digest("hex").slice(0, 16);
}

function duplicateGroups(users, field) {
  const groups = new Map();
  for (const user of users) {
    const key = normalize(user[field]);
    if (!key) continue;
    const ids = groups.get(key) ?? [];
    ids.push(user.id);
    groups.set(key, ids);
  }

  return [...groups.entries()]
    .filter(([, ids]) => ids.length > 1)
    .map(([key, userIds]) => ({
      keyFingerprint: digest(key),
      userIds: userIds.sort(),
      count: userIds.length,
    }))
    .sort((a, b) => a.keyFingerprint.localeCompare(b.keyFingerprint));
}

/**
 * Build a PII-minimized, report-only reconciliation result.
 *
 * This function never matches records across systems by email, never mutates
 * records, and never treats a canonicalAccountId as proof of ownership.
 */
export function buildReconciliationReport(users) {
  const duplicateEmails = duplicateGroups(users, "email");
  const duplicateUsernames = duplicateGroups(users, "username");
  const duplicateEmailIds = new Set(duplicateEmails.flatMap((group) => group.userIds));
  const duplicateUsernameIds = new Set(duplicateUsernames.flatMap((group) => group.userIds));

  const accounts = users
    .map((user) => {
      const providers = [...new Set((user.identityLinks ?? []).map((link) => link.provider.toLowerCase()))].sort();
      const hasFirebaseLink = providers.includes("firebase");
      const hasCanonicalMapping = Boolean(user.canonicalAccountId);
      const flags = [];

      if (duplicateEmailIds.has(user.id)) flags.push("DUPLICATE_NORMALIZED_EMAIL");
      if (duplicateUsernameIds.has(user.id)) flags.push("DUPLICATE_NORMALIZED_USERNAME");
      if (!hasCanonicalMapping) flags.push("MISSING_CANONICAL_MAPPING");
      if (!hasFirebaseLink) flags.push("MISSING_FIREBASE_PROVIDER_LINK");

      let identityState = "UNLINKED";
      if (hasCanonicalMapping && hasFirebaseLink) identityState = "MAPPING_AND_FIREBASE_LINK_PRESENT";
      else if (hasCanonicalMapping) identityState = "CANONICAL_MAPPING_ONLY";
      else if (hasFirebaseLink) identityState = "FIREBASE_LINK_ONLY";

      return {
        userId: user.id,
        identityState,
        providerNames: providers,
        counts: {
          contributions: user._count?.contributions ?? 0,
          profiles: user.profile ? 1 : 0,
          validationRecords: user._count?.validationRecords ?? 0,
          sessions: user._count?.sessions ?? 0,
        },
        reviewFlags: flags,
      };
    })
    .sort((a, b) => a.userId.localeCompare(b.userId));

  return {
    reportVersion: 1,
    mode: "READ_ONLY",
    generatedAt: new Date().toISOString(),
    externalSystems: {
      canonicalBackend: "NOT_QUERIED",
      firebaseAdminDirectory: "NOT_QUERIED",
      note: "No cross-system identity match was attempted. Email equality is not proof of account ownership.",
    },
    summary: {
      websiteUsers: users.length,
      usersWithCanonicalMapping: users.filter((user) => Boolean(user.canonicalAccountId)).length,
      usersWithFirebaseProviderLink: users.filter((user) =>
        (user.identityLinks ?? []).some((link) => link.provider.toLowerCase() === "firebase")
      ).length,
      usersRequiringReview: accounts.filter((account) => account.reviewFlags.length > 0).length,
      duplicateNormalizedEmailGroups: duplicateEmails.length,
      duplicateNormalizedUsernameGroups: duplicateUsernames.length,
    },
    duplicateGroups: {
      normalizedEmails: duplicateEmails,
      normalizedUsernames: duplicateUsernames,
    },
    accounts,
    safety: {
      databaseWrites: 0,
      passwordsOrHashesExported: false,
      sessionTokensOrHashesExported: false,
      providerSubjectsExported: false,
      automaticAccountMerges: 0,
      contributionOwnershipChanges: 0,
    },
  };
}
