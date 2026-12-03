import {Button,Card,Skeleton} from '@/components/ui';
import {IconAlert,IconInfo} from '@/components/icons';
export function Notice({children,error=false,action}) {
  const Icon=error?IconAlert:IconInfo;
  return <div role={error?'alert':'status'} className={`flex min-w-0 items-start gap-3 rounded-[var(--radius-md)] border p-4 text-sm ${error?'border-[var(--danger)] text-[var(--danger)]':'border-[var(--border)] text-[var(--fg-muted)]'}`}>
    <Icon size={18} className="mt-0.5 shrink-0" aria-hidden="true"/><div className="min-w-0 space-y-2 [overflow-wrap:anywhere]">{children}{action&&<div>{action}</div>}</div>
  </div>;
}
export function LoadingCards({label='Đang tải dữ liệu…',count=3}) {
  return <div role="status" aria-busy="true" aria-label={label} className="space-y-4"><p className="text-sm text-[var(--fg-muted)]">{label}</p>{Array.from({length:count},(_,i)=><Card key={i} className="space-y-3 p-5"><Skeleton className="h-5 w-1/2"/><Skeleton className="h-4 w-3/4"/></Card>)}</div>;
}
export function LoadError({message,retry}) {
  return <Notice error action={retry&&<Button type="button" size="sm" variant="secondary" onClick={retry}>Thử lại</Button>}>{message}</Notice>;
}
