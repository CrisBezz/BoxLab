import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as THREE from 'three';

const code=fs.readFileSync(new URL('../src/multi-object.js',import.meta.url),'utf8');
const normalize=vm.runInNewContext('('+code.slice(code.indexOf('function canonicalLinkedPlacement('),code.indexOf('function activeShouldShow(')).trim()+')');

test('linked instance placement canonicalizes homogeneous drift without moving the instance or weakening file validation',()=>{
 const a=new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(.3,-.78,1.1)).setPosition(7,-4,12).multiplyScalar(1+Number.EPSILON);
 const b=normalize(a);
 assert(b);
 assert.deepEqual([b.elements[3],b.elements[7],b.elements[11],b.elements[15]],[0,0,0,1]);
 assert.notEqual(a.elements[15],1);
 const v=new THREE.Vector3(.06,.67,2);
 assert(v.clone().applyMatrix4(a).distanceTo(v.clone().applyMatrix4(b))<1e-12);
 const perspective=a.clone();perspective.elements[3]=.001;
 assert.equal(normalize(perspective),null);
 assert.equal(normalize(new THREE.Matrix4().makeScale(0,1,1)),null);
});
