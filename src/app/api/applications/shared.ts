import { NextResponse } from "next/server";
import { z } from "zod";
import { STATUSES } from "@/lib/applications";
import { DbNotConfigured } from "@/lib/db";
import { JobTechError } from "@/lib/jobtech/client";

// shortcut: no login, anyone who can open the app can change the list; add auth before deploying.

export const AdId = z.string().regex(/^\d{1,20}$/, "Not a JobSearch ad id");
export const PostBody = z.object({ adId: AdId });
export const PatchBody = z.object({ status: z.enum(STATUSES) });

export function errorResponse(where: string, err: unknown) {
  if (err instanceof DbNotConfigured) {
    return NextResponse.json({ error: "Application tracking is not set up." }, { status: 503 });
  }
  console.error(`[api/applications] ${where}`, err);
  if (err instanceof JobTechError) {
    return NextResponse.json({ error: "Could not reach JobSearch. Try again in a moment." }, { status: 502 });
  }
  return NextResponse.json({ error: "Could not save. Try again in a moment." }, { status: 500 });
}
