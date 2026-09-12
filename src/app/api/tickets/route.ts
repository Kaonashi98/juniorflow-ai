import { NextResponse } from "next/server";
import { profileInputSchema } from "@/schemas";
import { errorResponse, PublicApiError } from "@/lib/api-errors";
import { readJsonBody } from "@/lib/http";
import { generateTicket } from "@/lib/openai.server";
import { enforceRateLimit } from "@/lib/rate-limit";
import { rejectAutomatedRequest } from "@/lib/botid.server";
import { requireAiAccess } from "@/lib/access.server";
import { requireSameOrigin } from "@/lib/request-security";
import { completeTicket, releaseTicket, reserveTicket } from "@/lib/generation-idempotency";
import type { GeneratedTicket } from "@/schemas";
import { requestFingerprint } from "@/lib/request-fingerprint.server";
import { z } from "zod";

export const runtime = "nodejs";
export const maxDuration = 300;
const idempotencyKeySchema = z.string().uuid();

export async function POST(request: Request) {
  let idempotencyKey: string | null = null;
  let ownsReservation = false;
  try {
    await rejectAutomatedRequest();
    requireSameOrigin(request);
    requireAiAccess(request);
    enforceRateLimit(request, "tickets", 8);
    const body = await readJsonBody(request);
    const parsed = profileInputSchema.safeParse(body);

    if (!parsed.success) {
      throw new PublicApiError(
        "INVALID_INPUT",
        parsed.error.issues[0]?.message ?? "Invalid profile.",
        400,
        false,
      );
    }

    const parsedKey = idempotencyKeySchema.safeParse(
      request.headers.get("idempotency-key"),
    );
    if (!parsedKey.success) {
      throw new PublicApiError("INVALID_INPUT", "A valid idempotency key is required.", 400, false);
    }
    idempotencyKey = parsedKey.data;
    const fingerprint = requestFingerprint(parsed.data);

    const reservation = reserveTicket<GeneratedTicket>(idempotencyKey, fingerprint);
    if (reservation.status === "conflict") {
      throw new PublicApiError(
        "IDEMPOTENCY_CONFLICT",
        "This idempotency key was already used for a different request.",
        409,
        false,
      );
    }
    if (reservation.status === "completed") {
      return NextResponse.json({ ticket: reservation.value });
    }
    if (reservation.status === "pending") {
      throw new PublicApiError("GENERATION_IN_PROGRESS", "This ticket generation is already in progress.", 409, true);
    }
    ownsReservation = true;

    const ticket = await generateTicket(parsed.data);
    completeTicket(idempotencyKey, fingerprint, ticket);
    return NextResponse.json({ ticket });
  } catch (error) {
    if (idempotencyKey && ownsReservation) releaseTicket(idempotencyKey);
    return errorResponse(error);
  }
}
