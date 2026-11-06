import Link from "next/link";
import { Button, Card } from "@/components/ui";
import {
  IconArrowRight,
  IconChart,
  IconCheck,
  IconCheckCircle,
  IconLibrary,
  IconLogo,
  IconPlaylist,
  IconShield,
  IconUpload,
  IconUsers,
  IconWave,
} from "@/components/icons";

const WORKFLOW = [
  { step: "01", label: "Tải lên", detail: "Đưa nhạc vào một thư viện chung.", icon: IconUpload },
  { step: "02", label: "Duyệt", detail: "Biết rõ bài nào được phép sử dụng.", icon: IconShield },
  { step: "03", label: "Phát", detail: "Gom playlist theo từng không gian.", icon: IconPlaylist },
  { step: "04", label: "Đo lường", detail: "Theo dõi mức sử dụng của tổ chức.", icon: IconChart },
];

const FEATURES = [
  {
    icon: IconLibrary,
    title: "Một thư viện cho cả tổ chức",
    body: "Không còn nhạc nằm rải rác trong Drive, Zalo hay laptop cá nhân. Mọi bản ghi có người phụ trách và trạng thái rõ ràng.",
  },
  {
    icon: IconShield,
    title: "Quy trình duyệt có lý do",
    body: "Bản ghi mới chờ người có quyền duyệt. Nếu bị từ chối, người tải lên nhận được lý do để sửa thay vì mất công đoán.",
  },
  {
    icon: IconUsers,
    title: "Quyền hạn theo vai trò",
    body: "Chủ sở hữu quản lý gói và thành viên, quản trị viên quản lý nội dung, thành viên tập trung vào việc nghe và sử dụng.",
  },
  {
    icon: IconChart,
    title: "Báo cáo để ra quyết định",
    body: "Biết bài nào đang được phát, tổ chức đang dùng bao nhiêu và khoản đầu tư cho thư viện có thực sự hiệu quả.",
  },
];

const PLANS = [
  {
    name: "Starter",
    price: "0đ",
    period: "/tháng",
    audience: "Bắt đầu chuẩn hoá thư viện",
    features: ["5 thành viên", "500 GB lưu trữ", "10 playlist", "Hỗ trợ qua email"],
    cta: "Bắt đầu miễn phí",
    target: "/checkout?plan=starter",
    highlighted: false,
  },
  {
    name: "Business",
    price: "1.490.000đ",
    period: "/tháng",
    audience: "Cho doanh nghiệp vận hành hàng ngày",
    features: ["25 thành viên", "5 TB lưu trữ", "Playlist không giới hạn", "Quy trình duyệt", "Báo cáo sử dụng"],
    cta: "Dùng thử Business",
    target: "/checkout?plan=business",
    highlighted: true,
  },
  {
    name: "Enterprise",
    price: "Liên hệ",
    period: "",
    audience: "Cho chuỗi và tập đoàn",
    features: ["Thành viên không giới hạn", "SSO và API", "Lưu trữ tuỳ chỉnh", "SLA và quản lý riêng"],
    cta: "Nói chuyện với sales",
    target: "/register?plan=enterprise",
    highlighted: false,
  },
];

function ProductPreview() {
  return (
    <div className="relative">
      <div className="absolute -inset-8 rounded-full bg-[color-mix(in_srgb,var(--brand-500)_18%,transparent)] blur-3xl" />
      <div className="relative overflow-hidden rounded-[var(--radius-xl)] border border-[var(--border)] bg-[var(--surface)] shadow-lg">
        <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-md)] bg-[color-mix(in_srgb,var(--brand-500)_18%,transparent)] text-[var(--brand-400)]">
              <IconWave size={17} />
            </span>
            <div>
              <p className="text-sm font-bold">Thư viện Minh Anh</p>
              <p className="text-xs text-[var(--fg-subtle)]">128 bản ghi · 4 thành viên</p>
            </div>
          </div>
          <span className="badge badge-success">Đang hoạt động</span>
        </div>
        <div className="grid gap-3 p-4 sm:grid-cols-[1fr_132px]">
          <div className="space-y-2">
            {[
              ["Morning showroom", "Đã duyệt", "8:24", "success"],
              ["Brand story — Q3", "Chờ duyệt", "6:12", "warning"],
              ["Customer lounge", "Đã duyệt", "12:00", "success"],
            ].map(([title, status, duration, tone], index) => (
              <div key={title} className="flex items-center gap-3 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-elevated)] p-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--surface-hover)] text-[var(--fg-muted)]">
                  {index === 0 ? <IconWave size={16} /> : <IconLibrary size={16} />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{title}</p>
                  <p className="mt-0.5 text-xs text-[var(--fg-subtle)]">{duration}</p>
                </div>
                <span className={`badge badge-${tone}`}>{status}</span>
              </div>
            ))}
          </div>
          <div className="rounded-[var(--radius-lg)] bg-[var(--surface-sunken)] p-4">
            <p className="text-xs font-semibold text-[var(--fg-subtle)]">Mức sử dụng tháng này</p>
            <p className="mt-3 text-3xl font-bold tracking-tight">7.842</p>
            <p className="mt-1 text-xs text-[var(--success)]">+18,4% so với tháng trước</p>
            <div className="mt-5 flex h-16 items-end gap-1.5">
              {[28, 42, 34, 55, 48, 68, 82, 61, 76, 92].map((height, index) => (
                <span key={index} className="flex-1 rounded-t-sm bg-[var(--brand-500)] opacity-80" style={{ height: `${height}%` }} />
              ))}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3 border-t border-[var(--border)] px-5 py-3 text-xs text-[var(--fg-muted)]">
          <IconCheckCircle size={15} className="text-[var(--success)]" />
          <span>Quy trình nội dung đang được kiểm soát</span>
          <span className="ml-auto font-semibold text-[var(--fg)]">94,2% duyệt</span>
        </div>
      </div>
    </div>
  );
}

