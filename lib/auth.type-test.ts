// Compile-time guard, checked by `npm run typecheck`: the signed-in user object that routes
// return to the browser must never include the password hash. If a change loads it again,
// the expect-error directive below goes unused and type checking fails.
import type { getCurrentUser } from "./auth";

type CurrentUser = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;

// @ts-expect-error passwordHash is omitted from every query by default (lib/prisma.ts).
export type CurrentUserPasswordHash = CurrentUser["passwordHash"];
