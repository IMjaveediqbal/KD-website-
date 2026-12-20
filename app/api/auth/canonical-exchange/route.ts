import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";

const COOKIE = "kd_canonical_session";
const SESSION_MAX_AGE = 12 * 60 * 60;

type ExchangeResponse = {
  access_token: string;
  expires_at: string;
  email?: string | null;
  email_verified?: boolean;
  contributor: {
    id: string;
    display_name: string | null;
    role: string;
    contributor_level: number;
  };
};

export async function POST(request: Request) {
  const apiUrl = process.env.KDA_CANONICAL_API_URL?.replace(/\/$/, "");
  if (!apiUrl) {
    return NextResponse.json({ error: "Canonical identity service is not configured." }, { status: 503 });
  }

  try {
    const body: unknown = await request.json();
    const idToken =
      typeof body === "object" && body !== null && "idToken" in body &&
      typeof body.idToken === "string" ? body.idToken : "";
    if (!idToken || idToken.length > 8192) {
      return NextResponse.json({ error: "A valid Firebase sign-in is required." }, { status: 400 });
    }

    const exchange = await fetch(`${apiUrl}/api/v1/auth/firebase/exchange`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ id_token: idToken }),
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    if (!exchange.ok) {
      return NextResponse.json(
        { error: exchange.status === 401 ? "Firebase sign-in could not be verified." : "Canonical sign-in is temporarily unavailable." },
        { status: exchange.status === 401 ? 401 : exchange.status === 403 ? 403 : 503 },
      );
    }

    const session = (await exchange.json()) as ExchangeResponse;
    const email = session.email?.trim().toLowerCase();
    if (!session.access_token || !session.contributor?.id || !email || session.email_verified !== true) {
      if (session.access_token) {
        await fetch(`${apiUrl}/api/v1/auth/logout`, {
          method: "POST",
          headers: { Authorization: `Bearer ${session.access_token}` },
          cache: "no-store",
        }).catch(() => undefined);
      }
      return NextResponse.json(
        { error: "Verify your Firebase email address before using the KDA Website." },
        { status: 403 },
      );
    }

    let user = await prisma.user.findUnique({
      where: { canonicalAccountId: session.contributor.id },
      select: { id: true },
    });

    if (!user) {
      const emailOwner = await prisma.user.findUnique({
        where: { email },
        select: { id: true, canonicalAccountId: true },
      });
      if (emailOwner) {
        await fetch(`${apiUrl}/api/v1/auth/logout`, {
          method: "POST",
          headers: { Authorization: `Bearer ${session.access_token}` },
          cache: "no-store",
        }).catch(() => undefined);
        return NextResponse.json(
          { error: "This email belongs to an existing Website account. Secure legacy-account linking is required; no accounts were merged." },
          { status: 409 },
        );
      }

      user = await prisma.user.create({
        data: {
          email,
          emailVerifiedAt: new Date(),
          displayName: session.contributor.display_name,
          canonicalAccountId: session.contributor.id,
          role: "CONTRIBUTOR",
          contributorLevel: session.contributor.contributor_level,
          profile: { create: { preferredUiLanguage: "en" } },
        },
        select: { id: true },
      });
    }

    const cookieStore = await cookies();
    cookieStore.set(COOKIE, session.access_token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_MAX_AGE,
    });

    return NextResponse.json({ ok: true, userId: user.id }, {
      headers: { "Cache-Control": "no-store, private" },
    });
  } catch {
    return NextResponse.json({ error: "Unable to complete canonical sign-in." }, { status: 503 });
  }
}
