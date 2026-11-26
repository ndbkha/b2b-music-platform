import { NextResponse } from "next/server";
import {
  backendUrl,
  errorResponse,
  sessionCookie,
  deviceCookie,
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
    let playbackId = null;
    const body = await request.json().catch(() => null);
    if (body?.track_id && body.count_plays === true) {
      const started = await fetch(`${backendUrl}/api/v1/play-sessions`, {
        method: 'POST', headers: { Authorization: authorization, 'Content-Type': 'application/json' },
        body: JSON.stringify({track_id: body.track_id,device_id:body.device_id}), cache: 'no-store',
        signal: AbortSignal.timeout(15000), redirect: 'error',
      });
      const payload = await started.json();
      if (!started.ok) return errorResponse(payload.error || 'Không thể tạo phiên nghe.', started.status);
      playbackId = payload.data.playback_id;
    }
    const output = NextResponse.json({ ready: true, playback_id: playbackId });
    output.cookies.set(sessionCookie, authorization.slice(7), {
      httpOnly: true,
      sameSite: "strict",
      secure: new URL(request.url).protocol === "https:",
      path: "/api/player",
      maxAge: 3600,
    });
    if(playbackId)output.cookies.set(deviceCookie,body.device_id,{httpOnly:true,sameSite:'strict',secure:new URL(request.url).protocol==='https:',path:'/api/player',maxAge:3600});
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
  response.cookies.set(deviceCookie,"",{httpOnly:true,sameSite:'strict',path:'/api/player',maxAge:0});
  return response;
}
