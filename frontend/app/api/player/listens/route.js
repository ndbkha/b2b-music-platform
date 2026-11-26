import {
  backendUrl,
  errorResponse,
  headersFor,
  validOrigin,
} from "../../../../lib/player-server";
export async function POST(request) {
  if (!validOrigin(request))
    return errorResponse("Nguồn yêu cầu không hợp lệ.", 403);
  let body;
  try {
    body = await request.json();
  } catch {
    return errorResponse("Dữ liệu không hợp lệ.", 400);
  }
  if (
    !body ||
    !/^\d+$/.test(String(body.track_id)) ||
    !/^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i.test(
      body.playback_id || "",
    ) ||
    !Number.isFinite(body.played_seconds) ||
    body.played_seconds <= 30 ||
    body.played_seconds > 86400
  )
    return errorResponse("Lượt nghe chưa đạt 30 giây hợp lệ.", 400);
  try {
    const headers = headersFor(request);
    headers.set("Content-Type", "application/json");
    headers.set("Idempotency-Key", body.playback_id);
    const upstream = await fetch(
      `${backendUrl}${process.env.PLAYER_TRACKING_PATH || "/api/v1/track-play"}`,
      {
        method: "POST",
        headers,
        body: JSON.stringify({
          track_id: body.track_id,
          playback_id: body.playback_id,
          played_seconds: body.played_seconds,
        }),
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(15000),
      },
    );
    if (!upstream.ok)
      return errorResponse(
        upstream.status === 404
          ? "Backend chưa cung cấp API ghi nhận lượt nghe."
          : "Chưa ghi nhận được lượt nghe. Hệ thống sẽ thử lại.",
        upstream.status,
      );
    const payload = await upstream.json();
    return Response.json(
      { recorded: payload.data?.recorded === true, capped: payload.data?.capped === true },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return errorResponse("Chưa gửi được lượt nghe. Hệ thống sẽ thử lại.");
  }
}
