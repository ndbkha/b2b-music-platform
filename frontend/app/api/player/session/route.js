import { NextResponse } from "next/server";
import {
  backendUrl,
  errorResponse,
  sessionCookie,
  validOrigin,
} from "../../../../lib/player-server";
export async function POST(request) {
  if (!validOrigin(request))
    return errorResponse("Nguồn yêu cầu không hợp lệ.", 403);
  const authorization = request.headers.get("authorization");
  if (
    !/^Bearer [^\s;]+$/.test(authorization || "") ||
    authorization.length > 8192
  )
    return errorResponse("Vui lòng đăng nhập trước khi phát nhạc.", 401);
  try {
    const response = await fetch(`${backendUrl}/api/auth/me`, {
      headers: { Authorization: authorization },
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
      redirect: "error",
    });
    if (!response.ok)
      return errorResponse(
        "Phiên đăng nhập không hợp lệ hoặc đã hết hạn.",
        response.status,
      );
    const output = NextResponse.json({ ready: true });
    output.cookies.set(sessionCookie, authorization.slice(7), {
      httpOnly: true,
      sameSite: "strict",
      secure: new URL(request.url).protocol === "https:",
      path: "/api/player",
      maxAge: 3600,
    });
    output.headers.set("Cache-Control", "no-store");
    return output;
  } catch {
    return errorResponse("Không kết nối được máy chủ xác thực.");
  }
}
export async function DELETE(request) {
  if (!validOrigin(request))
    return errorResponse("Nguồn yêu cầu không hợp lệ.", 403);
  const response = NextResponse.json({ ready: false });
  response.cookies.set(sessionCookie, "", {
    httpOnly: true,
    sameSite: "strict",
    path: "/api/player",
    maxAge: 0,
  });
  return response;
}
