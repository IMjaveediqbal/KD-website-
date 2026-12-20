import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ user: null }, {
      status: 401,
      headers: { "Cache-Control": "no-store, private" },
    });
  }

  return NextResponse.json({
    user: {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      username: user.username,
      role: user.role,
      contributorLevel: user.contributorLevel,
      profile: user.profile ? {
        dialect: user.profile.dialect,
        region: user.profile.region,
      } : null,
    },
  }, { headers: { "Cache-Control": "no-store, private" } });
}
