const {test}=require('node:test');
const assert=require('node:assert/strict');
const Tracks=require('../src/models/track.model');
const Controller=require('../src/modules/tracks/tracks.controller');
test('public catalogue keeps playback metadata while hiding local paths and storage keys',async()=>{
 const original=Tracks.findAllApproved;
 Tracks.findAllApproved=async()=>[{id:1,title:'Test',duration_seconds:42,file_path:'private.mp3',audio_r2_key:'private/key.mp3'}];
 let result;
 const res={status(code){assert.equal(code,200);return this;},json(body){result=body;return this;}};
 try{await Controller.findAllApproved({query:{}},res);assert.deepEqual(result.data,[{id:1,title:'Test',duration_seconds:42}]);}
 finally{Tracks.findAllApproved=original;}
});
