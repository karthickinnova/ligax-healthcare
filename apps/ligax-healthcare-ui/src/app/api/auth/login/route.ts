import { NextResponse } from "next/server";
import {
  validateCredentials,
  createSessionToken,
  COOKIE_NAME,
  MAX_AGE_SECONDS,
} from "@/lib/auth";

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body = await request.json();
    const { username, password } = body as { username?: string; password?: string };

    if (!username || !password) {
      return NextResponse.json(
        { error: "Username and password are required." },
        { status: 400 },
      );
    }

    if (!validateCredentials(username, password)) {
      // Deliberate generic message — do not reveal which field is wrong
      return NextResponse.json(
        { error: "Credentials not recognised. Verify your username and password, or contact your system administrator." },
        { status: 401 },
      );
    }

    const token = await createSessionToken(username);

    const response = NextResponse.json({ success: true });
    response.cookies.set(COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: MAX_AGE_SECONDS,
      path: "/",
    });

    return response;
  } catch {
    return NextResponse.json(
      { error: "An unexpected error occurred." },
      { status: 500 },
    );
  }
}
