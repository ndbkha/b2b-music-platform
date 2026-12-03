import {
  backendUrl,
  errorResponse,
  headersFor,
} from "../../../../../../lib/player-server";
export const dynamic = "force-dynamic";
export async function GET(request, { params }) {
  const { id } = await params;
  if (!/^\d+$/.test(id))
    return errorResponse("Mã bài hát không hợp lệ.", 400);
  try {
    const headers = headersFor(request);
    if (request.headers.has("range"))
      headers.set("Range", request.headers.get("range"));
    const template = process.env.PLAYER_STREAM_PATH || "/api/tracks/:id/stream";
    const upstream = await fetch(
      `${backendUrl}${template.replace(":id", id)}`,
      { headers, cache: "no-store", redirect: "error", signal: request.signal },
    );
    if (!upstream.ok && upstream.status !== 416)
      return errorResponse(
        upstream.status === 404
          ? "Backend chưa cung cấp stream cho bài hát này."
          : "Không thể phát bài hát. Kiểm tra quyền truy cập và gói sử dụng.",
        upstream.status,
      );
    const output = new Headers({
      "Cache-Control": "private, no-store",
      "Content-Disposition": "inline",
      "X-Content-Type-Options": "nosniff",
    });
    for (const key of [
      "content-type",
      "content-length",
      "content-range",
      "accept-ranges",
    ])
      if (upstream.headers.has(key)) output.set(key, upstream.headers.get(key));
    return new Response(upstream.body, {
      status: upstream.status,
      headers: output,
    });
  } catch {
    return errorResponse("Không kết nối được máy chủ âm nhạc.");
  }
}
