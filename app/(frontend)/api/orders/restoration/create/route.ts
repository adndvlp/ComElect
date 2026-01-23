import { NextRequest, NextResponse } from "next/server";
import { getPayloadHMR } from "@payloadcms/next/utilities";
import configPromise from "@payload-config";
import { cookies } from "next/headers";

export async function POST(req: NextRequest) {
  try {
    const payload = await getPayloadHMR({ config: configPromise });

    const {
      name,
      email,
      phone,
      jerseyTeam,
      jerseyYear,
      condition,
      serviceType,
      description,
    } = await req.json();

    // Validar campos requeridos
    if (
      !name ||
      !email ||
      !phone ||
      !jerseyTeam ||
      !condition ||
      !serviceType ||
      !description
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Todos los campos requeridos deben ser completados",
        },
        { status: 400 },
      );
    }

    // Verificar si hay un usuario autenticado
    const cookieStore = await cookies();
    const token = cookieStore.get("payload-token");
    let customer = null;

    if (token) {
      try {
        const { user } = await payload.auth({ headers: req.headers });
        if (user) {
          customer = user.id;
        }
      } catch (error) {
        console.log("No authenticated user");
      }
    }

    // Crear orden de restauración
    const restorationOrder = await payload.create({
      collection: "restoration-orders",
      data: {
        customer: customer || undefined,
        guestName: !customer ? name : undefined,
        guestEmail: !customer ? email : undefined,
        guestPhone: !customer ? phone : undefined,
        jerseyTeam,
        jerseyYear: jerseyYear || undefined,
        condition,
        serviceType,
        description,
        status: "pending_review",
      },
    });

    return NextResponse.json({
      success: true,
      message: "Solicitud de restauración creada exitosamente",
      orderId: restorationOrder.id,
    });
  } catch (error) {
    console.error("Error creating restoration order:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Error al crear la solicitud de restauración",
      },
      { status: 500 },
    );
  }
}
