// Presentation and early guidance only; the API remains authoritative.
export const scopeOf = plan => String(typeof plan === 'string' ? plan : plan?.code || '').split('-')[0];
export const money = value => value===null||value===undefined||value===''||!Number.isFinite(Number(value))?'—':`${new Intl.NumberFormat('vi-VN',{maximumFractionDigits:0}).format(Number(value))} VNĐ`;
export const date = value => {
  const parsed=value ? new Date(value) : null;
  return parsed&&Number.isFinite(parsed.getTime())?new Intl.DateTimeFormat('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',day:'2-digit',month:'2-digit',year:'numeric'}).format(parsed):'Chưa bắt đầu';
};
export function orderState(order,now=new Date()) {
  if(order.status==='REVOKED')return {key:'revoked',label:'Đã thu hồi',tone:'danger'};
  if(order.status==='EXPIRED'||(order.end_date&&new Date(order.end_date)<=now))return {key:'expired',label:'Đã hết hạn',tone:'neutral'};
  if(!order.paid_at)return {key:'awaiting_payment',label:'Chờ xác nhận thanh toán',tone:'warning'};
  if(order.status==='PENDING'||(order.start_date&&new Date(order.start_date)>now))return {key:'scheduled',label:'Đã thanh toán · Chờ đến hạn',tone:'info'};
  return {key:'active',label:'Đang hiệu lực',tone:'success'};
}
export function areaIssue(plan,area,siteCount=1) {
  const scope=scopeOf(plan),number=Number(area);
  if(!Number.isFinite(number)||number<=0||number>100000)return 'Nhập diện tích lớn hơn 0 và không vượt quá 100.000 m².';
  if(siteCount>1&&scope!=='enterprise')return 'Nhiều cơ sở trong cùng một đơn cần chọn gói Enterprise.';
  if(scope==='starter'&&number>=50)return number<=150?'Diện tích từ 50 đến 150 m² phù hợp gói Business.':'Diện tích trên 150 m² cần chọn gói Enterprise.';
  if(scope==='business'&&number<50)return 'Diện tích dưới 50 m² phù hợp gói Starter.';
  if(scope==='business'&&number>150)return 'Diện tích trên 150 m² cần chọn gói Enterprise.';
  if(scope==='enterprise'&&siteCount===1&&number<=150)return 'Enterprise dành cho một cơ sở trên 150 m² hoặc nhiều cơ sở trong cùng đơn.';
  return '';
}
export function displayPlans(plans) {
  const ranks={starter:0,business:1,enterprise:2,project:3};
  return [...plans].sort((a,b)=>Number(!!a.quote_required)-Number(!!b.quote_required)||(ranks[scopeOf(a)]??4)-(ranks[scopeOf(b)]??4)||Number(a.price)-Number(b.price));
}
export function percentToBps(value,{max=100}={}) {
  const input=String(value??'').trim();
  if(!/^\d+(\.\d{1,2})?$/.test(input)||Number(input)>max)throw Error(`Nhập tỷ lệ từ 0 đến ${max}%, tối đa 2 chữ số thập phân.`);
  return Math.round(Number(input)*100);
}
export function checkoutReturnPath(value) {
  if(typeof value!=='string'||!value.startsWith('/')||value.startsWith('//')||value.includes('\\'))return null;
  try{const url=new URL(value,'http://musicb2b.local');return url.origin==='http://musicb2b.local'&&url.pathname==='/checkout'?url.pathname+url.search:null;}catch{return null;}
}
