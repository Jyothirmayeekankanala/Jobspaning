import { NextResponse, type NextRequest } from "next/server";
import { deleteApplication, setStatus } from "@/lib/db";
import { AdId, errorResponse, PatchBody } from "../shared";

type Ctx = { params: Promise<{ adId: string }> };

export async function PATCH(req: NextRequest, { params }: Ctx) {
  const id = AdId.safeParse((await params).adId);
  const body = PatchBody.safeParse(await req.json().catch(() => null));
  if (!id.success || !body.success) return NextResponse.json({ error: "Invalid ad id or status" }, { status: 400 });

  try {
    const row = await setStatus(id.data, body.data.status);
    return row ? NextResponse.json(row) : NextResponse.json({ error: "Not in My applications" }, { status: 404 });
  } catch (err) {
    return errorResponse("PATCH", err);
  }
}

export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const id = AdId.safeParse((await params).adId);
  if (!id.success) return NextResponse.json({ error: "Invalid ad id" }, { status: 400 });

  try {
    return (await deleteApplication(id.data))
      ? new NextResponse(null, { status: 204 })
      : NextResponse.json({ error: "Not in My applications" }, { status: 404 });
  } catch (err) {
    return errorResponse("DELETE", err);
  }
}
