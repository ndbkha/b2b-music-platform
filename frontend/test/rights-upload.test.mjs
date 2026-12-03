import {test} from 'node:test';
import assert from 'node:assert/strict';
import {rightsDeclaration,emptyRights,splitRowsForApi} from '../lib/rights-upload.mjs';
import {createAudioForm} from '../lib/audio-upload.mjs';
const valid=()=>({...emptyRights(),attested:true,rights_clearance_type:'in_house',document:new File(['%PDF-1.4'],'rights.pdf',{type:'application/pdf'}),splits:[{user_id:'2',right_type:'copyright',percentage:'60'},{user_id:'2',right_type:'related_rights',percentage:'40'}]});
test('upload requires affirmative dual-rights declaration, PDF and a complete split sheet',()=>{
 assert.equal(rightsDeclaration(valid(),2).rights_splits[0].share_bps,6000);
 for(const changes of [{attested:false},{document:null},{splits:[{user_id:2,right_type:'copyright',percentage:'100'}]},{document:new File(['x'],'rights.txt',{type:'text/plain'})}])assert.throws(()=>rightsDeclaration({...valid(),...changes},2));
});
test('audio multipart carries evidence id and typed splits instead of a supplied storage URL',()=>{
 const rights={...rightsDeclaration(valid(),2),auth_doc_id:'123e4567-e89b-42d3-a456-426614174000'};
 const form=createAudioForm({file:new File(['ID3'],'test.mp3',{type:'audio/mpeg'}),title:'QA',tierId:1,rights});
 assert.equal(form.get('rights_attested'),'true');assert.equal(form.get('auth_doc_id'),rights.auth_doc_id);assert.equal(JSON.parse(form.get('rights_splits')).length,2);assert.equal(form.has('auth_doc_url'),false);
});

test('split editor converts exact percentages and rejects rounding, missing groups and duplicate owners',()=>{
 const rows=[{user_id:2,right_type:'copyright',percentage:'66.67'},{user_id:2,right_type:'related_rights',percentage:'33.33'}];
 assert.deepEqual(splitRowsForApi(rows).map(r=>r.share_bps),[6667,3333]);
 for(const invalid of [[{...rows[0],percentage:'66.671'},rows[1]],[rows[0],{...rows[1],right_type:'unknown'}],[rows[0],{...rows[1],right_type:'copyright'}],[...rows,{...rows[0],percentage:'0'}]])assert.throws(()=>splitRowsForApi(invalid));
});
