import Link from 'next/link';
import {Button,Card,PageHeader} from '@/components/ui';
export default function FeatureUnavailable({title,description,href,label}) {
  return <><PageHeader title={title}/><Card className="space-y-4 p-6"><p className="text-[var(--fg-muted)]">{description}</p><Button as={Link} href={href}>{label}</Button></Card></>;
}
