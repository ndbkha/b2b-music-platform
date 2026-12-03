export const ROLES = {
  admin: {
    label: "Quản trị viên nền tảng",
    description: "Nhân sự công ty quản lý nhạc, nghệ sĩ và giao dịch bản quyền.",
    home: "/admin",
  },
  artist: {
    label: "Nghệ sĩ",
    description: "Đăng tải nhạc và cung cấp quyền sử dụng bản quyền.",
    home: "/app/uploads",
  },
  client: {
    label: "Khách hàng",
    description: "Thuê bản quyền và phát nhạc đã được cấp phép.",
    home: "/app/library",
  },
};

export function normalizeRole(role) {
  const normalized = String(role || "").trim().toLowerCase();
  if (normalized === "artist") return "artist";
  if (normalized === "admin") return "admin";
  return "client";
}

export function getRoleConfig(role) {
  return ROLES[normalizeRole(role)];
}
