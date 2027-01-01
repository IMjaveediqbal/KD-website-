import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const allowed = new Set(["VALIDATOR","EXPERT","ADMIN","SUPER_ADMIN"]);
const decisions = new Set(["VALIDATE","NEEDS_CORRECTION","REJECT","EXPERT_REVIEW","DUPLICATE"]);
const awaitingReview = ["SUBMITTED","UNDER_REVIEW","EXPERT_REVIEW"] as const;
const notAwaitingReview = () => NextResponse.json({ error: "Contribution is not awaiting validation." }, { status: 409 });

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user || !allowed.has(user.role)) return NextResponse.json({ error: "Validator access required." }, { status: 403 });
  const { id } = await context.params;
  const body = await request.json().catch(() => null) as { decision?: string; notes?: string } | null;
  if (!body || !body.decision || !decisions.has(body.decision) || (body.notes && body.notes.length > 4000)) return NextResponse.json({ error: "Invalid validation decision." }, { status: 400 });
  const decision = body.decision;
  const item = await prisma.contribution.findUnique({ where: { id } });
  if (!item) return NextResponse.json({ error: "Contribution not found." }, { status: 404 });
  if (item.userId === user.id) return NextResponse.json({ error: "You cannot review your own contribution." }, { status: 403 });
  if (!(awaitingReview as readonly string[]).includes(item.status)) return notAwaitingReview();

  const nextStatus = body.decision === "VALIDATE" ? "VALIDATED" : body.decision === "NEEDS_CORRECTION" ? "NEEDS_CORRECTION" : body.decision === "REJECT" ? "REJECTED" : body.decision === "EXPERT_REVIEW" ? "EXPERT_REVIEW" : "DUPLICATE";
  let updated;
  try {
    updated = await prisma.$transaction(async tx => {
      // The status condition makes the decision atomic: if another reviewer decided first, this
      // update matches nothing (P2025) and no second validation record is written.
      const contribution = await tx.contribution.update({
        where: { id, status: { in: [...awaitingReview] } },
        data: {
          status: nextStatus,
          validatedAt: nextStatus === "VALIDATED" ? new Date() : null,
          validatedBy: nextStatus === "VALIDATED" ? user.id : null,
          rejectionReason: nextStatus === "REJECTED" ? (body.notes || "Rejected during validation.") : null,
          correctionNote: nextStatus === "NEEDS_CORRECTION" ? (body.notes || "Correction requested.") : null,
        },
        select: { id:true, status:true, validatedAt:true, validatedBy:true, rejectionReason:true, correctionNote:true },
      });
      await tx.validationRecord.create({ data: { contributionId: id, validatorId: user.id, decision, notes: body.notes || null } });
      await tx.auditLog.create({ data: { actorId: user.id, action: "CONTRIBUTION_VALIDATION", targetType: "Contribution", targetId: id, metadata: { decision } } });
      return contribution;
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") return notAwaitingReview();
    throw error;
  }
  return NextResponse.json({ contribution: updated });
}
