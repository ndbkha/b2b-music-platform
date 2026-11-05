"use client";

import Link from "next/link";
import { IconLogo } from "@/components/icons";

export default function AuthLayout({ title, subtitle, aside, children, footer }) {
  return (
    <div className="min-h-[100svh] overflow-x-hidden bg-[var(--bg)] text-[var(--fg)]">
      <div className="mx-auto grid min-h-[100svh] w-full min-w-0 max-w-6xl lg:grid-cols-[minmax(0,1fr)_minmax(380px,480px)]">
        <aside className="hidden min-w-0 border-r border-[var(--border)] bg-[var(--bg-elevated)] p-10 lg:flex lg:flex-col xl:p-14">
          <Link href="/" className="flex items-center gap-2.5" aria-label="Về trang chủ">
            <IconLogo size={32} />
            <span className="text-base font-bold tracking-tight">B2B Music</span>
          </Link>
          <div className="mt-auto w-full min-w-0 max-w-md break-words lg:mt-0">{aside}</div>
        </aside>

        <main className="flex items-start justify-center px-4 py-6 sm:items-center sm:px-8 sm:py-10">
          <div className="w-full min-w-0 max-w-[440px] animate-fade-up">
            <div className="mb-7 flex items-center gap-2.5 sm:mb-10 lg:hidden">
              <Link href="/" aria-label="Về trang chủ">
                <IconLogo size={30} />
              </Link>
              <span className="text-base font-bold">B2B Music</span>
            </div>
            <h1 className="break-words text-[1.65rem] font-bold tracking-tight sm:text-2xl">{title}</h1>
            <p className="mt-2 break-words text-sm leading-relaxed text-[var(--fg-muted)]">{subtitle}</p>
            <div className="mt-6 sm:mt-7">{children}</div>
            {footer ? (
              <p className="mt-5 text-center text-sm leading-relaxed text-[var(--fg-subtle)] sm:mt-6">
                {footer}
              </p>
            ) : null}
          </div>
        </main>
      </div>
    </div>
  );
}
