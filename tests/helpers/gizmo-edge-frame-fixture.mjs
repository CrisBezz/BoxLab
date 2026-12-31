import fs from 'node:fs';
import vm from 'node:vm';
import * as THREE from 'three';
import {EditableMesh} from '../../src/mesh.js';
import {installLooseTopology} from '../../src/loose-topology.js';
installLooseTopology(EditableMesh);
export function grid(n){
 const v=[],faces=[];
 for(let y=0;y<=n;y++)for(let x=0;x<=n;x++)v.push([x*.02,.1*Math.sin(x*.2)*Math.cos(y*.1),y*.02]);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const a=y*(n+1)+x;faces.push([a,a+1,a+n+2,a+n+1]);}
 return new EditableMesh(v,faces);
}
const live=fs.readFileSync(new URL('../../src/total-gizmo.js',import.meta.url),'utf8');
const prior=fs.readFileSync(new URL('../fixtures/performance/gizmo-component-1499.js',import.meta.url),'utf8');
const actual=live.slice(live.indexOf('// One presentation-only record.'),live.indexOf('function selectionKey('))+
 live.slice(live.indexOf('function centerOf('),live.indexOf('function screenPoint('));
export function frameOwner(mesh,ids=[],legacy=false){
 const c={THREE,mesh,mode:'edge',ids:ids.slice(),__boxlabSelectionBridge:{indices:()=>c.ids},currentMode:()=>c.mode};
 vm.createContext(c);
 vm.runInContext((legacy?prior:actual)+(legacy?'\nfunction frame(){return selectionAvailable(mesh,mode)?centerOf(mesh,mode):null;}':'\nfunction frame(){const indices=componentVertexIndices(mesh,mode);return selectionAvailable(mesh,mode,indices)?centerOf(mesh,mode,indices):null;}'),c);
 return {c,frame:()=>c.frame(),indices:()=>Array.from(c.componentVertexIndices(c.mesh,c.mode)),record:()=>legacy?null:vm.runInContext('gizmoEdgeSelectionMemo',c)};
}
