import * as THREE from 'three';

// Carry orientation through every bend, even when no copy lands on the bend.
// The shortest rotation between successive tangents adds no twist about the rail.
export function spatialGuideTurns(trace,samples){
  const directions=trace.points.slice(1).map((p,i)=>p.clone().sub(trace.points[i]).normalize());
  const first=directions[0],frames=[new THREE.Quaternion()];
  const transport=(a,b,q)=>a.dot(b)<-1+1e-8?null:
    new THREE.Quaternion().setFromUnitVectors(a,b).multiply(q).normalize();
  for(let i=1;i<directions.length;i++){
    const q=transport(directions[i-1],directions[i],frames[i-1]);
    if(!q)return null; // A reversal has no unique minimum-roll rotation axis.
    frames.push(q);
  }
  let seamRoll=0;
  if(trace.closed){
    const q=transport(directions.at(-1),first,frames.at(-1));
    if(!q)return null;
    const angle=2*Math.atan2(q.x*first.x+q.y*first.y+q.z*first.z,q.w);
    // Spread the shortest residual twist over the whole loop so the closing
    // bend agrees with the original heading and roll at the seam.
    seamRoll=Math.atan2(Math.sin(angle),Math.cos(angle));
  }
  return samples.map(({segment,distance})=>{
    const frame=frames[segment].clone();
    if(seamRoll)frame.premultiply(new THREE.Quaternion()
      .setFromAxisAngle(directions[segment],-seamRoll*distance/trace.length));
    return frame.normalize();
  });
}
