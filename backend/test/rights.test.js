const {test}=require('node:test');
const assert=require('node:assert/strict');
const {validateSplits,validateDeclaration}=require('../src/modules/rights/policy');
const splits=[{user_id:2,right_type:'copyright',share_bps:6000},{user_id:2,right_type:'related_rights',share_bps:4000}];
test('both rights layers are mandatory and shares sum to 100% across revenue',()=>{
 assert.equal(validateSplits(splits).length,2);
 for(const input of [[splits[0]],splits.map(s=>({...s,share_bps:10000})),[splits[0],splits[0]],splits.map(s=>({...s,right_type:'legacy_unclassified'}))])assert.throws(()=>validateSplits(input),{status:400});
});
test('a valid declaration requires explicit attestation, evidence id and clearance type',()=>{
 const body={rights_attested:true,rights_clearance_type:'in_house',auth_doc_id:'123e4567-e89b-42d3-a456-426614174000',rights_splits:splits};
 assert.equal(validateDeclaration(body).rights_clearance_type,'in_house');
 for(const change of [{rights_attested:false},{auth_doc_id:'https://host/file.pdf'},{rights_clearance_type:'unknown'},{rights_splits:[]}])assert.throws(()=>validateDeclaration({...body,...change}),{status:400});
});

test('payout audit requires an actual date, rejects impossible or future dates before accessing the database',async()=>{
 const {markPaid}=require('../src/modules/licensing/royalties');
 for(const body of [{payment_ref:'TEST-REF'},{payment_ref:'TEST-REF',paid_at:'2025-02-30T00:00:00Z'},{payment_ref:'TEST-REF',paid_at:'2999-01-01T00:00:00Z'},{payment_ref:'FIRST',payment_reference:'SECOND',paid_at:'2025-01-01T00:00:00Z'}])await assert.rejects(markPaid(1,body,1),{status:400});
});
