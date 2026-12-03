import { Checkout } from '@/components/license-commerce';
export default function CheckoutPage({searchParams}) {
 return <Checkout planKey={searchParams?.plan||'starter'} renewalId={searchParams?.renewal||null}/>;
}
