import { NextResponse } from "next/server";
import { cookies } from "next/headers";

const COOKIE = "kd_canonical_session";

export async function POST() {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE)?.value;
  const apiUrl = process.env.KDA_CANONICAL_API_URL?.replace(/\/$/, "");

  if (token && apiUrl) {
    await fetch(`${apiUrl}/api/v1/auth/logout`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    }).catch(() => undefined);
  }

  cookieStore.delete(COOKIE);
  return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
