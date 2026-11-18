import { redirect } from "next/navigation";

/* Kho chứng nhận thật nằm trong khu vực đã đăng nhập và lấy dữ liệu từ API. */
export default function StorefrontCertificatesRedirect() {
  redirect("/app/certificates");
}
