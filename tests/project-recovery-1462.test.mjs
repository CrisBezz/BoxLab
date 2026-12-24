import test from 'node:test';import assert from 'node:assert/strict';
import {checkDraftWrite,RECOVERY_LIMITS} from '../src/project-recovery.js';
const MiB=1024*1024;
class SizedBlob extends Blob{constructor(size){super(['x']);this.bytes=size;}get size(){return this.bytes;}}
const draft=(id,revision=1,bytes=MiB)=>({id,revision,blob:new SizedBlob(bytes)});
test('recovery write is bounded and cannot overwrite another tab’s newer revision',()=>{
 assert(checkDraftWrite([],draft('a'),0));
 assert(checkDraftWrite([draft('a')],draft('a',2),1));
 assert.throws(()=>checkDraftWrite([draft('a',2)],draft('a',2),1),/changed in another tab/);
 assert.throws(()=>checkDraftWrite([],draft('a',2),1),/changed in another tab/);
 assert.throws(()=>checkDraftWrite([draft('a'),draft('b'),draft('c')],draft('d'),0),/storage full/);
 assert(checkDraftWrite([draft('a'),draft('b'),draft('c')],draft('c',2),1));
 assert.throws(()=>checkDraftWrite([draft('a',1,64*MiB)],draft('b',1,65*MiB),0),/storage full/);
 assert.throws(()=>checkDraftWrite([],draft('a',1,RECOVERY_LIMITS.individual+1),0),/Invalid recovery copy/);
});
