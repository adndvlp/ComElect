import { NextRequest, NextResponse } from "next/server";
import { getPayload } from "payload";
import config from "@/payload.config";

export async function GET(req: NextRequest) {
  try {
    const token = req.cookies.get("payload-token")?.value;

    if (!token) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 });
    }

    const payload = await getPayload({ config });

    // Get current user
    const { user } = await payload.auth({ headers: req.headers });

    if (!user) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 });
    }

    // Fetch user's orders
    const orders = await payload.find({
      collection: "orders",
      where: {
        customer: {
          equals: user.id,
        },
      },
      depth: 2,
      sort: "-createdAt",
    });

    return NextResponse.json({
      success: true,
      orders: orders.docs,
    });
  } catch (error: any) {
    console.error("Error fetching orders:", error);
    return NextResponse.json(
      { error: error.message || "Error al obtener las órdenes" },
      { status: 500 },
    );
  }
}
