import {test} from 'node:test';
import assert from 'node:assert/strict';
import {orderState,areaIssue,displayPlans,percentToBps,checkoutReturnPath} from '../lib/licensing-ui.mjs';
test('pending payment and a paid future renewal have distinct states',()=>{
 assert.equal(orderState({status:'PENDING',paid_at:null}).key,'awaiting_payment');
 assert.equal(orderState({status:'PENDING',paid_at:'2026-12-01',start_date:'2027-01-01'}).key,'scheduled');
 assert.equal(orderState({status:'ACTIVE',paid_at:'2026-12-01',start_date:'2027-01-01',end_date:'2028-01-01'},new Date('2026-12-01')).key,'scheduled');
 assert.equal(orderState({status:'ACTIVE',start_date:'2025-01-01',end_date:'2026-01-01'},new Date('2026-12-01')).key,'expired');
 assert.equal(orderState({status:'REVOKED',paid_at:'2025-01-01'}).key,'revoked');
});
test('area guidance matches backend boundaries and the multi-site Enterprise rule',()=>{
 assert.equal(areaIssue('starter',49,1),'');assert.match(areaIssue('starter',50,1),/Business/);
 assert.equal(areaIssue('business',50,1),'');assert.equal(areaIssue('business',150,1),'');
 assert.match(areaIssue('business',151,1),/Enterprise/);assert.match(areaIssue('starter',35,2),/Enterprise/);
 assert.match(areaIssue('enterprise',150,1),/150/);assert.equal(areaIssue('enterprise',35,2),'');
 assert.match(areaIssue('starter','',1),/diện tích/);
});
test('pricing keeps database prices and metadata while putting quote-only projects last',()=>{
 const plans=[{id:4,code:'project',quote_required:true,price:'500000'},{id:2,code:'business',price:'4200000'},{id:1,code:'starter-v2',price:'1600000'},{id:3,code:'enterprise',price:'7200000'}];
 assert.deepEqual(displayPlans(plans).map(p=>p.id),[1,2,3,4]);assert.equal(displayPlans(plans)[0].price,'1600000');assert.equal(plans[0].id,4);
});
test('human percentages become exact integer basis points without changing the API',()=>{
 assert.equal(percentToBps('1.15'),115);assert.equal(percentToBps('40',{max:40}),4000);assert.equal(percentToBps('0'),0);
 for(const value of ['','-1','NaN','1.234','100.01'])assert.throws(()=>percentToBps(value));
 assert.throws(()=>percentToBps('40.01',{max:40}));
});
test('login can return to checkout without an external or unrelated redirect',()=>{
 assert.equal(checkoutReturnPath('/checkout?plan=business&renewal=12'),'/checkout?plan=business&renewal=12');
 for(const value of ['https://evil.test','//evil.test','/\\evil.test','/admin','/checkout/other','javascript:alert(1)',null])assert.equal(checkoutReturnPath(value),null);
});
