"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import StorefrontCheckoutForm from "@/components/storefront-checkout-form";

function CheckoutContent() {
  const searchParams = useSearchParams();
  const planKey = searchParams.get("plan") === "business" ? "business" : "starter";
  return <StorefrontCheckoutForm planKey={planKey} />;
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={<p role="status">Đang tải gói dịch vụ…</p>}>
      <CheckoutContent />
    </Suspense>
  );
}
