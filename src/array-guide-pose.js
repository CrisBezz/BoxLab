import * as THREE from 'three';

export const GUIDE_SIZE={min:25,max:200,neutral:100};
export const GUIDE_TWIST={min:-180,max:180,neutral:0};
export function exactGuideAppearance(raw,{min,max}){
  const value=typeof raw==='string'&&raw.trim()?Number(raw):NaN;
  return Number.isInteger(value)&&value>=min&&value<=max?value:null;
}

// One pose for preview, native geometry copies and native linked placement.
// Scale/roll are about the original bounds centre, not the world origin.
export function guideItemPose(guide,index,anchor,endSize=100,endTwist=0){
  const t=guide.closed?0:index/(guide.offsets.length-1);
  const gain=1+(endSize/100-1)*t;
  const scale=new THREE.Vector3(gain,gain,gain);
  const rotation=guide.orient?guide.turns[index].clone():new THREE.Quaternion();
  if(guide.orient&&endTwist&&t)rotation.premultiply(new THREE.Quaternion()
    .setFromAxisAngle(guide.tangents[index],THREE.MathUtils.degToRad(endTwist*t)));
  const centre=anchor.clone().add(guide.offsets[index]);
  const position=centre.sub(anchor.clone().multiplyScalar(gain).applyQuaternion(rotation));
  return {position,rotation,scale};
}
