import StorefrontCheckoutForm from "@/components/storefront-checkout-form";

export default function CheckoutPage({ searchParams }) {
  const planKey = searchParams?.plan === "business" ? "business" : "starter";
  return <StorefrontCheckoutForm planKey={planKey} />;
}