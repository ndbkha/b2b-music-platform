import { api } from "./api.js";
import { normalizeRole } from "./roles.js";

const UI_STATUS = { PENDING: "pending", APPROVED: "published", REJECTED: "rejected" };

function trackList(response) {
  const rows = Array.isArray(response) ? response : response?.data;
  if (!Array.isArray(rows)) throw new Error("Danh sách bài hát không hợp lệ.");
  return rows.map((row) => ({
    ...row,
    artist: row.artist_name ?? row.artist,
    file_size_bytes: Number(row.file_size_bytes) || 0,
    status: UI_STATUS[row.status] ?? row.status,
  }));
}

export async function loadPendingTracks() {
  return trackList(await api.get("/api/admin/tracks?status=PENDING"));
}

export async function loadLibraryTracks({ role, status = "all", search = "" }) {
  const normalizedRole = normalizeRole(role);
  const path = normalizedRole === "artist" ? "/api/artist/tracks"
    : normalizedRole === "admin" ? "/api/admin/tracks" : "/api/tracks";
  const tracks = trackList(await api.get(path));
  const query = search.trim().toLocaleLowerCase("vi");
  return tracks.filter((track) =>
    (status === "all" || track.status === status) &&
    (!query || `${track.title} ${track.artist || ""}`.toLocaleLowerCase("vi").includes(query)),
  );
}

export async function reviewTrack(id, status, rejectionReason = "", rightsConfirmed = false) {
  const backendStatus = { published: "APPROVED", rejected: "REJECTED" }[status];
  if (!backendStatus) throw new Error("Trạng thái duyệt không hợp lệ.");
  const reason = rejectionReason.trim();
  if (status === "rejected" && !reason) throw new Error("Lý do từ chối là bắt buộc.");
  return api.patch(`/api/admin/tracks/${id}/status`, {
    status: backendStatus,
    ...(status === "published" ? { rights_confirmed: rightsConfirmed } : {}),
    rejection_reason: status === "rejected" ? reason : null,
  });
}
