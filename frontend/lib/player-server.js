export const backendUrl = (
  process.env.BACKEND_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:8080"
).replace(/\/$/, "");
export const deviceCookie = "b2b_player_device";
export const sessionCookie = "b2b_player_token";
export function headersFor(request) {
  const cookie = request.cookies.get(sessionCookie)?.value;
  const headers = new Headers();
  if (cookie) headers.set("Authorization", `Bearer ${cookie}`);
  const device=request.cookies.get(deviceCookie)?.value;
  if(device)headers.set("X-Playback-Device",device);
  if (request.headers.has("cookie"))
    headers.set("Cookie", request.headers.get("cookie"));
  return headers;
}
export function errorResponse(message, status = 502) {
  return Response.json(
    { error: message },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}
export function validOrigin(request) {
  const origin = request.headers.get("origin");
  return origin && origin === new URL(request.url).origin;
}
