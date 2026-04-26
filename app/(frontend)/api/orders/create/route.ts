import { NextRequest, NextResponse } from "next/server";
import { getPayload } from "payload";
import config from "@/payload.config";

export async function POST(req: NextRequest) {
  try {
    const payload = await getPayload({ config });
    const data = await req.json();

    const {
      paymentIntentId,
      email,
      firstName,
      lastName,
      phone,
      street,
      city,
      state,
      zipCode,
      country,
      cartItems,
    } = data;

    // Check if user is logged in
    const token = req.cookies.get("payload-token")?.value;
    let currentUser = null;

    if (token) {
      const authResult = await payload.auth({ headers: req.headers });
      currentUser = authResult.user;
    }

    // Validate cart items
    if (!cartItems || cartItems.length === 0) {
      return NextResponse.json(
        { error: "No hay items en el carrito" },
        { status: 400 },
      );
    }

    // Fetch product prices from DB to prevent price tampering
    const productIds = cartItems.map((item: any) => Number(item.id));
    const { docs: dbProducts } = await payload.find({
      collection: "products",
      where: { id: { in: productIds.join(",") as unknown as string } },
      limit: productIds.length,
    });

    const productMap = new Map(
      dbProducts.map((p) => [String(p.id), p]),
    );

    for (const item of cartItems) {
      const dbProduct = productMap.get(String(item.id));
      if (!dbProduct) {
        return NextResponse.json(
          { error: `Producto no encontrado: ${item.id}` },
          { status: 400 },
        );
      }
    }

    // Get site settings for shipping
    const siteSettings = await payload.findGlobal({
      slug: "site-settings",
    });

    const shippingCost = siteSettings.shipping?.cost || 150;

    // Calculate totals using server-side prices
    const subtotal = cartItems.reduce((sum: number, item: any) => {
      const dbProduct = productMap.get(String(item.id))!;
      const itemPrice = dbProduct.price;
      const personalizationPrice =
        item.personalization?.type === "official"
          ? dbProduct.personalizationOfficialPrice || 0
          : item.personalization?.type === "standard"
            ? dbProduct.personalizationStandardPrice || 0
            : 0;
      return sum + (itemPrice + personalizationPrice) * item.quantity;
    }, 0);
    const shipping =
      siteSettings.shipping?.freeShippingThreshold &&
      subtotal >= siteSettings.shipping.freeShippingThreshold
        ? 0
        : shippingCost;
    const total = subtotal + shipping;

    // Create order - differentiate between guest and authenticated users
    const orderData: any = {
      items: cartItems.map((item: any) => {
        const dbProduct = productMap.get(String(item.id))!;
        return {
          product: Number(item.id),
          quantity: item.quantity,
          price: dbProduct.price,
          personalization: item.personalization || undefined,
        };
      }),
      subtotal,
      shipping,
      total,
      shippingAddress: {
        street,
        city,
        state,
        zipCode,
        country,
      },
      billingAddress: {
        street,
        city,
        state,
        zipCode,
        country,
      },
      status: "pending",
      paymentStatus: "completed",
      stripePaymentIntentId: paymentIntentId,
    };

    if (currentUser) {
      // Authenticated user
      orderData.customer = currentUser.id;
    } else {
      // Guest user
      orderData.guestEmail = email;
      orderData.guestName = `${firstName} ${lastName}`;
      orderData.guestPhone = phone;
    }

    const order = await payload.create({
      collection: "orders",
      data: orderData,
    });

    // Limpiar carrito después de crear la orden
    if (currentUser) {
      const carts = await payload.find({
        collection: "cart",
        where: {
          user: {
            equals: currentUser.id,
          },
        },
      });

      if (carts.docs.length > 0) {
        await payload.update({
          collection: "cart",
          id: carts.docs[0].id,
          data: {
            items: [],
          },
        });
      }
    }

    return NextResponse.json({
      success: true,
      orderId: order.id,
      orderNumber: order.orderNumber,
    });
  } catch (error: any) {
    console.error("Error creating order:", error);
    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 },
    );
  }
}
