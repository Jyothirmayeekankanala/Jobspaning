import { NextResponse, type NextRequest } from "next/server";
import { insertApplication } from "@/lib/db";
import { getAd } from "@/lib/jobtech/client";
import { enrichAd } from "@/lib/jobtech/enrich";
import { errorResponse, PostBody } from "./shared";

/** Mark an ad as applied. The browser sends only the id; the ad itself comes from JobSearch, cleaned on the server. */
export async function POST(req: NextRequest) {
  const parsed = PostBody.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid body", details: parsed.error.flatten() }, { status: 400 });

  try {
    const ad = await getAd(parsed.data.adId);
    if (!ad) return NextResponse.json({ error: "This ad no longer exists on Platsbanken." }, { status: 404 });
    const row = await insertApplication({
      adId: ad.id,
      headline: ad.headline,
      employer: ad.employer?.name ?? null,
      url: ad.webpage_url ?? null,
      contacts: (ad.application_contacts ?? []).map(({ name, email, telephone }) => ({ name, email, telephone })),
      descriptionHtml: enrichAd(ad).descriptionHtml,
    });
    return NextResponse.json(row);
  } catch (err) {
    return errorResponse("POST", err);
  }
}
