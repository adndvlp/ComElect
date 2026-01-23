import { NextRequest, NextResponse } from "next/server";
import { getPayload } from "payload";
import config from "@/payload.config";

// GET - Obtener carrito del usuario
export async function GET(req: NextRequest) {
  try {
    const payload = await getPayload({ config });
    const token = req.cookies.get("payload-token")?.value;

    if (!token) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 });
    }

    const authResult = await payload.auth({ headers: req.headers });
    if (!authResult.user) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 });
    }

    const carts = await payload.find({
      collection: "cart",
      where: {
        user: {
          equals: authResult.user.id,
        },
      },
      depth: 2,
    });

    if (carts.docs.length === 0) {
      return NextResponse.json({ items: [] });
    }

    return NextResponse.json(carts.docs[0]);
  } catch (error: any) {
    console.error("Error obteniendo carrito:", error);
    return NextResponse.json(
      { error: "Error obteniendo carrito" },
      { status: 500 },
    );
  }
}

// POST - Actualizar carrito del usuario
export async function POST(req: NextRequest) {
  try {
    const payload = await getPayload({ config });
    const token = req.cookies.get("payload-token")?.value;

    if (!token) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 });
    }

    const authResult = await payload.auth({ headers: req.headers });
    if (!authResult.user) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 });
    }

    const { items } = await req.json();

    // Buscar carrito existente
    const existingCarts = await payload.find({
      collection: "cart",
      where: {
        user: {
          equals: authResult.user.id,
        },
      },
    });

    let cart;
    if (existingCarts.docs.length > 0) {
      // Actualizar carrito existente
      cart = await payload.update({
        collection: "cart",
        id: existingCarts.docs[0].id,
        data: {
          items,
        },
      });
    } else {
      // Crear nuevo carrito
      cart = await payload.create({
        collection: "cart",
        data: {
          user: authResult.user.id,
          items,
        },
      });
    }

    return NextResponse.json(cart);
  } catch (error: any) {
    console.error("Error actualizando carrito:", error);
    return NextResponse.json(
      { error: "Error actualizando carrito" },
      { status: 500 },
    );
  }
}

// DELETE - Limpiar carrito
export async function DELETE(req: NextRequest) {
  try {
    const payload = await getPayload({ config });
    const token = req.cookies.get("payload-token")?.value;

    if (!token) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 });
    }

    const authResult = await payload.auth({ headers: req.headers });
    if (!authResult.user) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 });
    }

    const existingCarts = await payload.find({
      collection: "cart",
      where: {
        user: {
          equals: authResult.user.id,
        },
      },
    });

    if (existingCarts.docs.length > 0) {
      await payload.update({
        collection: "cart",
        id: existingCarts.docs[0].id,
        data: {
          items: [],
        },
      });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Error limpiando carrito:", error);
    return NextResponse.json(
      { error: "Error limpiando carrito" },
      { status: 500 },
    );
  }
}
