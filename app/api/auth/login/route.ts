import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { compare, hash } from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { createSession } from "@/lib/auth";
import { loginSchema } from "@/lib/validation";

// Compared against when no usable account exists, so the response time does not reveal
// whether an email address is registered.
const unknownAccountHash = hash(randomBytes(32).toString("hex"), 12);

export async function POST(request: Request) {
  try {
    const parsed = loginSchema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ error: "Invalid email or password." }, { status: 400 });

    const user = await prisma.user.findUnique({
      where: { email: parsed.data.email.toLowerCase() },
      omit: { passwordHash: false },
    });
    const passwordMatches = await compare(parsed.data.password, user?.passwordHash ?? (await unknownAccountHash));
    if (!user?.passwordHash || !passwordMatches || user.status !== "ACTIVE") {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    await createSession(user.id);
    return NextResponse.json({
      user: { id: user.id, email: user.email, displayName: user.displayName, username: user.username, role: user.role },
    });
  } catch {
    return NextResponse.json({ error: "Unable to sign in." }, { status: 500 });
  }
}
