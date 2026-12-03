import { Checkout } from '@/components/license-commerce';
export default async function CheckoutPage({searchParams}) {
 const query = await searchParams;
 return <Checkout planKey={query?.plan||'starter'} renewalId={query?.renewal||null}/>;
}
