import {generateProceduralMaps} from './procedural-material-core.js?v=0.36.18.1515';
let pending=false;
self.onmessage=async ({data})=>{
 if(pending)return;
 pending=true;
 try{
  const maps=await generateProceduralMaps(data?.recipe,data?.size);
  self.postMessage({ok:true,maps},Object.values(maps).map(bytes=>bytes.buffer));
 }catch(error){self.postMessage({ok:false,reason:error?.message||'Procedural material generation failed.'});}
 finally{pending=false;}
};
