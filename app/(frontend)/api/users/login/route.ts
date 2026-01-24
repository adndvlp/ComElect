import { NextRequest, NextResponse } from "next/server";
import { getPayload } from "payload";
import config from "@/payload.config";

export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get("content-type") || "";
    let email: string;
    let password: string;

    // Handle multipart/form-data (from Payload admin or forms)
    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const payloadData = formData.get("_payload");

      if (typeof payloadData === "string") {
        const parsed = JSON.parse(payloadData);
        email = parsed.email;
        password = parsed.password;
      } else {
        return NextResponse.json(
          { error: "Datos de formulario inválidos" },
          { status: 400 },
        );
      }
    }
    // Handle application/json
    else if (contentType.includes("application/json")) {
      const body = await req.json();
      email = body.email;
      password = body.password;
    }
    // Unsupported content type
    else {
      return NextResponse.json(
        { error: "Content-Type no soportado" },
        { status: 400 },
      );
    }

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email y contraseña son requeridos" },
        { status: 400 },
      );
    }

    const payload = await getPayload({ config });

    // Login with Payload
    const result = await payload.login({
      collection: "users",
      data: { email, password },
    });

    if (!result.token || !result.user) {
      return NextResponse.json(
        { error: "Credenciales inválidas" },
        { status: 401 },
      );
    }

    // Create response with token in cookie
    const response = NextResponse.json({
      success: true,
      user: {
        id: result.user.id,
        email: result.user.email,
        firstName: result.user.firstName,
        lastName: result.user.lastName,
        role: result.user.role,
      },
    });

    // Set HTTP-only cookie
    response.cookies.set("payload-token", result.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7, // 7 days
      path: "/",
    });

    return response;
  } catch (error: any) {
    console.error("Login error:", error);
    return NextResponse.json(
      { error: error.message || "Error al iniciar sesión" },
      { status: 500 },
    );
  }
}
