import Link from 'next/link';
import {IconLogo} from '@/components/icons';
const NAV_ITEMS=[{href:'/catalog',label:'Danh mục ủy quyền',key:'catalog'},{href:'/pricing',label:'Bảng giá',key:'pricing'},{href:'/app/certificates',label:'Kho chứng nhận',key:'certificates'}];
export default function StorefrontHeader({active}) {
  return <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--bg)] pt-[env(safe-area-inset-top,0px)]">
    <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-5 gap-y-1 px-4 py-3 sm:px-6">
      <Link href="/pricing" aria-label="B2B Music - Trang chủ" className="flex min-h-11 shrink-0 items-center gap-2.5"><IconLogo size={28}/><span className="text-[15px] font-bold">B2B Music</span></Link>
      <nav aria-label="Điều hướng storefront" className="flex w-full flex-wrap gap-1 sm:w-auto">
        {NAV_ITEMS.map(item=><Link key={item.key} href={item.href} aria-current={active===item.key?'page':undefined} className={`inline-flex min-h-11 items-center rounded-[var(--radius-md)] px-2.5 text-xs font-semibold whitespace-nowrap transition-colors sm:px-3 sm:text-sm ${active===item.key?'bg-[var(--surface-hover)] text-[var(--fg)]':'text-[var(--fg-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--fg)]'}`}>{item.label}</Link>)}
      </nav>
    </div>
  </header>;
}
