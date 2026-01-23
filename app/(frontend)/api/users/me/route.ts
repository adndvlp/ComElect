import { NextRequest, NextResponse } from "next/server";
import { getPayload } from "payload";
import config from "@/payload.config";

export async function GET(req: NextRequest) {
  try {
    const token = req.cookies.get("payload-token")?.value;

    if (!token) {
      return NextResponse.json({ user: null });
    }

    const payload = await getPayload({ config });

    // Verify token and get user
    const { user } = await payload.auth({ headers: req.headers });

    if (!user) {
      return NextResponse.json({ user: null });
    }

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ user: null });
  }
}
