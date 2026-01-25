import { NextResponse } from "next/server";
import { getPayload } from "payload";
import config from "@/payload.config";

export async function GET() {
  try {
    const payload = await getPayload({ config });

    const settings = await payload.findGlobal({
      slug: "site-settings",
    });

    return NextResponse.json({
      shipping: {
        cost: settings.shipping?.cost || 150,
        freeShippingThreshold: settings.shipping?.freeShippingThreshold || 0,
      },
      tax: {
        rate: (settings.tax?.rate || 16) / 100, // Convert to decimal
        included: settings.tax?.included || false,
      },
    });
  } catch (error) {
    console.error("Error fetching site settings:", error);
    // Return defaults if error
    return NextResponse.json({
      shipping: {
        cost: 150,
        freeShippingThreshold: 0,
      },
      tax: {
        rate: 0.16,
        included: false,
      },
    });
  }
}
