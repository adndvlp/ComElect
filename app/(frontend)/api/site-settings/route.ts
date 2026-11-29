import { NextResponse } from "next/server";
import { getPayload } from "payload";
import config from "@/payload.config";

export async function GET() {
  try {
    const payload = await getPayload({ config });

    const settings = await payload.findGlobal({
      slug: "site-settings",
      overrideAccess: false,
      select: { shipping: true },
    });

    return NextResponse.json({
      shipping: {
        cost: settings.shipping?.cost ?? 150,
        freeShippingThreshold: settings.shipping?.freeShippingThreshold ?? 0,
      },
    });
  } catch {
    // Return defaults if error
    return NextResponse.json({
      shipping: {
        cost: 150,
        freeShippingThreshold: 0,
      },
    });
  }
}