export default function LandingPage() {
  return (
    <div className="min-h-screen overflow-hidden bg-[var(--bg)] text-[var(--fg)]">
      <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[color-mix(in_srgb,var(--bg)_88%,transparent)] backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5" aria-label="B2B Music — Trang chủ">
            <IconLogo size={30} />
            <span className="text-[15px] font-bold tracking-tight">B2B Music</span>
          </Link>
          <nav aria-label="Điều hướng chính" className="hidden items-center gap-7 text-sm font-semibold text-[var(--fg-muted)] md:flex">
            <a href="#workflow" className="transition-colors hover:text-[var(--fg)]">Cách hoạt động</a>
            <a href="#features" className="transition-colors hover:text-[var(--fg)]">Tính năng</a>
            <a href="#plans" className="transition-colors hover:text-[var(--fg)]">Gói dịch vụ</a>
          </nav>
          <div className="flex items-center gap-2">
            <Button as={Link} href="/login" variant="ghost" size="sm">
              <span className="hidden sm:inline">Đăng nhập</span>
              <span className="sm:hidden">Vào app</span>
            </Button>
            <Button as={Link} href="/register" size="sm">Tạo tổ chức</Button>
          </div>
        </div>
      </header>

      <main>
        <section className="relative border-b border-[var(--border)]">
          <div className="pointer-events-none absolute -right-40 -top-32 h-[520px] w-[520px] rounded-full bg-[color-mix(in_srgb,var(--brand-500)_18%,transparent)] blur-3xl" />
          <div className="relative mx-auto grid max-w-7xl gap-12 px-4 pb-20 pt-16 sm:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:px-8 lg:pb-28 lg:pt-24">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full border border-[color-mix(in_srgb,var(--brand-500)_40%,transparent)] bg-[color-mix(in_srgb,var(--brand-500)_10%,transparent)] px-3 py-1.5 text-xs font-bold uppercase tracking-[0.16em] text-[var(--brand-400)]">
                <IconWave size={15} /> Music operations cho doanh nghiệp
              </p>
              <h1 className="mt-6 max-w-2xl text-4xl leading-[1.05] tracking-tight sm:text-6xl">
                Nhạc của doanh nghiệp, <span className="text-gradient">quyền kiểm soát</span> của bạn.
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-[var(--fg-muted)]">
                B2B Music giúp tổ chức quản lý thư viện nhạc, duyệt nội dung, phân quyền thành viên
                và biết nhạc đang được sử dụng ở đâu — trong một không gian duy nhất.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Button as={Link} href="/register" size="lg">
                  Tạo tổ chức miễn phí <IconArrowRight size={18} />
                </Button>
                <Button as={Link} href="/workspace" variant="secondary" size="lg">Xem workspace</Button>
              </div>
              <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm text-[var(--fg-subtle)]">
                {["Không cần thẻ", "5 thành viên miễn phí", "Dữ liệu thuộc về tổ chức"].map((item) => (
                  <span key={item} className="inline-flex items-center gap-1.5">
                    <IconCheck size={15} className="text-[var(--success)]" /> {item}
                  </span>
                ))}
              </div>
            </div>
            <ProductPreview />
          </div>
        </section>

        <section id="workflow" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--brand-400)]">Từ file đến quyết định</p>
            <h2 className="mt-3 text-3xl tracking-tight sm:text-4xl">Một quy trình rõ ràng cho mọi bản ghi.</h2>
            <p className="mt-3 text-[var(--fg-muted)]">Không phải một app nghe nhạc cá nhân. Đây là lớp quản trị giúp đội nhóm dùng đúng nhạc, đúng người, đúng nơi.</p>
          </div>
          <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {WORKFLOW.map(({ step, label, detail, icon: Icon }) => (
              <div key={step} className="relative rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-5">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-[var(--brand-400)]">{step}</span>
                  <Icon size={20} className="text-[var(--fg-subtle)]" />
                </div>
                <h3 className="mt-8 text-base">{label}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--fg-muted)]">{detail}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="features" className="border-y border-[var(--border)] bg-[var(--bg-elevated)]">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
            <div className="grid gap-10 lg:grid-cols-[0.7fr_1.3fr]">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--brand-400)]">Được xây cho đội nhóm</p>
                <h2 className="mt-3 text-3xl tracking-tight sm:text-4xl">Dữ liệu trước, trang trí sau.</h2>
                <p className="mt-4 leading-relaxed text-[var(--fg-muted)]">
                  Mỗi màn hình đều giúp người dùng trả lời một câu hỏi cụ thể: ai được nghe, bài nào được dùng,
                  cần duyệt gì và tổ chức đang nhận được giá trị nào.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                {FEATURES.map(({ icon: Icon, title, body }) => (
                  <Card key={title} className="card-pad">
                    <span className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] bg-[color-mix(in_srgb,var(--brand-500)_15%,transparent)] text-[var(--brand-400)]">
                      <Icon size={20} />
                    </span>
                    <h3 className="mt-4 text-lg">{title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-[var(--fg-muted)]">{body}</p>
                  </Card>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section id="plans" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--brand-400)]">Gói theo quy mô</p>
            <h2 className="mt-3 text-3xl tracking-tight sm:text-4xl">Bắt đầu nhỏ, mở rộng khi cần.</h2>
            <p className="mt-3 text-[var(--fg-muted)]">Giữ thư viện và quyền hạn rõ ràng ngay từ ngày đầu tiên.</p>
          </div>
          <div className="mt-10 grid gap-5 lg:grid-cols-3">
            {PLANS.map((plan) => (
              <Card key={plan.name} className={`relative flex flex-col p-6 ${plan.highlighted ? "border-[color-mix(in_srgb,var(--brand-500)_70%,transparent)] shadow-md" : ""}`}>
                {plan.highlighted ? <span className="badge badge-brand absolute -top-3 left-6">Phù hợp nhất</span> : null}
                <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--fg-subtle)]">{plan.name}</h3>
                <p className="mt-4 flex items-baseline gap-1"><span className="text-3xl font-bold tracking-tight">{plan.price}</span><span className="text-sm text-[var(--fg-subtle)]">{plan.period}</span></p>
                <p className="mt-1 text-sm text-[var(--fg-muted)]">{plan.audience}</p>
                <ul className="mt-5 flex-1 space-y-2.5">
                  {plan.features.map((feature) => <li key={feature} className="flex items-start gap-2.5 text-sm text-[var(--fg-muted)]"><IconCheck size={16} className="mt-0.5 shrink-0 text-[var(--success)]" />{feature}</li>)}
                </ul>
                <Button as={Link} href={plan.target} variant={plan.highlighted ? "primary" : "secondary"} size="lg" className="mt-6 w-full">{plan.cta}</Button>
              </Card>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-[var(--radius-xl)] border border-[color-mix(in_srgb,var(--brand-500)_45%,var(--border))] bg-[var(--surface)] px-6 py-12 text-center sm:px-12">
            <div className="pointer-events-none absolute inset-x-1/3 -top-24 h-48 rounded-full bg-[color-mix(in_srgb,var(--brand-500)_22%,transparent)] blur-3xl" />
            <h2 className="relative text-3xl tracking-tight sm:text-4xl">Sẵn sàng đưa âm nhạc vào đúng quy trình?</h2>
            <p className="relative mx-auto mt-3 max-w-xl text-[var(--fg-muted)]">Tạo workspace trong vài phút, mời đội nhóm và bắt đầu xây thư viện có thể kiểm soát.</p>
            <Button as={Link} href="/register" size="lg" className="relative mt-7">Bắt đầu miễn phí <IconArrowRight size={18} /></Button>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--border)] bg-[var(--bg-elevated)]">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-8 text-sm text-[var(--fg-subtle)] sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5"><IconLogo size={22} /><span className="font-semibold text-[var(--fg-muted)]">B2B Music Platform</span></div>
          <div className="flex gap-5"><Link href="/login" className="hover:text-[var(--fg)]">Đăng nhập</Link><Link href="/register" className="hover:text-[var(--fg)]">Đăng ký</Link><a href="mailto:sales@b2bmusic.local" className="hover:text-[var(--fg)]">Liên hệ sales</a></div>
          <p>© {new Date().getFullYear()} B2B Music Platform</p>
        </div>
      </footer>
    </div>
  );
}
