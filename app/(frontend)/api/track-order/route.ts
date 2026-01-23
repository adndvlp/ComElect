import { NextRequest, NextResponse } from "next/server";
import { getPayload } from "payload";
import config from "@/payload.config";

export async function POST(req: NextRequest) {
  try {
    const { orderNumber, email } = await req.json();

    if (!orderNumber || !email) {
      return NextResponse.json(
        { error: "Número de pedido y email son requeridos" },
        { status: 400 },
      );
    }

    const payload = await getPayload({ config });

    // Search for order by order number and guest email
    const orders = await payload.find({
      collection: "orders",
      where: {
        and: [
          {
            orderNumber: {
              equals: orderNumber,
            },
          },
          {
            guestEmail: {
              equals: email.toLowerCase(),
            },
          },
        ],
      },
      depth: 2,
    });

    if (!orders.docs || orders.docs.length === 0) {
      return NextResponse.json(
        { error: "No se encontró ningún pedido con esos datos" },
        { status: 404 },
      );
    }

    const order = orders.docs[0];

    return NextResponse.json({
      success: true,
      order: {
        id: order.id,
        orderNumber: order.orderNumber,
        status: order.status,
        paymentStatus: order.paymentStatus,
        total: order.total,
        createdAt: order.createdAt,
        items: order.items,
        shippingAddress: order.shippingAddress,
        trackingNumber: order.trackingNumber,
      },
    });
  } catch (error: any) {
    console.error("Error tracking order:", error);
    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 },
    );
  }
}
