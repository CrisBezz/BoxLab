/* HeliosStudio 0.1.4 integration base 0e79c5163e5d87703d369250e1a9fff9e2b9085f; BoxLab .1190 selectively ports H1 texture safety from HeliosStudio 0.1.5 cb4e68d04f3837f12266468e3cca59450ae9081a; retains packed metalness and surface opacity. BoxLab adds bounded exact-pixel offscreen output. Rebuild with npm run build:helios-tracer. */
var Ht=Object.defineProperty;var St=(o,e,t)=>e in o?Ht(o,e,{enumerable:!0,configurable:!0,writable:!0,value:t}):o[e]=t;var N=(o,e,t)=>St(o,typeof e!="symbol"?e+"":e,t);import*as Y from"three";var K=1024,It=24;function Ie(o,e,t){let r=new Y.DataTexture(o,e,t,Y.RGBAFormat,Y.FloatType);return r.minFilter=Y.NearestFilter,r.magFilter=Y.NearestFilter,r.generateMipmaps=!1,r.wrapS=Y.ClampToEdgeWrapping,r.wrapT=Y.ClampToEdgeWrapping,r.needsUpdate=!0,r}function tt(o){o.updateMatrixWorld(!0);let e=[],t=new Map,r=new Y.Vector3,n=new Y.Vector3,s=new Y.Vector3,a=new Y.Vector3,c=new Y.Vector3,l=new Y.Vector3,f=new Y.Vector3,i=new Y.Vector3,g=new Y.Vector3,u=new Y.Matrix3;if(o.traverse(k=>{let C=k;if(!C.isMesh||!C.geometry||!C.visible||C.userData.excludeFromRaytracer)return;let I=C.geometry,G=I.getAttribute("position");if(!G)return;let X=I.getAttribute("normal"),Z=I.getAttribute("uv"),j=I.getIndex(),te=String(C.userData.materialId||"default"),q=t.get(te);q===void 0&&(q=Math.min(t.size,It-1),t.set(te,q));let oe=C.matrixWorld;u.getNormalMatrix(oe);let $=Math.floor(j?j.count/3:G.count/3);for(let me=0;me<$;me++){let ye=j?j.getX(me*3):me*3,we=j?j.getX(me*3+1):me*3+1,Re=j?j.getX(me*3+2):me*3+2;if(r.fromBufferAttribute(G,ye).applyMatrix4(oe),n.fromBufferAttribute(G,we).applyMatrix4(oe),s.fromBufferAttribute(G,Re).applyMatrix4(oe),f.subVectors(n,r),i.subVectors(s,r),g.crossVectors(f,i),g.lengthSq()<1e-12)continue;X?(a.fromBufferAttribute(X,ye).applyMatrix3(u).normalize(),c.fromBufferAttribute(X,we).applyMatrix3(u).normalize(),l.fromBufferAttribute(X,Re).applyMatrix3(u).normalize()):(g.normalize(),a.copy(g),c.copy(g),l.copy(g));let He=0,J=0,ne=0,se=0,ve=0,ge=0;if(Z)He=Z.getX(ye),J=Z.getY(ye),ne=Z.getX(we),se=Z.getY(we),ve=Z.getX(Re),ge=Z.getY(Re);else{let be=Math.abs(g.x),Me=Math.abs(g.y),xe=Math.abs(g.z);if(Me>=be&&Me>=xe){let Q=g.y>=0?-1:1;He=r.x,J=r.z*Q,ne=n.x,se=n.z*Q,ve=s.x,ge=s.z*Q}else if(be>=Me&&be>=xe){let Q=g.x>=0?-1:1;He=r.z*Q,J=r.y,ne=n.z*Q,se=n.y,ve=s.z*Q,ge=s.y}else{let Q=g.z>=0?1:-1;He=r.x*Q,J=r.y,ne=n.x*Q,se=n.y,ve=s.x*Q,ge=s.y}}e.push({v0x:r.x,v0y:r.y,v0z:r.z,v1x:n.x,v1y:n.y,v1z:n.z,v2x:s.x,v2y:s.y,v2z:s.z,n0x:a.x,n0y:a.y,n0z:a.z,n1x:c.x,n1y:c.y,n1z:c.z,n2x:l.x,n2y:l.y,n2z:l.z,u0:He,v0:J,u1:ne,v1:se,u2:ve,v2:ge,cx:(r.x+n.x+s.x)/3,cy:(r.y+n.y+s.y)/3,cz:(r.z+n.z+s.z)/3,minX:Math.min(r.x,n.x,s.x),minY:Math.min(r.y,n.y,s.y),minZ:Math.min(r.z,n.z,s.z),maxX:Math.max(r.x,n.x,s.x),maxY:Math.max(r.y,n.y,s.y),maxZ:Math.max(r.z,n.z,s.z),matIdx:q})}}),e.length===0){let k=new Float32Array(K*4),C=new Float32Array(K*4),I=new Float32Array(K*4),G=new Float32Array(K*4);return{triangleCount:0,nodeCount:1,bvhTexture:Ie(k,K,1),triPosTexture:Ie(C,K,1),triNormTexture:Ie(I,K,1),triUvTexture:Ie(G,K,1),texWidth:K,bvhTexHeight:1,triTexHeight:1,materialIdToIndex:t}}let b=new Int32Array(e.length);for(let k=0;k<e.length;k++)b[k]=k;let E=new Array(e.length*2+2),M=1;function H(k,C,I){let G=1/0,X=1/0,Z=1/0,j=-1/0,te=-1/0,q=-1/0;for(let oe=0;oe<I;oe++){let $=e[b[C+oe]];$.minX<G&&(G=$.minX),$.minY<X&&(X=$.minY),$.minZ<Z&&(Z=$.minZ),$.maxX>j&&(j=$.maxX),$.maxY>te&&(te=$.maxY),$.maxZ>q&&(q=$.maxZ)}E[k]={minX:G-1e-4,minY:X-1e-4,minZ:Z-1e-4,maxX:j+1e-4,maxY:te+1e-4,maxZ:q+1e-4,leftFirst:C,triCount:I}}let T=8,S=new Float64Array(T),A=new Float64Array(T),v=new Float64Array(T),p=new Float64Array(T),m=new Float64Array(T),h=new Float64Array(T),x=new Int32Array(T),d=new Float64Array(T-1),y=new Int32Array(T-1);function w(k,C,I,G,X,Z){let j=G-k,te=X-C,q=Z-I;return j<=0&&te<=0&&q<=0?0:2*(j*te+te*q+q*j)}function R(k,C){let I=E[k],G=I.leftFirst,X=I.triCount;if(X<=2||C>=26)return;let Z=-1,j=0,te=1/0,q=w(I.minX,I.minY,I.minZ,I.maxX,I.maxY,I.maxZ),oe=X;for(let J=0;J<3;J++){let ne=1/0,se=-1/0;for(let U=0;U<X;U++){let W=e[b[G+U]],Se=J===0?W.cx:J===1?W.cy:W.cz;Se<ne&&(ne=Se),Se>se&&(se=Se)}if(se-ne<1e-6)continue;x.fill(0);for(let U=0;U<T;U++)S[U]=1/0,A[U]=1/0,v[U]=1/0,p[U]=-1/0,m[U]=-1/0,h[U]=-1/0;let ve=T/(se-ne);for(let U=0;U<X;U++){let W=e[b[G+U]],Se=J===0?W.cx:J===1?W.cy:W.cz,ie=Math.min(T-1,Math.floor((Se-ne)*ve));x[ie]++,W.minX<S[ie]&&(S[ie]=W.minX),W.minY<A[ie]&&(A[ie]=W.minY),W.minZ<v[ie]&&(v[ie]=W.minZ),W.maxX>p[ie]&&(p[ie]=W.maxX),W.maxY>m[ie]&&(m[ie]=W.maxY),W.maxZ>h[ie]&&(h[ie]=W.maxZ)}let ge=1/0,be=1/0,Me=1/0,xe=-1/0,Q=-1/0,Oe=-1/0,_e=0;for(let U=T-1;U>0;U--)x[U]>0&&(_e+=x[U],S[U]<ge&&(ge=S[U]),A[U]<be&&(be=A[U]),v[U]<Me&&(Me=v[U]),p[U]>xe&&(xe=p[U]),m[U]>Q&&(Q=m[U]),h[U]>Oe&&(Oe=h[U])),y[U-1]=_e,d[U-1]=_e>0?w(ge,be,Me,xe,Q,Oe):0;let Xe=1/0,$e=1/0,Ye=1/0,Ze=-1/0,We=-1/0,je=-1/0,qe=0,Rt=q>1e-8?1/q:1;for(let U=0;U<T-1;U++){x[U]>0&&(qe+=x[U],S[U]<Xe&&(Xe=S[U]),A[U]<$e&&($e=A[U]),v[U]<Ye&&(Ye=v[U]),p[U]>Ze&&(Ze=p[U]),m[U]>We&&(We=m[U]),h[U]>je&&(je=h[U]));let W=y[U];if(qe===0||W===0)continue;let Se=w(Xe,$e,Ye,Ze,We,je),ie=.5+(qe*Se+W*d[U])*Rt;ie<te&&(te=ie,Z=J,j=ne+(U+1)/T*(se-ne))}}if(Z===-1||te>=oe&&X<=4)return;let $=G,me=G+X-1;for(;$<=me;){let J=e[b[$]];if((Z===0?J.cx:Z===1?J.cy:J.cz)<j)$++;else{let se=b[$];b[$]=b[me],b[me]=se,me--}}let ye=$-G;if(ye===0||ye===X){let J=I.maxX-I.minX,ne=I.maxY-I.minY,se=I.maxZ-I.minZ,ve=J>=ne&&J>=se?0:ne>=se?1:2;b.subarray(G,G+X).sort((be,Me)=>{let xe=e[be],Q=e[Me];return ve===0?xe.cx-Q.cx:ve===1?xe.cy-Q.cy:xe.cz-Q.cz})}let we=ye===0||ye===X?Math.floor(X/2):ye,Re=M++,He=M++;H(Re,G,we),H(He,G+we,X-we),I.leftFirst=Re,I.triCount=0,R(Re,C+1),R(He,C+1)}H(0,0,e.length),R(0,0);let P=M*2,L=Math.max(1,Math.ceil(P/K)),V=new Float32Array(K*L*4);for(let k=0;k<M;k++){let C=E[k],I=k*8;V[I+0]=C.minX,V[I+1]=C.minY,V[I+2]=C.minZ,V[I+3]=C.leftFirst,V[I+4]=C.maxX,V[I+5]=C.maxY,V[I+6]=C.maxZ,V[I+7]=C.triCount}let ce=e.length*3,D=Math.max(1,Math.ceil(ce/K)),z=new Float32Array(K*D*4),_=new Float32Array(K*D*4),pe=Math.max(1,Math.ceil(e.length*2/K)),ue=new Float32Array(K*pe*4);for(let k=0;k<e.length;k++){let C=e[b[k]],I=k*12;z[I+0]=C.v0x,z[I+1]=C.v0y,z[I+2]=C.v0z,z[I+3]=C.matIdx,z[I+4]=C.v1x,z[I+5]=C.v1y,z[I+6]=C.v1z,z[I+7]=0,z[I+8]=C.v2x,z[I+9]=C.v2y,z[I+10]=C.v2z,z[I+11]=0,_[I+0]=C.n0x,_[I+1]=C.n0y,_[I+2]=C.n0z,_[I+3]=0,_[I+4]=C.n1x,_[I+5]=C.n1y,_[I+6]=C.n1z,_[I+7]=0,_[I+8]=C.n2x,_[I+9]=C.n2y,_[I+10]=C.n2z,_[I+11]=0;let G=k*8;ue[G+0]=C.u0,ue[G+1]=C.v0,ue[G+2]=C.u1,ue[G+3]=C.v1,ue[G+4]=C.u2,ue[G+5]=C.v2,ue[G+6]=0,ue[G+7]=0}return{triangleCount:e.length,nodeCount:M,bvhTexture:Ie(V,K,L),triPosTexture:Ie(z,K,D),triNormTexture:Ie(_,K,D),triUvTexture:Ie(ue,K,pe),texWidth:K,bvhTexHeight:L,triTexHeight:D,materialIdToIndex:t}}import*as Ee from"three";var Bt=Uint32Array.from({length:256},(o,e)=>{let t=e;for(let r=0;r<8;r++)t=t>>>1^(t&1?3988292384:0);return t>>>0});function Ct(o,e,t){let r=o+e-t,n=Math.abs(r-o),s=Math.abs(r-e),a=Math.abs(r-t);return n<=s&&n<=a?o:s<=a?e:t}async function rt(o,e=!1){return Pt(o,!1,e)}async function Pt(o,e,t=!1){let r=m=>{throw Error((e?"Native colour PNG: ":"Native height PNG: ")+m)};(!(o instanceof Uint8Array)||o.length<45||o.length>(t?16:8)*1024*1024||![137,80,78,71,13,10,26,10].every((m,h)=>o[h]===m))&&r("requires a PNG within "+(t?16:8)+" MiB");let n=new DataView(o.buffer,o.byteOffset,o.byteLength),s=[],a,c,l,f=1,i=!1,g=!1;for(let m=8;m<o.length;){m+12>o.length&&r("truncated chunk");let h=n.getUint32(m);h>o.length-m-12&&r("truncated chunk");let x=String.fromCharCode(...o.subarray(m+4,m+8)),d=o.subarray(m+8,m+8+h);/^[A-Za-z]{2}[A-Z][A-Za-z]$/.test(x)||r("invalid chunk type");let y=4294967295;for(let w=m+4;w<m+8+h;w++)y=y>>>8^Bt[(y^o[w])&255];if((y^4294967295)>>>0!==n.getUint32(m+8+h)&&r("chunk CRC mismatch"),m===8&&x!=="IHDR"&&r("missing header"),x==="IHDR")(a!==void 0||h!==13)&&r("invalid header"),a=n.getUint32(m+8),c=n.getUint32(m+12),l=d[8],(!a||!c||a>2048||c>2048)&&r("dimensions exceed 2048 \xD7 2048"),e?((l!==8||![2,6].includes(d[9])||d[10]||d[11]||d[12]||a<16||c<16||a>(t?2048:1024)||c>(t?2048:1024))&&r("requires bounded non-interlaced RGB/RGBA8"),f=d[9]===6?4:3):(![8,16].includes(l)||d[9]!==0||d[10]||d[11]||d[12])&&r("requires non-interlaced 8/16-bit grayscale");else if(x==="IDAT")g&&r("non-contiguous image data"),s.push(d);else if(x==="IEND"){(h||m+h+12!==o.length)&&r("invalid end chunk"),i=!0;break}else s.length&&(g=!0),(["acTL","fcTL","fdAT","tRNS"].includes(x)||!(x.charCodeAt(0)&32))&&r("unsupported chunk "+x),e&&["iCCP","gAMA","cHRM","cICP","sBIT"].includes(x)&&r("unsupported colour metadata "+x);m+=h+12}(!i||!s.length)&&r("missing image data/end"),typeof DecompressionStream!="function"&&r("decompression unavailable in this browser");let u=f*l/8,b=a*u,E=(b+1)*c,M=new Uint8Array(E),H=new Blob(s).stream().pipeThrough(new DecompressionStream("deflate")).getReader(),T=0;try{for(;;){let{done:m,value:h}=await H.read();if(m)break;h.length>E-T&&r("inflated data exceeds dimensions"),M.set(h,T),T+=h.length}}catch(m){try{await H.cancel()}catch{}throw m}finally{H.releaseLock()}T!==E&&r("inflated data length mismatch");let S=e?new Uint8Array(a*c*4):l===16?new Uint16Array(a*c):new Uint8Array(a*c),A=2**l-1,v=0,p=0;for(let m=0;m<c;m++){let h=m*(b+1),x=M[h];x>4&&r("invalid row filter");for(let d=0;d<b;d++){let y=d>=u?M[h+1+d-u]:0,w=m?M[h-b+d]:0,R=m&&d>=u?M[h-b+d-u]:0,P=x===0?0:x===1?y:x===2?w:x===3?y+w>>>1:Ct(y,w,R);M[h+1+d]=M[h+1+d]+P&255}for(let d=0;d<a;d++){let y=h+1+d*u;if(e){let R=(m*a+d)*4;S[R]=M[y],S[R+1]=M[y+1],S[R+2]=M[y+2],S[R+3]=f===4?M[y+3]:255;continue}let w=u===2?M[y]*256+M[y+1]:M[y];S[m*a+d]=w,A=Math.min(A,w),v=Math.max(v,w),u===2&&w&255&&p++}}return e?{width:a,height:c,rgba:S}:{width:a,height:c,bitDepth:l,samples:S,min:A,max:v,nonZeroLowBytes:p,knownArrayBytes:M.byteLength+S.byteLength}}var at=65536,Ut=32,nt=o=>Math.min(1,Math.max(0,o));function ot(o,e,t){let r=(e-Math.floor(e))*o.width-.5,n=(t-Math.floor(t))*o.height-.5,s=Math.floor(r),a=Math.floor(n),c=r-s,l=n-a,f=(i,g)=>o.samples[(g%o.height+o.height)%o.height*o.width+(i%o.width+o.width)%o.width]/(o.bitDepth===16?65535:255);return(f(s,a)*(1-c)+f(s+1,a)*c)*(1-l)+(f(s,a+1)*(1-c)+f(s+1,a+1)*c)*l}function Nt(o){let e=document.createElement("canvas");e.width=e.height=72;let t=e.getContext("2d"),r=t.createImageData(72,72);for(let n=0;n<72;n++)for(let s=0;s<72;s++){let a=(n*72+s)*4,c=Math.round(ot(o,(s+.5)/72,(n+.5)/72)*255);r.data[a]=r.data[a+1]=r.data[a+2]=c,r.data[a+3]=255}return t.putImageData(r,0,0),e.toDataURL("image/png")}function Lt(o){for(let e=o;e;e=e.parent)if(e.userData?.boxlabObjectId!=null)return String(e.userData.boxlabObjectId);return null}function Ke(o){let e=o.geometry;return Math.floor((e.index?.count??e.getAttribute("position")?.count??0)/3)}function Gt(o,e,t,r,n){let s=new Ee.Box3;for(let M of o)M.geometry.computeBoundingBox(),M.geometry.boundingBox&&s.union(M.geometry.boundingBox);let a=s.getSize(new Ee.Vector3),c=Math.max(a.x,a.y,a.z,1e-9),l=1e6/c,f=nt(t)*c*.1,i=new Map,g=new Map,u=[],b=(M,H,T)=>[M,H,T].map(S=>Math.round(S*l)).join(",");for(let M of o){let H=M.geometry,T=H.getAttribute("position"),S=H.getAttribute("normal"),A=H.getAttribute("uv");if(!T||!S||!A)throw Error("Helios height needs position, normal and matching UVs.");let v=[],p=[];for(let m=0;m<Ke(M);m++){let h=H.index?.getX(m*3)??m*3,x=H.index?.getX(m*3+1)??m*3+1,d=H.index?.getX(m*3+2)??m*3+2,y=[];for(let w=0;w<=n;w++){let R=[];for(let P=0;P<=n-w;P++){let L=w/n,V=P/n,ce=1-L-V,D=(oe,$)=>oe[$](h)*ce+oe[$](x)*L+oe[$](d)*V,z=D(T,"getX"),_=D(T,"getY"),pe=D(T,"getZ"),ue=D(A,"getX"),k=D(A,"getY"),C=D(S,"getX"),I=D(S,"getY"),G=D(S,"getZ"),X=Math.hypot(C,I,G)||1;C/=X,I/=X,G/=X;let Z=b(z,_,pe),j=Z+"|"+[C,I,G].map(oe=>Math.round(oe*1e3)).join(","),te=(ot(e,ue,k)-nt(r))*f,q=i.get(Z)||{x:0,y:0,z:0,n:0};q.x+=z+C*te,q.y+=_+I*te,q.z+=pe+G*te,q.n++,i.set(Z,q),R.push(v.length),v.push({x:z,y:_,z:pe,u:ue,v:k,nx:C,ny:I,nz:G,key:Z,smooth:j})}y.push(R)}for(let w=0;w<n;w++)for(let R=0;R<n-w;R++)p.push(y[w][R],y[w+1][R],y[w][R+1]),R<n-w-1&&p.push(y[w+1][R],y[w+1][R+1],y[w][R+1])}u.push({verts:v,indices:p,original:H})}let E=u.map(({verts:M,indices:H})=>{let T=new Float32Array(M.length*3),S=new Float32Array(M.length*2);M.forEach((p,m)=>{let h=i.get(p.key);T.set([h.x/h.n,h.y/h.n,h.z/h.n],m*3),S.set([p.u,p.v],m*2)});let A=new Ee.BufferGeometry;A.setAttribute("position",new Ee.BufferAttribute(T,3)),A.setAttribute("uv",new Ee.BufferAttribute(S,2)),A.setIndex(H),A.computeVertexNormals();let v=A.getAttribute("normal");return M.forEach((p,m)=>{let h=g.get(p.smooth)||{x:0,y:0,z:0,n:0};h.x+=v.getX(m),h.y+=v.getY(m),h.z+=v.getZ(m),h.n++,g.set(p.smooth,h)}),A});return E.forEach((M,H)=>{let T=M.getAttribute("normal");u[H].verts.forEach((S,A)=>{let v=g.get(S.smooth),p=Math.hypot(v.x,v.y,v.z)||1;T.setXYZ(A,v.x/p,v.y/p,v.z/p)}),M.computeBoundingBox(),M.computeBoundingSphere()}),E}async function st(o,e){let t=new Map(e.map(c=>[String(c.id),c])),r=new Map;o.traverse(c=>{let l=c;if(!l.isMesh||!l.geometry)return;let f=Lt(l);if(f!==null&&t.has(f)){let i=r.get(f)||[];i.push(l),r.set(f,i)}});let n=[...r.entries()].filter(([c])=>(t.get(c)?.strength??0)>0).flatMap(([,c])=>c).reduce((c,l)=>c+Ke(l),0),s=Math.max(1,Math.min(Ut,Math.floor(Math.sqrt(at/Math.max(1,n)))));if(n>at)throw Error("Helios displacement exceeds 65,536 source triangles; use a lower-resolution mesh or remove Height in the material draft.");let a=new Map;for(let c of e){let l=r.get(String(c.id));if(!l?.length)throw Error("Helios height could not match its source mesh.");let f=await rt(c.data,!0);if(![8,16].includes(f.bitDepth))throw Error("Unsupported Helios height sample depth.");if(c.strength>0){let g=Gt(l,f,c.strength,c.midpoint,s);l.forEach((u,b)=>{let E=u.geometry;u.geometry=g[b],E.dispose()})}let i=Nt(f);for(let g of l){let u=String(g.userData.materialId),b=a.get(u);a.set(u,{preview:i,triangles:(b?.triangles??0)+Ke(g)})}}return a}import*as O from"three";import{GLTFLoader as Vt}from"three/addons/loaders/GLTFLoader.js";import{OBJLoader as kt}from"three/addons/loaders/OBJLoader.js";import{STLLoader as Ot}from"three/addons/loaders/STLLoader.js";import*as F from"three";import*as Ae from"three";var Te=new Ae.Vector3,Be=new Ae.Vector3,Ce=new Ae.Vector3,it=new Ae.Vector3,lt=new Ae.Vector3,Ue=new Ae.Vector3;function Dt(o){if(o.getAttribute("normal")||o.computeVertexNormals(),!o.index)return o;let e=o.toNonIndexed();return o.dispose(),e}function mt(o,e=1){let t=Dt(o),r=t.getAttribute("position");if(!r)return t;let n=new Float32Array(r.count*2),s=Math.floor(r.count/3);for(let a=0;a<s;a++){let c=a*3,l=a*3+1,f=a*3+2;Te.fromBufferAttribute(r,c),Be.fromBufferAttribute(r,l),Ce.fromBufferAttribute(r,f),it.subVectors(Be,Te),lt.subVectors(Ce,Te),Ue.crossVectors(it,lt);let i=Math.abs(Ue.x),g=Math.abs(Ue.y),u=Math.abs(Ue.z);if(g>=i&&g>=u){let b=Ue.y>=0?1:-1;n[c*2+0]=Te.x*e,n[c*2+1]=-Te.z*b*e,n[l*2+0]=Be.x*e,n[l*2+1]=-Be.z*b*e,n[f*2+0]=Ce.x*e,n[f*2+1]=-Ce.z*b*e}else if(i>=g&&i>=u){let b=Ue.x>=0?-1:1;n[c*2+0]=Te.z*b*e,n[c*2+1]=Te.y*e,n[l*2+0]=Be.z*b*e,n[l*2+1]=Be.y*e,n[f*2+0]=Ce.z*b*e,n[f*2+1]=Ce.y*e}else{let b=Ue.z>=0?1:-1;n[c*2+0]=Te.x*b*e,n[c*2+1]=Te.y*e,n[l*2+0]=Be.x*b*e,n[l*2+1]=Be.y*e,n[f*2+0]=Ce.x*b*e,n[f*2+1]=Ce.y*e}}return t.setAttribute("uv",new Ae.BufferAttribute(n,2)),t}function Je(o,e,t){return`${Math.round(o*1e4)},${Math.round(e*1e4)},${Math.round(t*1e4)}`}function ht(o){let e=[],t=1/0,r=-1/0,n=1/0,s=-1/0,a=new Map,c=[];for(let f of o){let i=f.getAttribute("position"),g=f.getAttribute("uv");if(!i||!g)continue;let u=f.getIndex(),b=Math.floor(u?u.count/3:i.count/3);for(let E=0;E<b;E++){let M=u?u.getX(E*3):E*3,H=u?u.getX(E*3+1):E*3+1,T=u?u.getX(E*3+2):E*3+2,S=g.getX(M),A=g.getY(M),v=g.getX(H),p=g.getY(H),m=g.getX(T),h=g.getY(T);e.push(S,A,v,p,m,h),S<t&&(t=S),v<t&&(t=v),m<t&&(t=m),S>r&&(r=S),v>r&&(r=v),m>r&&(r=m),A<n&&(n=A),p<n&&(n=p),h<n&&(n=h),A>s&&(s=A),p>s&&(s=p),h>s&&(s=h);let x=[Je(i.getX(M),i.getY(M),i.getZ(M)),Je(i.getX(H),i.getY(H),i.getZ(H)),Je(i.getX(T),i.getY(T),i.getZ(T))],d=[[S,A],[v,p],[m,h]];for(let y=0;y<3;y++){let w=y,R=(y+1)%3,P=x[w],L=x[R];if(P===L)continue;let V=P<L,ce=V?`${P}|${L}`:`${L}|${P}`,D=V?{kA:P,kB:L,uA:d[w][0],vA:d[w][1],uB:d[R][0],vB:d[R][1]}:{kA:L,kB:P,uA:d[R][0],vA:d[R][1],uB:d[w][0],vB:d[w][1]},z=a.get(ce);if(!z)a.set(ce,D);else{let _=Math.hypot(z.uA-D.uA,z.vA-D.vA),pe=Math.hypot(z.uB-D.uB,z.vB-D.vB);(_>.0015||pe>.0015)&&c.push({uA1:z.uA,vA1:z.vA,uB1:z.uB,vB1:z.vB,uA2:D.uA,vA2:D.vA,uB2:D.uB,vB2:D.vB})}}}}let l=e.length>0&&t>=-.05&&r<=1.05&&n>=-.05&&s<=1.05;return{triangles:new Float32Array(e),isAtlas:l,seamPairs:c}}function Fe(o,e,t){let r=t?Math.max(0,Math.min(.999999,o)):o-Math.floor(o);return Math.max(0,Math.min(e-1,Math.floor(r*e)))}function Ft(o,e){let t=new Uint8Array(e*e),r=o.length/6;for(let n=0;n<r;n++){let s=n*6,a=o[s+0]*e,c=o[s+1]*e,l=o[s+2]*e,f=o[s+3]*e,i=o[s+4]*e,g=o[s+5]*e,u=Math.max(0,Math.floor(Math.min(a,l,i))-1),b=Math.min(e-1,Math.ceil(Math.max(a,l,i))+1),E=Math.max(0,Math.floor(Math.min(c,f,g))-1),M=Math.min(e-1,Math.ceil(Math.max(c,f,g))+1),H=(l-a)*(g-c)-(i-a)*(f-c);if(Math.abs(H)<1e-4){let A=Math.max(0,Math.min(e-1,Math.round(a))),v=Math.max(0,Math.min(e-1,Math.round(c))),p=Math.max(0,Math.min(e-1,Math.round(l))),m=Math.max(0,Math.min(e-1,Math.round(f))),h=Math.max(0,Math.min(e-1,Math.round(i))),x=Math.max(0,Math.min(e-1,Math.round(g)));t[v*e+A]=1,t[m*e+p]=1,t[x*e+h]=1;continue}let T=1/H,S=.5/Math.max(1,Math.sqrt(Math.abs(H)));for(let A=E;A<=M;A++){let v=A+.5;for(let p=u;p<=b;p++){let m=p+.5,h=((l-m)*(g-v)-(i-m)*(f-v))*T,x=((i-m)*(c-v)-(a-m)*(g-v))*T,d=1-h-x;h>=-S&&x>=-S&&d>=-S&&(t[A*e+p]=1)}}}return t}function ct(o,e,t,r,n){let s=t*t,a=new Int16Array(s);a.fill(-1);let c=new Int32Array(s),l=0,f=0;for(let u=0;u<s;u++)e[u]===1&&(a[u]=0,c[f++]=u);if(f===0||f===s)return;let i=[-1,0,1,-1,1,-1,0,1],g=[-1,-1,-1,0,0,1,1,1];for(;l<f;){let u=c[l++],b=a[u];if(b>=r)continue;let E=u%t,M=(u-E)/t;for(let H=0;H<8;H++){let T=E+i[H],S=M+g[H];if(T<0||T>=t||S<0||S>=t)continue;let A=S*t+T;if(a[A]!==-1)continue;let v=0,p=0,m=0,h=0;for(let x=0;x<8;x++){let d=T+i[x],y=S+g[x];if(d<0||d>=t||y<0||y>=t)continue;let w=y*t+d;if(a[w]!==-1&&a[w]<=b){let R=w*4;n?(v+=o[R+0]-128,p+=o[R+1]-128,m+=o[R+2]-128):(v+=o[R+0],p+=o[R+1],m+=o[R+2]),h++}}if(h>0){let x=A*4;if(n){let d=v/h,y=p/h,w=m/h,R=Math.hypot(d,y,w)||1;o[x+0]=Math.max(0,Math.min(255,Math.round(d/R*127+128))),o[x+1]=Math.max(0,Math.min(255,Math.round(y/R*127+128))),o[x+2]=Math.max(0,Math.min(255,Math.round(w/R*127+128)))}else o[x+0]=Math.round(v/h),o[x+1]=Math.round(p/h),o[x+2]=Math.round(m/h);o[x+3]=255,a[A]=b+1,c[f++]=A}}}}function ut(o,e,t,r,n,s){let a=0,c=0,l=0,f=0;for(let i=-3;i<=3;i++){let g=r+i;if(!(g<0||g>=n))for(let u=-3;u<=3;u++){let b=t+u;if(b<0||b>=n)continue;let E=g*n+b;if(e[E]===0)continue;let M=1/(1+u*u+i*i),H=E*4;s?(a+=(o[H+0]-128)*M,c+=(o[H+1]-128)*M,l+=(o[H+2]-128)*M):(a+=o[H+0]*M,c+=o[H+1]*M,l+=o[H+2]*M),f+=M}}if(f<=0){let i=(r*n+t)*4;return[o[i+0],o[i+1],o[i+2]]}if(s){let i=Math.hypot(a,c,l)||1;return[Math.max(0,Math.min(255,Math.round(a/i*127+128))),Math.max(0,Math.min(255,Math.round(c/i*127+128))),Math.max(0,Math.min(255,Math.round(l/i*127+128)))]}return[a/f,c/f,l/f]}function dt(o,e,t,r,n){let s=t*t,a=new Uint8Array(s);if(n&&n.triangles.length>0&&n.isAtlas){let c=Ft(n.triangles,t),l=!1;for(let i=0;i<s;i++)c[i]===1&&e[i]>=230&&(a[i]=1,l=!0);l||a.fill(1);let f=new Uint8Array(s);for(let i=1;i<t-1;i++)for(let g=1;g<t-1;g++){let u=i*t+g;a[u]===1&&a[u-1]===1&&a[u+1]===1&&a[u-t]===1&&a[u+t]===1&&(f[u]=1)}if(!r){let i=new Uint8Array(o);for(let g=1;g<t-1;g++)for(let u=1;u<t-1;u++){let b=g*t+u;if(a[b]===1&&f[b]===0){let E=b*4,M=i[E]*.299+i[E+1]*.587+i[E+2]*.114,H=0,T=0,S=0,A=0,v=0;for(let p=-1;p<=1;p++)for(let m=-1;m<=1;m++){let h=(g+p)*t+(u+m);if(f[h]===1){let x=h*4,d=i[x]*.299+i[x+1]*.587+i[x+2]*.114;d>v&&(v=d),H+=i[x],T+=i[x+1],S+=i[x+2],A++}}A>0&&M<v*.78&&(o[E+0]=Math.round(H/A),o[E+1]=Math.round(T/A),o[E+2]=Math.round(S/A))}}}if(n.seamPairs.length>0){let i=new Uint8Array(o),g=[.92,.62,.3,.12],u=(b,E,M,H,T,S)=>{if(b<0||b>=t||E<0||E>=t)return;let A=E*t+b;if(a[A]===0)return;let v=A*4,p=1-S;if(r){let m=(i[v+0]-128)*p+(M-128)*S,h=(i[v+1]-128)*p+(H-128)*S,x=(i[v+2]-128)*p+(T-128)*S,d=Math.hypot(m,h,x)||1;o[v+0]=Math.max(0,Math.min(255,Math.round(m/d*127+128))),o[v+1]=Math.max(0,Math.min(255,Math.round(h/d*127+128))),o[v+2]=Math.max(0,Math.min(255,Math.round(x/d*127+128)))}else o[v+0]=Math.round(i[v+0]*p+M*S),o[v+1]=Math.round(i[v+1]*p+H*S),o[v+2]=Math.round(i[v+2]*p+T*S)};for(let b of n.seamPairs){let E=Math.hypot(b.uB1-b.uA1,b.vB1-b.vA1)*t,M=Math.hypot(b.uB2-b.uA2,b.vB2-b.vA2)*t,H=Math.max(2,Math.min(1024,Math.ceil(Math.max(E,M))));for(let T=0;T<=H;T++){let S=T/H,A=Fe(b.uA1+(b.uB1-b.uA1)*S,t,!0),v=Fe(b.vA1+(b.vB1-b.vA1)*S,t,!0),p=Fe(b.uA2+(b.uB2-b.uA2)*S,t,!0),m=Fe(b.vA2+(b.vB2-b.vA2)*S,t,!0),h=ut(i,f,A,v,t,r),x=ut(i,f,p,m,t,r),d=r?h:[(h[0]+x[0])*.5,(h[1]+x[1])*.5,(h[2]+x[2])*.5],y=r?x:d;for(let w=-3;w<=3;w++)for(let R=-3;R<=3;R++){let P=Math.round(Math.hypot(R,w));if(P>=g.length)continue;let L=r?g[P]*.88:g[P];u(A+R,v+w,d[0],d[1],d[2],L),u(p+R,m+w,y[0],y[1],y[2],L)}}}}ct(o,a,t,14,r)}else{let c=!1;for(let l=0;l<s;l++)e[l]>=230?a[l]=1:c=!0;c&&ct(o,a,t,14,r)}}function ft(o,e,t,r,n,s){if(s!==1&&s!==2)throw new RangeError("Packed PBR scalar channel must be G or B.");if(e<0||r<0||n<0||e+n*4>o.length||r+n*4>t.length)throw new RangeError("Packed PBR scalar data is outside the texture buffer.");for(let a=0;a<n;a++)o[e+a*4+s]=t[r+a*4+s]}var re=256,Ge=14,le=1024,fe=8,de=100;var Ne={none:0,"brushed-metal":1,"carbon-weave":2,vulcanite:3,guilloche:4,concrete:5,"cedar-wood":6,travertine:7,limestone:8,brick:9,terrazzo:10,"ceramic-tile":11,plaster:12,"corten-steel":13};function Pe(o,e,t,r){let n=(o%t+t)%t,s=(e%r+r)%r,a=n*374761393+s*668265263;return a=(a^a>>13)*1274126177,((a^a>>16)>>>0)/4294967295}function Qe(o,e,t,r){let n=o*t,s=e*r,a=Math.floor(n),c=Math.floor(s),l=n-a,f=s-c,i=l*l*(3-2*l),g=f*f*(3-2*f),u=Pe(a,c,t,r),b=Pe(a+1,c,t,r),E=Pe(a,c+1,t,r),M=Pe(a+1,c+1,t,r);return u+(b-u)*i+(E-u)*g+(u-b-E+M)*i*g}function pt(o,e,t){return Qe(o,e,t,t)}function De(o,e,t,r,n=4){let s=0,a=.5,c=0,l=t,f=r;for(let i=0;i<n;i++)s+=Qe(o,e,l,f)*a,c+=a,a*=.5,l*=2,f*=2;return s/c}function he(o,e,t,r=4){return De(o,e,t,t,r)}function zt(o,e,t,r,n){for(let s=0;s<e;s++){let a=(s-1+e)%e,c=(s+1)%e;for(let l=0;l<e;l++){let f=(l-1+e)%e,i=(l+1)%e,g=o[s*e+f],u=o[s*e+i],b=o[a*e+l],E=o[c*e+l],M=(g-u)*t,H=(b-E)*t,T=1,S=Math.sqrt(M*M+H*H+T*T),A=n+(s*e+l)*4;r[A+0]=Math.round((M/S*.5+.5)*255),r[A+1]=Math.round((H/S*.5+.5)*255),r[A+2]=Math.round((T/S*.5+.5)*255),r[A+3]=255}}}var ze=class{constructor(e){N(this,"albedoArray");N(this,"normalArray");N(this,"roughMetalArray");N(this,"customAlbedoArray");N(this,"customNormalArray");N(this,"customRoughMetalArray");N(this,"customEmissiveArray");N(this,"customEmissiveBytes",null);N(this,"albedoBytes");N(this,"normalBytes");N(this,"roughMetalBytes");N(this,"customAllocated",!1);N(this,"customAlbedoBytes",null);N(this,"customNormalBytes",null);N(this,"customRoughMetalBytes",null);N(this,"customIsAtlas",new Array(fe).fill(!1));N(this,"threeMapsCache",new Map);N(this,"previewCache",new Map);N(this,"customLeases",new Map);N(this,"disposed",!1);N(this,"maxAnisotropy");this.maxAnisotropy=Math.min(8,Math.max(1,e));let r=re*re*4*Ge;this.albedoBytes=new Uint8Array(r),this.normalBytes=new Uint8Array(r),this.roughMetalBytes=new Uint8Array(r);for(let n=0;n<Ge;n++)this.fillNeutralPresetLayer(n);this.generatePresetLayer("brushed-metal",1),this.generatePresetLayer("carbon-weave",2),this.generatePresetLayer("vulcanite",3),this.generatePresetLayer("guilloche",4),this.generatePresetLayer("concrete",5),this.generatePresetLayer("cedar-wood",6),this.generatePresetLayer("travertine",7),this.generatePresetLayer("limestone",8),this.generatePresetLayer("brick",9),this.generatePresetLayer("terrazzo",10),this.generatePresetLayer("ceramic-tile",11),this.generatePresetLayer("plaster",12),this.generatePresetLayer("corten-steel",13),this.albedoArray=this.createArrayTexture(this.albedoBytes,re,Ge),this.normalArray=this.createArrayTexture(this.normalBytes,re,Ge),this.roughMetalArray=this.createArrayTexture(this.roughMetalBytes,re,Ge),this.customAlbedoArray=this.createDummyArrayTex([255,255,255,255]),this.customNormalArray=this.createDummyArrayTex([128,128,255,255]),this.customRoughMetalArray=this.createDummyArrayTex([255,255,255,255]),this.customEmissiveArray=this.createDummyArrayTex([0,0,0,255])}createDummyArrayTex(e){let t=new F.DataArrayTexture(new Uint8Array(e),1,1,1);return t.format=F.RGBAFormat,t.type=F.UnsignedByteType,t.minFilter=F.LinearFilter,t.magFilter=F.LinearFilter,t.wrapS=F.RepeatWrapping,t.wrapT=F.RepeatWrapping,t.generateMipmaps=!1,t.needsUpdate=!0,t}createArrayTexture(e,t,r){let n=new F.DataArrayTexture(e,t,t,r);return n.format=F.RGBAFormat,n.type=F.UnsignedByteType,n.minFilter=F.LinearFilter,n.magFilter=F.LinearFilter,n.wrapS=F.RepeatWrapping,n.wrapT=F.RepeatWrapping,n.generateMipmaps=!1,n.needsUpdate=!0,n}ensureCustomAllocated(){if(this.customAllocated)return;let t=le*le*4*fe;this.customAlbedoBytes=new Uint8Array(t),this.customNormalBytes=new Uint8Array(t),this.customRoughMetalBytes=new Uint8Array(t);for(let r=0;r<fe;r++)this.fillNeutralCustomSlice(r);this.customAlbedoArray.dispose(),this.customNormalArray.dispose(),this.customRoughMetalArray.dispose(),this.customAlbedoArray=this.createArrayTexture(this.customAlbedoBytes,le,fe),this.customNormalArray=this.createArrayTexture(this.customNormalBytes,le,fe),this.customRoughMetalArray=this.createArrayTexture(this.customRoughMetalBytes,le,fe),this.customAllocated=!0}fillNeutralPresetLayer(e){let t=re*re*4,r=e*t;for(let n=0;n<re*re;n++){let s=r+n*4;this.albedoBytes[s+0]=255,this.albedoBytes[s+1]=255,this.albedoBytes[s+2]=255,this.albedoBytes[s+3]=255,this.normalBytes[s+0]=128,this.normalBytes[s+1]=128,this.normalBytes[s+2]=255,this.normalBytes[s+3]=255,this.roughMetalBytes[s+0]=255,this.roughMetalBytes[s+1]=255,this.roughMetalBytes[s+2]=255,this.roughMetalBytes[s+3]=255}}fillNeutralCustomSlice(e){if(!this.customAlbedoBytes||!this.customNormalBytes||!this.customRoughMetalBytes)return;let t=le*le,r=e*t*4;for(let n=0;n<t;n++){let s=r+n*4;this.customAlbedoBytes[s+0]=255,this.customAlbedoBytes[s+1]=255,this.customAlbedoBytes[s+2]=255,this.customAlbedoBytes[s+3]=255,this.customNormalBytes[s+0]=128,this.customNormalBytes[s+1]=128,this.customNormalBytes[s+2]=255,this.customNormalBytes[s+3]=255,this.customRoughMetalBytes[s+0]=255,this.customRoughMetalBytes[s+1]=255,this.customRoughMetalBytes[s+2]=255,this.customRoughMetalBytes[s+3]=255}}upscalePresetToCustomSlice(e,t){if(!this.customAlbedoBytes||!this.customNormalBytes||!this.customRoughMetalBytes)return;let r=le/re,n=e*re*re*4,s=t*le*le*4,a=(c,l,f)=>{for(let i=0;i<le;i++){let g=Math.min(re-1,Math.floor(i/r));for(let u=0;u<le;u++){let b=Math.min(re-1,Math.floor(u/r)),E=n+(g*re+b)*4,M=s+(i*le+u)*4;l[M+0]=c[E+0],l[M+1]=c[E+1],l[M+2]=c[E+2],l[M+3]=f?255:c[E+3]}}};a(this.albedoBytes,this.customAlbedoBytes,!1),a(this.normalBytes,this.customNormalBytes,!0),a(this.roughMetalBytes,this.customRoughMetalBytes,!1)}generatePresetLayer(e,t){let r=re,n=new Float32Array(r*r),s=t*r*r*4,a=2;for(let c=0;c<r;c++){let l=c/r;for(let f=0;f<r;f++){let i=f/r,g=c*r+f,u=s+g*4,b=255,E=255,M=255,H=1,T=.5;if(e==="brushed-metal"){let A=De(i,l,2,32,3),v=Qe(i,l,8,96),p=.85+A*.11+v*.04;b=E=M=Math.round(p*255),T=A*.72+v*.28,H=.78+A*.42,a=1.4}else if(e==="carbon-weave"){let v=i*12,p=l*12,m=Math.floor(v),h=Math.floor(p),x=v-m,d=p-h,w=(m+h)%4<2,R=w?Math.sin(x*Math.PI)*(.85+.15*Math.sin(d*Math.PI*6)):Math.sin(d*Math.PI)*(.85+.15*Math.sin(x*Math.PI*6)),P=w?.52+R*.42:.38+R*.36;b=E=M=Math.round(P*255),T=R,H=w?.55+(1-R)*.45:.82+(1-R)*.35,a=3.2}else if(e==="vulcanite"){let A=he(i,l,24,3),v=pt(i,l,48),p=Math.pow(A*.72+v*.28,1.35),m=.7+p*.3;b=E=M=Math.round(m*255),T=p,H=.85+(1-p)*.35,a=4}else if(e==="guilloche"){let A=i-.5,v=l-.5,p=Math.sqrt(A*A+v*v),m=Math.atan2(v,A),h=Math.cos(m*48)*.5+.5,x=Math.cos(p*Math.PI*44)*.5+.5,d=Math.max(Math.abs(A),Math.abs(v)),y=d<.44?1:Math.max(0,(.5-d)/.06),w=.5+(h*.55+x*.45-.5)*y,R=.65+w*.35;b=E=M=Math.round(R*255),T=w,H=.6+(1-w)*.5,a=2.4}else if(e==="concrete"){let A=he(i,l,6,4),v=he(i,l,24,3),p=v<.32?(.32-v)*1.8:0,m=Math.abs((l*4+.5)%1-.5)>.486?.12:0,h=Math.max(.45,Math.min(1,.78+(A-.5)*.28-p*.4-m));b=Math.round(h*255),E=Math.round(h*.99*255),M=Math.round(h*.96*255),T=A*.65+v*.35-p*.5-m,H=.85+p*.3+(1-A)*.2,a=3}else if(e==="cedar-wood"){let A=he(i,l,4,3)*.35,v=Math.sin((i*10+A*8)*Math.PI*2)*.5+.5,p=De(i,l,24,3,3),m=v*.65+p*.35;b=Math.round((.68+m*.32)*255),E=Math.round((.54+m*.3)*255),M=Math.round((.42+m*.26)*255),T=m*.7+p*.3,H=.78+(1-m)*.38,a=2.2}else if(e==="travertine"){let A=he(i,l,4,4),v=Math.pow(Math.abs(Math.sin((l*3+A*2.2)*Math.PI)),.35),p=he(i*2,l*4,16,3),m=p<.28?(.28-p)*1.4:0,h=Math.max(.55,Math.min(1,.72+v*.26-m*.35));b=Math.round(h*255),E=Math.round(h*.96*255),M=Math.round(h*.9*255),T=v*.6+p*.4-m*.7,H=.72+m*.6+(1-v)*.25,a=2.6}else if(e==="limestone"){let A=De(i,l,4,9,3),v=he(i,l,30,24),p=Math.pow(Math.max(0,Math.cos((l*5+A*.7)*Math.PI*2)),16),m=v<.29?(.29-v)*1.4:0,h=Math.max(.56,Math.min(1,.83+(A-.5)*.18+p*.08-m*.22));b=Math.round(h*255),E=Math.round(h*.99*255),M=Math.round(h*.95*255),T=A*.62+v*.38-m*.5,H=.82+m*.45+(1-p)*.12,a=2}else if(e==="brick"){let v=Math.floor(l*6),p=l*6%1,m=4,h=v%2?.5:0,d=(i*m+h)%1,y=p<.045||p>.955||d<.035||d>.965,w=he(i,l,28,22),R=y?.67+w*.08:.88+w*.12;b=E=M=Math.round(R*255),T=y?.12+w*.12:.62+w*.2,H=y?1.14:.92+(1-w)*.18,a=3.4}else if(e==="terrazzo"){let v=i*18,p=l*18,m=Math.floor(v),h=Math.floor(p),x=v-m,d=p-h,y=Pe(m,h,18,18),w=.22+Pe(m+17,h,18,18)*.56,R=.22+Pe(m,h+31,18,18)*.56,P=.11+y*.12,L=.09+Pe(m+7,h+13,18,18)*.15,V=(x-w)/P,ce=(d-R)/L,D=V*V+ce*ce<1,z=he(i,l,35,35),_=D?.62+y*.32:.93+z*.07;b=Math.round(_*255),E=Math.round(_*(D?.96:.99)*255),M=Math.round(_*(D?.91:.97)*255),T=D?.35+y*.42:.52+z*.08,H=D?.9+y*.35:.94+z*.12,a=1.8}else if(e==="ceramic-tile"){let v=i*4%1,p=l*4%1,h=Math.min(v,1-v,p,1-p)<.025,x=he(i,l,16,16),d=h?.62:.96+x*.04;b=E=M=Math.round(d*255),T=h?.25:.48+x*.04,H=h?1.14:.88+x*.12,a=1.35}else if(e==="plaster"){let A=he(i,l,14,13),v=pt(i,l,62),p=Math.pow(Math.max(0,Math.sin((i*8+A*1.4)*Math.PI)),5),m=.82+(A-.5)*.16+(v-.5)*.11+p*.025;b=E=M=Math.round(Math.max(.62,Math.min(1,m))*255),T=A*.56+v*.34+p*.1,H=.91+(1-v)*.2,a=1.5}else if(e==="corten-steel"){let A=he(i,l,7,7),v=he(i,l,27,24),p=De(i,l,5,28,3),m=Math.max(0,A*.72+v*.28-.56),h=Math.max(.58,Math.min(1,.91-m*.36+(p-.5)*.08));b=Math.round(h*255),E=Math.round(h*(.97-m*.04)*255),M=Math.round(h*(.91-m*.1)*255),T=A*.5+v*.35+p*.15,H=.88+m*.38,a=2.3}n[g]=T,this.albedoBytes[u+0]=b,this.albedoBytes[u+1]=E,this.albedoBytes[u+2]=M,this.albedoBytes[u+3]=255;let S=Math.max(12,Math.min(255,Math.round(H*255)));this.roughMetalBytes[u+0]=S,this.roughMetalBytes[u+1]=S,this.roughMetalBytes[u+2]=255,this.roughMetalBytes[u+3]=255}}zt(n,r,a,this.normalBytes,s)}ensureCustomEmissiveAllocated(){this.customEmissiveBytes||(this.customEmissiveBytes=new Uint8Array(512*512*4*fe),this.customEmissiveArray.dispose(),this.customEmissiveArray=this.createArrayTexture(this.customEmissiveBytes,512,fe))}allocateCustomLayer(e="none",t=!1){if(this.disposed)throw new Error("Texture manager has been disposed.");let r=0;for(;r<fe&&this.customLeases.has(de+r);)r++;if(r===fe)throw new Error("All eight custom texture layers are in use; restore preset maps before adding another textured material.");this.ensureCustomAllocated();let n=Ne[e];n===0?this.fillNeutralCustomSlice(r):this.upscalePresetToCustomSlice(n,r),this.customEmissiveBytes&&(this.customEmissiveBytes.fill(0,r*512*512*4,(r+1)*512*512*4),this.customEmissiveArray.addLayerUpdate(r),this.customEmissiveArray.needsUpdate=!0),this.customIsAtlas[r]=t;let s=de+r;return this.customAlbedoArray.addLayerUpdate(r),this.customNormalArray.addLayerUpdate(r),this.customRoughMetalArray.addLayerUpdate(r),this.invalidateLayer(s),this.customLeases.set(s,Symbol("texture layer")),s}releaseCustomLayer(e){this.customLeases.delete(e)&&(this.customIsAtlas[e-de]=!1,this.invalidateLayer(e))}writeImageToLayer(e,t,r,n=!1,s,a=!1){if(this.disposed||!this.customLeases.has(e))throw new Error("Texture layer is no longer reserved.");if(this.ensureCustomAllocated(),!this.customAlbedoBytes||!this.customNormalBytes||!this.customRoughMetalBytes)return;let c=e-de;if(c<0||c>=fe)return;let l=t==="emissive"?512:le,f=document.createElement("canvas");f.width=l,f.height=l;let i=f.getContext("2d");if(!i)throw new Error("Unable to prepare texture image.");i.imageSmoothingEnabled=!0,i.imageSmoothingQuality="high",n?(i.save(),i.translate(0,l),i.scale(1,-1),i.drawImage(r,0,0,l,l),i.restore()):i.drawImage(r,0,0,l,l);let g=i.getImageData(0,0,l,l).data,u=l*l,b=u*4,E=c*b,M=new Uint8Array(b),H=new Uint8Array(u);for(let T=0;T<u;T++){let S=T*4;H[T]=g[S+3],M[S+0]=g[S+0],M[S+1]=g[S+1],M[S+2]=g[S+2],M[S+3]=255}if(dt(M,H,l,t==="normal",s),s&&(this.customIsAtlas[c]=s.isAtlas),t==="emissive")this.ensureCustomEmissiveAllocated(),this.customEmissiveBytes.set(M,E),this.customEmissiveArray.addLayerUpdate(c),this.customEmissiveArray.needsUpdate=!0;else if(t==="opacity"){for(let T=0;T<u;T++)this.customAlbedoBytes[E+T*4+3]=g[T*4+1];this.customAlbedoArray.addLayerUpdate(c),this.customAlbedoArray.needsUpdate=!0}else if(t==="albedo"){for(let T=0;T<u;T++)M[T*4+3]=a?H[T]:this.customAlbedoBytes[E+T*4+3];this.customAlbedoBytes.set(M,E),this.customAlbedoArray.addLayerUpdate(c),this.customAlbedoArray.needsUpdate=!0}else if(t==="normal")this.customNormalBytes.set(M,E),this.customNormalArray.addLayerUpdate(c),this.customNormalArray.needsUpdate=!0;else{let T=t==="roughness"?1:2;ft(this.customRoughMetalBytes,E,M,0,u,T),this.customRoughMetalArray.addLayerUpdate(c),this.customRoughMetalArray.needsUpdate=!0}this.invalidateLayer(e)}async writeFileToLayer(e,t,r,n){let s=this.customLeases.get(e);if(this.disposed||!s)throw new Error("Texture layer is no longer reserved.");let a=URL.createObjectURL(r);try{let c=await new Promise((l,f)=>{let i=new Image;i.onload=()=>l(i),i.onerror=()=>f(new Error(`Unable to decode image ${r.name}`)),i.src=a});if(this.disposed||this.customLeases.get(e)!==s)throw new Error("Texture upload was cancelled; its layer has been released.");this.writeImageToLayer(e,t,c,!1,n)}finally{URL.revokeObjectURL(a)}}getLayerShaderInfo(e){if(e>=de){let t=Math.max(0,Math.min(fe-1,e-de));return{slice:t,modeFlag:this.customIsAtlas[t]?2:1}}return{slice:e,modeFlag:0}}disposeMapSet(e){new Set([e.map,e.normalMap,e.roughnessMap,e.metalnessMap]).forEach(t=>t?.dispose())}clearThreeMapsCache(){for(let e of this.threeMapsCache.values())this.disposeMapSet(e);this.threeMapsCache.clear()}invalidateLayer(e){let t=String(e)+":";for(let[r,n]of this.threeMapsCache)r.startsWith(t)&&(this.disposeMapSet(n),this.threeMapsCache.delete(r));for(let r of this.previewCache.keys())r.startsWith(t)&&this.previewCache.delete(r);this.albedoArray.needsUpdate=!0,this.normalArray.needsUpdate=!0,this.roughMetalArray.needsUpdate=!0,this.customAlbedoArray.needsUpdate=!0,this.customNormalArray.needsUpdate=!0,this.customRoughMetalArray.needsUpdate=!0}getMapPreviewDataUrl(e,t){let r=String(e)+":"+t,n=this.previewCache.get(r);if(n)return n;let s=e>=de,a=s?e-de:e,c=t==="emissive"?512:s?le:re,l=t==="emissive"?this.customEmissiveBytes:t==="albedo"||t==="opacity"?s?this.customAlbedoBytes:this.albedoBytes:t==="normal"?s?this.customNormalBytes:this.normalBytes:s?this.customRoughMetalBytes:this.roughMetalBytes;if(!l)return null;let f=72,i=document.createElement("canvas");i.width=f,i.height=f;let g=i.getContext("2d");if(!g)return null;let u=g.createImageData(f,f),b=a*c*c*4;for(let M=0;M<f;M++){let H=Math.min(c-1,Math.floor(M/f*c));for(let T=0;T<f;T++){let S=Math.min(c-1,Math.floor(T/f*c)),A=b+(H*c+S)*4,v=(M*f+T)*4;if(t==="opacity")u.data[v]=u.data[v+1]=u.data[v+2]=l[A+3];else if(t==="roughness"||t==="metalness"){let p=l[A+(t==="roughness"?1:2)];u.data[v]=p,u.data[v+1]=p,u.data[v+2]=p}else u.data[v]=l[A],u.data[v+1]=l[A+1],u.data[v+2]=l[A+2];u.data[v+3]=255}}g.putImageData(u,0,0);let E=i.toDataURL("image/png");return this.previewCache.set(r,E),E}getThreeMapsForLayer(e,t,r=t,n=0,s=0,a=0){if(e===0)return{map:null,normalMap:null,roughnessMap:null,metalnessMap:null};let c=e>=de,l=c?e-de:e,f=c?le:re,i=c&&!!this.customIsAtlas[l],g=[e,t,r,n,s,a].join(":"),u=this.threeMapsCache.get(g);if(!u){let E=c?this.customAlbedoBytes:this.albedoBytes,M=c?this.customNormalBytes:this.normalBytes,H=c?this.customRoughMetalBytes:this.roughMetalBytes;if(!E||!M||!H)return{map:null,normalMap:null,roughnessMap:null,metalnessMap:null};let T=f*f*4,S=l*T,A=(p,m)=>{let h=new Uint8Array(T);h.set(p.subarray(S,S+T));let x=new F.DataTexture(h,f,f,F.RGBAFormat);x.colorSpace=m?F.SRGBColorSpace:F.NoColorSpace;let d=i&&t<=1.02&&r<=1.02?F.ClampToEdgeWrapping:F.RepeatWrapping;return x.wrapS=d,x.wrapT=d,x.minFilter=F.LinearMipmapLinearFilter,x.magFilter=F.LinearFilter,x.generateMipmaps=!0,x.anisotropy=this.maxAnisotropy,x.needsUpdate=!0,x},v=A(H,!1);u={map:A(E,!0),normalMap:A(M,!1),roughnessMap:v,metalnessMap:v},this.threeMapsCache.set(g,u)}let b=i&&t<=1.02&&r<=1.02?F.ClampToEdgeWrapping:F.RepeatWrapping;return new Set([u.map,u.normalMap,u.roughnessMap,u.metalnessMap]).forEach(E=>{E&&(E.repeat.set(t,r),E.offset.set(n,s),E.center.set(.5,.5),E.rotation=a*Math.PI/180,E.updateMatrix(),(E.wrapS!==b||E.wrapT!==b)&&(E.wrapS=b,E.wrapT=b,E.needsUpdate=!0))}),u}resetCustomCounter(){this.customLeases.clear(),this.customIsAtlas.fill(!1);for(let[e,t]of this.threeMapsCache)Number(e.split(":")[0])>=de&&(this.disposeMapSet(t),this.threeMapsCache.delete(e))}dispose(){this.disposed=!0,this.customLeases.clear(),this.albedoArray.dispose(),this.normalArray.dispose(),this.roughMetalArray.dispose(),this.customAlbedoArray.dispose(),this.customNormalArray.dispose(),this.customRoughMetalArray.dispose(),this.customEmissiveArray.dispose(),this.customEmissiveBytes=null,this.clearThreeMapsCache()}};function _t(o,e){let t=o.emissiveIntensity>.01,r=t?o.emissiveOpacity??1:1,n=t?1:o.surfaceOpacity??1,s=r*n,a=new O.MeshPhysicalMaterial({color:new O.Color(o.color),opacity:s,transparent:s<.999,depthWrite:s>=.999,roughness:o.roughness,metalness:o.metalness,ior:o.ior,clearcoat:o.clearcoat,clearcoatRoughness:Math.max(.04,o.roughness*.4),envMapIntensity:1.05});return o.transmission>.05&&(e?(a.transparent=!0,a.opacity=Math.max(.28,1-o.transmission*.65)*s,a.depthWrite=!1):(a.transmission=o.transmission,a.opacity=s,a.transparent=s<.999,a.depthWrite=s>=.999,a.thickness=.65,a.attenuationColor=new O.Color(o.color),a.attenuationDistance=1.6)),o.emissiveIntensity>.01&&(a.emissive=new O.Color(o.color),a.emissiveIntensity=o.emissiveIntensity),a}async function yt(o,e,t,r){let n=o.name.split(".").pop()?.toLowerCase()??"",s=await o.arrayBuffer(),a;if(n==="glb"||n==="gltf"){let v=new Vt;a=(await new Promise((m,h)=>{v.parse(s,"",x=>m(x),h)})).scene}else if(n==="obj"){let v=new TextDecoder().decode(s);a=new kt().parse(v)}else if(n==="stl"){let p=new Ot().parse(s);p.computeVertexNormals();let m=new O.Mesh(p);a=new O.Group,a.add(m)}else throw new Error(`Unsupported format ".${n}". Please import GLB, GLTF, OBJ, or STL.`);a.updateMatrixWorld(!0);let c=new O.Box3().setFromObject(a);if(c.isEmpty())throw new Error("The imported file contains no renderable 3D geometry.");let l=new O.Vector3,f=new O.Vector3;c.getSize(l),c.getCenter(f);let g=1.45/Math.max(l.x,l.y,l.z,1e-4),u=new O.Vector3(-f.x*g,-c.min.y*g,-f.z*g),b=new O.Group;a.position.copy(u),a.scale.setScalar(g),b.add(a),b.updateMatrixWorld(!0);let E=[],M=new Map,H=new Map,T=new Map,S=new Map,A=1;if(b.traverse(v=>{let p=v;if(!p.isMesh||!p.geometry)return;let m=p.geometry;m.getAttribute("normal")||m.computeVertexNormals(),m.getAttribute("uv")||(p.geometry=mt(m,1));let h=Array.isArray(p.material)?p.material[0]:p.material,x=h,d=h?h.uuid:"imported_default",y=M.get(d);if(!y)if(E.length>=20)y=E[0].id;else{y=`imported_mat_${E.length+1}`,M.set(d,y),T.set(y,x);let V=x&&x.color?`#${x.color.getHexString()}`:E.length===0?"#cfd3d9":"#9ca3af",ce=x&&typeof x.roughness=="number"?x.roughness:.45,D=x&&typeof x.metalness=="number"?x.metalness:.15,z=x&&x.name||p.name||`Surface ${E.length+1}`,_=!!x?.map?.image,pe=!!x?.normalMap?.image,ue=!!x?.roughnessMap?.image,k=!!x?.metalnessMap?.image,C=!!x?.emissiveMap?.image,I=x?.emissive?Math.max(x.emissive.r,x.emissive.g,x.emissive.b):0,G=x?.normalScale&&typeof x.normalScale.x=="number"?Math.max(0,Math.min(2,x.normalScale.x)):1;E.push({id:y,name:z.slice(0,24),color:V,roughness:Math.max(.03,Math.min(1,ce)),metalness:Math.max(0,Math.min(1,D)),surfaceOpacity:Math.max(0,Math.min(1,x&&typeof x.opacity=="number"?x.opacity:1)),ior:1.5,transmission:0,clearcoat:.1,emissiveIntensity:I*(x?.emissiveIntensity??1),emissiveColor:I>0?"#"+x.emissive.clone().multiplyScalar(1/I).getHexString():"#ffffff",importedEmission:C||I>0,hasCustomEmissive:C,hasCustomOpacity:_&&!!(x?.transparent||x?.alphaTest),alphaCutoff:x?.alphaTest||0,texturePreset:"none",uvScale:1,normalStrength:G,hasCustomAlbedo:_,hasCustomNormal:pe,hasCustomRoughness:ue,hasCustomMetalness:k})}let w=E.find(V=>V.id===y),R=_t(w,e);p.material=R,p.castShadow=!0,p.receiveShadow=!0,p.userData.materialId=y,p.userData.partName=p.name||`Mesh Part ${A++}`;let P=H.get(y)??[];P.push(p),H.set(y,P);let L=S.get(y)??[];L.push(p.geometry),S.set(y,L)}),E.length===0)throw new Error("No mesh triangles found in the imported file.");if(t&&r){let v=[],p=new Map;try{for(let m of E){let h=T.get(m.id),x=!!h?.map?.image,d=!!h?.normalMap?.image,y=!!h?.roughnessMap?.image,w=!!h?.metalnessMap?.image;if(x||d||y||w||h?.emissiveMap?.image){let R=S.get(m.id)??[],P=ht(R),L=t.allocateCustomLayer("none",P.isAtlas);v.push(L),h?.map?.image&&t.writeImageToLayer(L,"albedo",h.map.image,!!h.map.flipY,P,m.hasCustomOpacity),h?.normalMap?.image&&t.writeImageToLayer(L,"normal",h.normalMap.image,!!h.normalMap.flipY,P),h?.roughnessMap?.image&&t.writeImageToLayer(L,"roughness",h.roughnessMap.image,!!h.roughnessMap.flipY,P),h?.metalnessMap?.image&&t.writeImageToLayer(L,"metalness",h.metalnessMap.image,!!h.metalnessMap.flipY,P),h?.emissiveMap?.image&&t.writeImageToLayer(L,"emissive",h.emissiveMap.image,!!h.emissiveMap.flipY,P),p.set(m.id,L)}else p.set(m.id,0)}for(let[m,h]of p)r.set(m,h)}catch(m){for(let h of v)t.releaseCustomLayer(h);throw b.traverse(h=>{let x=h;if(x.isMesh){x.geometry?.dispose();for(let d of Array.isArray(x.material)?x.material:[x.material])d?.dispose()}}),m}}return{group:b,materials:E,meshMap:H,rayTransform:{scale:g,offset:u}}}import*as B from"three";function vt(o){let e=Math.max(1e3,Math.min(4e4,o))/100,t,r,n;return e<=66?(t=255,r=99.4708025861*Math.log(e)-161.1195681661,n=e<=19?0:138.5177312231*Math.log(e-10)-305.0447927307):(t=329.698727446*Math.pow(e-60,-.1332047592),r=288.1221695283*Math.pow(e-60,-.0755148492),n=255),[Math.max(0,Math.min(255,t))/255,Math.max(0,Math.min(255,r))/255,Math.max(0,Math.min(255,n))/255]}function Ve(o){let e=o.replace("#",""),t=parseInt(e.length===3?e.split("").map(c=>c+c).join(""):e,16),r=c=>c<=.04045?c/12.92:Math.pow((c+.055)/1.055,2.4),n=(t>>16&255)/255,s=(t>>8&255)/255,a=(t&255)/255;return[r(n),r(s),r(a)]}function gt(o,e,t){let r=o*Math.PI/180,n=e*Math.PI/180,s=Math.cos(n),a=t*s*Math.sin(r),c=t*Math.sin(n),l=t*s*Math.cos(r);return[a,c,l]}var Le=4,ae=24,xt=`precision highp float;
in vec3 position;
in vec2 uv;
out vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`,Xt=`precision highp float;
precision highp int;
precision highp sampler2DArray;

in vec2 vUv;
out vec4 fragColor;

uniform sampler2D uPrevFrame;
uniform sampler2D uBvhTex;
uniform sampler2D uTriPosTex;
uniform sampler2D uTriNormTex;
uniform sampler2D uTriUvTex;

uniform sampler2DArray uAlbedoArray;
uniform sampler2DArray uNormalArray;
uniform sampler2DArray uRoughMetalArray;

uniform sampler2DArray uCustomAlbedoArray;
uniform sampler2DArray uCustomNormalArray;
uniform sampler2DArray uCustomRoughMetalArray;
uniform sampler2DArray uCustomEmissiveArray;

uniform int uTexWidth;
uniform int uSampleIndex;
uniform int uMaxBounces;
uniform int uClayMode;
uniform int uEnvMode;
uniform float uEnvIntensity;
uniform vec2 uResolution;

uniform vec3 uCamPos;
uniform vec3 uCamRight;
uniform vec3 uCamUp;
uniform vec3 uCamForward;
uniform float uTanHalfFov;
uniform float uAspect;
uniform float uOrthoHeight;

// Light uniforms: posRadius = (x, y, z, radius), colorEnabled = (r, g, b, enabled ? 1.0 : 0.0)
uniform vec4 uLightPosRadius[${Le}];
uniform vec4 uLightColorEnabled[${Le}];

// Material uniforms: 7 vec4s per material
// matA = (albedo.r, albedo.g, albedo.b, roughness)
// matB = (metalness, ior, transmission, clearcoat)
// matC = (emissiveIntensity, emitterOpacity, surfaceOpacity, 0)
// matD = (texSlice, legacyScale, normalStrength, modeFlag: 0=preset, 1=custom tile, 2=custom atlas)
// matE = (scaleU, scaleV, rotationRadians, offsetU)
// matF = (offsetV, customMetalnessFlag, opacity map flag + alpha cutoff, emissive map flag)
// matG = (linear emission RGB, imported emission flag)
uniform vec4 uMatA[${ae}];
uniform vec4 uMatB[${ae}];
uniform vec4 uMatC[${ae}];
uniform vec4 uMatD[${ae}];
uniform vec4 uMatE[${ae}];
uniform vec4 uMatF[${ae}];
uniform vec4 uMatG[${ae}];

const float PI = 3.14159265359;
const float INF = 1e20;

// PCG hash RNG
uint rngState;

uint pcgHash(uint v) {
  uint state = v * 747796405u + 2891336453u;
  uint word = ((state >> ((state >> 28u) + 4u)) ^ state) * 277803737u;
  return (word >> 22u) ^ word;
}

float rand() {
  rngState = pcgHash(rngState);
  return float(rngState) / 4294967295.0;
}

vec4 fetchTexel(sampler2D tex, int idx) {
  int x = idx & 1023;
  int y = idx >> 10;
  return texelFetch(tex, ivec2(x, y), 0);
}

// AABB slab test
float intersectAABB(vec3 ro, vec3 invRd, vec3 bMin, vec3 bMax, float maxT) {
  vec3 t0 = (bMin - ro) * invRd;
  vec3 t1 = (bMax - ro) * invRd;
  vec3 tNear = min(t0, t1);
  vec3 tFar = max(t0, t1);
  float tEnter = max(max(tNear.x, tNear.y), max(tNear.z, 0.0002));
  float tExit = min(min(tFar.x, tFar.y), min(tFar.z, maxT));
  return tExit >= tEnter ? tEnter : INF;
}

// Moller-Trumbore ray-triangle intersection
bool intersectTriangle(
  vec3 ro,
  vec3 rd,
  vec3 v0,
  vec3 v1,
  vec3 v2,
  float maxT,
  out float outT,
  out float outU,
  out float outV
) {
  vec3 e1 = v1 - v0;
  vec3 e2 = v2 - v0;
  vec3 pvec = cross(rd, e2);
  float det = dot(e1, pvec);
  if (abs(det) < 1e-7) return false;
  float invDet = 1.0 / det;
  vec3 tvec = ro - v0;
  float u = dot(tvec, pvec) * invDet;
  if (u < 0.0 || u > 1.0) return false;
  vec3 qvec = cross(tvec, e1);
  float v = dot(rd, qvec) * invDet;
  if (v < 0.0 || u + v > 1.0) return false;
  float t = dot(e2, qvec) * invDet;
  if (t <= 0.0004 || t >= maxT) return false;
  outT = t;
  outU = u;
  outV = v;
  return true;
}

void buildONB(vec3 n, out vec3 t, out vec3 b) {
  vec3 up = abs(n.z) < 0.999 ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0);
  t = normalize(cross(up, n));
  b = cross(n, t);
}

struct HitInfo {
  float t;
  vec3 pos;
  vec3 normal;
  vec3 geomNormal;
  vec2 uv;
  vec3 tangent;
  vec3 bitangent;
  int matIdx;
  bool isFloor;
  vec3 floorAlbedo;
  float floorRoughness;
};

bool intersectBVH(vec3 ro, vec3 rd, inout HitInfo hit) {
  vec3 invRd = 1.0 / (rd + vec3(
    abs(rd.x) < 1e-7 ? 1e-7 : 0.0,
    abs(rd.y) < 1e-7 ? 1e-7 : 0.0,
    abs(rd.z) < 1e-7 ? 1e-7 : 0.0
  ));

  int stack[32];
  int stackPtr = 0;
  stack[stackPtr++] = 0;

  bool found = false;

  while (stackPtr > 0) {
    int nodeIdx = stack[--stackPtr];
    vec4 n0 = fetchTexel(uBvhTex, nodeIdx * 2);
    vec4 n1 = fetchTexel(uBvhTex, nodeIdx * 2 + 1);

    float boxT = intersectAABB(ro, invRd, n0.xyz, n1.xyz, hit.t);
    if (boxT >= hit.t) continue;

    int leftFirst = int(n0.w + 0.5);
    int triCount = int(n1.w + 0.5);

    if (triCount > 0) {
      for (int i = 0; i < triCount; i++) {
        int triIdx = leftFirst + i;
        vec4 p0 = fetchTexel(uTriPosTex, triIdx * 3);
        vec4 p1 = fetchTexel(uTriPosTex, triIdx * 3 + 1);
        vec4 p2 = fetchTexel(uTriPosTex, triIdx * 3 + 2);

        float t, u, v;
        if (intersectTriangle(ro, rd, p0.xyz, p1.xyz, p2.xyz, hit.t, t, u, v)) {
          hit.t = t;
          hit.pos = ro + rd * t;
          hit.matIdx = int(p0.w + 0.5);
          hit.isFloor = false;

          vec4 nm0 = fetchTexel(uTriNormTex, triIdx * 3);
          vec4 nm1 = fetchTexel(uTriNormTex, triIdx * 3 + 1);
          vec4 nm2 = fetchTexel(uTriNormTex, triIdx * 3 + 2);
          float w = 1.0 - u - v;
          hit.normal = normalize(nm0.xyz * w + nm1.xyz * u + nm2.xyz * v);
          hit.geomNormal = normalize(cross(p1.xyz - p0.xyz, p2.xyz - p0.xyz));

          vec4 uv01 = fetchTexel(uTriUvTex, triIdx * 2);
          vec4 uv2x = fetchTexel(uTriUvTex, triIdx * 2 + 1);
          vec2 uv0 = uv01.xy;
          vec2 uv1 = uv01.zw;
          vec2 uv2 = uv2x.xy;
          hit.uv = uv0 * w + uv1 * u + uv2 * v;

          vec3 dp1 = p1.xyz - p0.xyz;
          vec3 dp2 = p2.xyz - p0.xyz;
          vec2 duv1 = uv1 - uv0;
          vec2 duv2 = uv2 - uv0;
          float detUV = duv1.x * duv2.y - duv2.x * duv1.y;
          if (abs(detUV) > 1e-8) {
            float signDet = detUV >= 0.0 ? 1.0 : -1.0;
            vec3 rawT = (dp1 * duv2.y - dp2 * duv1.y) * signDet;
            vec3 rawB = (dp2 * duv1.x - dp1 * duv2.x) * signDet;
            float t2 = dot(rawT, rawT);
            float b2 = dot(rawB, rawB);
            if (t2 > 1e-12 && b2 > 1e-12) {
              hit.tangent = rawT * inversesqrt(t2);
              hit.bitangent = rawB * inversesqrt(b2);
            } else {
              buildONB(hit.normal, hit.tangent, hit.bitangent);
            }
          } else {
            buildONB(hit.normal, hit.tangent, hit.bitangent);
          }

          found = true;
        }
      }
    } else {
      int leftChild = leftFirst;
      int rightChild = leftFirst + 1;

      vec4 l0 = fetchTexel(uBvhTex, leftChild * 2);
      vec4 l1 = fetchTexel(uBvhTex, leftChild * 2 + 1);
      vec4 r0 = fetchTexel(uBvhTex, rightChild * 2);
      vec4 r1 = fetchTexel(uBvhTex, rightChild * 2 + 1);

      float distL = intersectAABB(ro, invRd, l0.xyz, l1.xyz, hit.t);
      float distR = intersectAABB(ro, invRd, r0.xyz, r1.xyz, hit.t);

      if (distL < distR) {
        if (distR < hit.t && stackPtr < 31) stack[stackPtr++] = rightChild;
        if (distL < hit.t && stackPtr < 31) stack[stackPtr++] = leftChild;
      } else {
        if (distL < hit.t && stackPtr < 31) stack[stackPtr++] = leftChild;
        if (distR < hit.t && stackPtr < 31) stack[stackPtr++] = rightChild;
      }
    }
  }

  return found;
}

float mappedOpacity(int matIdx, vec2 uv) {
  vec4 mD = uMatD[matIdx];
  vec4 mF = uMatF[matIdx];
  if (mF.z < 0.5 || mD.w < 0.5) return 1.0;
  vec4 mE = uMatE[matIdx];
  float c = cos(mE.z), s = sin(mE.z);
  vec2 tiled = mat2(c, s, -s, c) * (uv - vec2(0.5)) * mE.xy + vec2(0.5 + mE.w, 0.5 + mF.x);
  if (mD.w > 1.5) tiled = clamp(tiled, vec2(0.5 / 1024.0), vec2(1.0 - 0.5 / 1024.0));
  return texture(uCustomAlbedoArray, vec3(tiled, mD.x)).a;
}
float materialOpacity(int matIdx, vec2 uv) {
  float coverage = clamp(uMatC[matIdx].z, 0.0, 1.0) * mappedOpacity(matIdx, uv);
  float cutoff = uMatF[matIdx].z - 1.0;
  return cutoff > 0.00001 ? step(cutoff, coverage) : coverage;
}

vec3 intersectShadow(vec3 ro, vec3 rd, float maxT) {
  vec3 invRd = 1.0 / (rd + vec3(
    abs(rd.x) < 1e-7 ? 1e-7 : 0.0,
    abs(rd.y) < 1e-7 ? 1e-7 : 0.0,
    abs(rd.z) < 1e-7 ? 1e-7 : 0.0
  ));

  int stack[32];
  int stackPtr = 0;
  stack[stackPtr++] = 0;

  vec3 visibility = vec3(1.0);

  while (stackPtr > 0) {
    int nodeIdx = stack[--stackPtr];
    vec4 n0 = fetchTexel(uBvhTex, nodeIdx * 2);
    vec4 n1 = fetchTexel(uBvhTex, nodeIdx * 2 + 1);

    float boxT = intersectAABB(ro, invRd, n0.xyz, n1.xyz, maxT);
    if (boxT >= maxT) continue;

    int leftFirst = int(n0.w + 0.5);
    int triCount = int(n1.w + 0.5);

    if (triCount > 0) {
      for (int i = 0; i < triCount; i++) {
        int triIdx = leftFirst + i;
        vec4 p0 = fetchTexel(uTriPosTex, triIdx * 3);
        vec4 p1 = fetchTexel(uTriPosTex, triIdx * 3 + 1);
        vec4 p2 = fetchTexel(uTriPosTex, triIdx * 3 + 2);

        float t, u, v;
        if (intersectTriangle(ro, rd, p0.xyz, p1.xyz, p2.xyz, maxT, t, u, v)) {
          int matIdx = clamp(int(p0.w + 0.5), 0, ${ae-1});
          if (uClayMode == 1) {
            return vec3(0.0);
          }
          float trans = uMatB[matIdx].z;
          float surfaceOpacity = uMatC[matIdx].x > 0.01 ? 1.0 : clamp(uMatC[matIdx].z, 0.0, 1.0);
          if (uMatF[matIdx].z > 0.5 || uMatG[matIdx].w > 0.5) {
            vec4 uv01 = fetchTexel(uTriUvTex, triIdx * 2);
            vec2 uv2 = fetchTexel(uTriUvTex, triIdx * 2 + 1).xy;
            surfaceOpacity = materialOpacity(matIdx, uv01.xy * (1.0-u-v) + uv01.zw*u + uv2*v);
          }
          if (trans < 0.15 && surfaceOpacity >= 0.999) {
            return vec3(0.0);
          }
          // Surface alpha coverage and glass transmission both attenuate shadow visibility.
          vec3 tint = mix(vec3(0.85), uMatA[matIdx].rgb, 0.35);
          vec3 glassVisibility = trans >= 0.15 ? tint * (0.45 + 0.45 * trans) : vec3(0.0);
          visibility *= mix(vec3(1.0), glassVisibility, surfaceOpacity);
          if (max(visibility.r, max(visibility.g, visibility.b)) < 0.02) {
            return vec3(0.0);
          }
        }
      }
    } else {
      int leftChild = leftFirst;
      int rightChild = leftFirst + 1;
      if (stackPtr < 30) {
        stack[stackPtr++] = rightChild;
        stack[stackPtr++] = leftChild;
      }
    }
  }

  return visibility;
}

bool intersectStage(vec3 ro, vec3 rd, inout HitInfo hit) {
  bool anyHit = false;

  // Ground studio floor y = 0 (within 14m radius cyclorama)
  if (abs(rd.y) > 1e-5) {
    float tFloor = -ro.y / rd.y;
    if (tFloor > 0.0005 && tFloor < hit.t) {
      vec3 p = ro + rd * tFloor;
      float r2 = dot(p.xz, p.xz);
      if (r2 < 144.0) {
        hit.t = tFloor;
        hit.pos = p;
        hit.normal = vec3(0.0, 1.0, 0.0);
        hit.geomNormal = vec3(0.0, 1.0, 0.0);
        hit.matIdx = -1;
        hit.isFloor = true;

        if (uEnvMode == 3) {
          // Cornell box floor
          hit.floorAlbedo = vec3(0.55, 0.53, 0.50);
          hit.floorRoughness = 0.78;
        } else if (uEnvMode == 4) {
          // Obsidian dark floor
          hit.floorAlbedo = vec3(0.035, 0.038, 0.045);
          hit.floorRoughness = 0.28;
        } else {
          // Precision studio pedestal + subtle circular grid
          float dist = sqrt(r2);
          float ring = smoothstep(0.012, 0.0, abs(dist - 1.15)) * 0.06;
          float outerFade = smoothstep(5.5, 1.2, dist);
          vec3 centerCol = uEnvMode == 1 ? vec3(0.16, 0.14, 0.13) : vec3(0.11, 0.12, 0.14);
          vec3 edgeCol = vec3(0.05, 0.055, 0.065);
          hit.floorAlbedo = mix(edgeCol, centerCol, outerFade) + vec3(ring);
          hit.floorRoughness = mix(0.65, 0.34, outerFade);
        }
        anyHit = true;
      }
    }
  }

  // Cornell Box analytical enclosure (uEnvMode == 3)
  if (uEnvMode == 3) {
    float boxHalf = 2.6;
    float boxH = 3.2;

    // Back wall z = -boxHalf
    if (rd.z < -1e-5) {
      float t = (-boxHalf - ro.z) / rd.z;
      vec3 p = ro + rd * t;
      if (t > 0.0005 && t < hit.t && abs(p.x) < boxHalf && p.y > 0.0 && p.y < boxH) {
        hit.t = t; hit.pos = p; hit.normal = vec3(0.0, 0.0, 1.0); hit.geomNormal = hit.normal;
        hit.isFloor = true; hit.matIdx = -1;
        hit.floorAlbedo = vec3(0.58, 0.56, 0.54); hit.floorRoughness = 0.85;
        anyHit = true;
      }
    }
    // Left wall x = -boxHalf (muted terracotta red for classic GI color bleeding)
    if (rd.x < -1e-5) {
      float t = (-boxHalf - ro.x) / rd.x;
      vec3 p = ro + rd * t;
      if (t > 0.0005 && t < hit.t && abs(p.z) < boxHalf && p.y > 0.0 && p.y < boxH) {
        hit.t = t; hit.pos = p; hit.normal = vec3(1.0, 0.0, 0.0); hit.geomNormal = hit.normal;
        hit.isFloor = true; hit.matIdx = -1;
        hit.floorAlbedo = vec3(0.62, 0.22, 0.16); hit.floorRoughness = 0.85;
        anyHit = true;
      }
    }
    // Right wall x = +boxHalf (muted cobalt-teal for balanced GI color bleeding)
    if (rd.x > 1e-5) {
      float t = (boxHalf - ro.x) / rd.x;
      vec3 p = ro + rd * t;
      if (t > 0.0005 && t < hit.t && abs(p.z) < boxHalf && p.y > 0.0 && p.y < boxH) {
        hit.t = t; hit.pos = p; hit.normal = vec3(-1.0, 0.0, 0.0); hit.geomNormal = hit.normal;
        hit.isFloor = true; hit.matIdx = -1;
        hit.floorAlbedo = vec3(0.16, 0.38, 0.58); hit.floorRoughness = 0.85;
        anyHit = true;
      }
    }
    // Ceiling y = boxH
    if (rd.y > 1e-5) {
      float t = (boxH - ro.y) / rd.y;
      vec3 p = ro + rd * t;
      if (t > 0.0005 && t < hit.t && abs(p.x) < boxHalf && abs(p.z) < boxHalf) {
        hit.t = t; hit.pos = p; hit.normal = vec3(0.0, -1.0, 0.0); hit.geomNormal = hit.normal;
        hit.isFloor = true; hit.matIdx = -1;
        hit.floorAlbedo = vec3(0.62, 0.60, 0.58); hit.floorRoughness = 0.85;
        anyHit = true;
      }
    }
  }

  if (intersectBVH(ro, rd, hit)) {
    anyHit = true;
  }

  return anyHit;
}

vec3 sampleEnvironment(vec3 rd) {
  float y = clamp(rd.y, -1.0, 1.0);

  if (uEnvMode == 4) {
    // Obsidian void
    return vec3(0.012, 0.014, 0.018) * uEnvIntensity;
  }

  if (uEnvMode == 1) {
    // Golden hour sky + warm horizon sun disc
    vec3 skyTop = vec3(0.16, 0.28, 0.52);
    vec3 skyHorizon = vec3(0.95, 0.54, 0.26);
    vec3 groundCol = vec3(0.08, 0.06, 0.05);
    vec3 col = y > 0.0
      ? mix(skyHorizon, skyTop, pow(y, 0.55))
      : mix(skyHorizon * 0.35, groundCol, pow(-y, 0.5));
    vec3 sunDir = normalize(vec3(0.76, 0.24, 0.60));
    float sunAmt = max(0.0, dot(rd, sunDir));
    col += vec3(1.0, 0.72, 0.38) * (pow(sunAmt, 64.0) * 6.0 + pow(sunAmt, 8.0) * 0.45);
    return col * uEnvIntensity;
  }

  if (uEnvMode == 2) {
    // Architectural Loft (bright overhead skylight + soft side strips)
    vec3 base = mix(vec3(0.08, 0.09, 0.11), vec3(0.32, 0.36, 0.42), smoothstep(-0.2, 0.8, y));
    float skylight = smoothstep(0.55, 0.85, y) * smoothstep(0.6, 0.2, abs(rd.x));
    float stripL = smoothstep(0.7, 0.92, dot(rd, normalize(vec3(-0.8, 0.45, 0.35))));
    float stripR = smoothstep(0.75, 0.95, dot(rd, normalize(vec3(0.85, 0.35, 0.25))));
    return (base + vec3(2.8) * skylight + vec3(1.8, 1.75, 1.65) * stripL + vec3(1.5, 1.7, 2.0) * stripR) * uEnvIntensity;
  }

  if (uEnvMode == 3) {
    // Cornell ambient fallback
    return vec3(0.06, 0.06, 0.06) * uEnvIntensity;
  }

  // Default 0: Studio Cyclorama with calibrated warm/cool softbox panels
  vec3 bg = mix(vec3(0.035, 0.04, 0.048), vec3(0.11, 0.125, 0.15), smoothstep(-0.3, 0.7, y));
  float panelA = smoothstep(0.65, 0.88, dot(rd, normalize(vec3(0.55, 0.72, 0.42))));
  float panelB = smoothstep(0.65, 0.88, dot(rd, normalize(vec3(-0.72, 0.52, 0.38))));
  float topStrip = smoothstep(0.82, 0.96, y);
  bg += vec3(2.4, 2.25, 2.05) * panelA;
  bg += vec3(1.5, 1.75, 2.1) * panelB;
  bg += vec3(1.4, 1.45, 1.55) * topStrip;
  return bg * uEnvIntensity;
}

vec3 sampleCosineHemisphere(vec3 n, float r1, float r2) {
  float phi = 2.0 * PI * r1;
  float cosTheta = sqrt(1.0 - r2);
  float sinTheta = sqrt(r2);
  vec3 t, b;
  buildONB(n, t, b);
  return normalize(t * (cos(phi) * sinTheta) + b * (sin(phi) * sinTheta) + n * cosTheta);
}

vec3 sampleGGXHalf(vec3 n, float alpha, float r1, float r2) {
  float a2 = alpha * alpha;
  float phi = 2.0 * PI * r1;
  float cosTheta = sqrt((1.0 - r2) / (1.0 + (a2 - 1.0) * r2));
  float sinTheta = sqrt(max(0.0, 1.0 - cosTheta * cosTheta));
  vec3 t, b;
  buildONB(n, t, b);
  return normalize(t * (cos(phi) * sinTheta) + b * (sin(phi) * sinTheta) + n * cosTheta);
}

vec3 fresnelSchlick(float cosTheta, vec3 F0) {
  return F0 + (1.0 - F0) * pow(clamp(1.0 - cosTheta, 0.0, 1.0), 5.0);
}

float distributionGGX(float NdotH, float alpha) {
  float a2 = alpha * alpha;
  float d = (NdotH * NdotH) * (a2 - 1.0) + 1.0;
  return a2 / max(PI * d * d, 1e-6);
}

float geometrySmith(float NdotV, float NdotL, float alpha) {
  float k = (alpha + 1.0);
  k = (k * k) / 8.0;
  float gV = NdotV / (NdotV * (1.0 - k) + k);
  float gL = NdotL / (NdotL * (1.0 - k) + k);
  return gV * gL;
}

vec3 evalDirectBRDF(
  vec3 N,
  vec3 V,
  vec3 L,
  vec3 albedo,
  float roughness,
  float metalness,
  float clearcoat
) {
  float NdotL = max(dot(N, L), 0.0);
  float NdotV = max(dot(N, V), 1e-4);
  if (NdotL <= 0.0) return vec3(0.0);

  vec3 H = normalize(V + L);
  float NdotH = max(dot(N, H), 0.0);
  float HdotV = max(dot(H, V), 0.0);

  float alpha = max(0.035, roughness * roughness);
  vec3 F0 = mix(vec3(0.04), albedo, metalness);
  vec3 F = fresnelSchlick(HdotV, F0);
  float D = distributionGGX(NdotH, alpha);
  float G = geometrySmith(NdotV, NdotL, alpha);

  vec3 specular = (D * G * F) / max(4.0 * NdotV * NdotL, 1e-4);
  vec3 kD = (vec3(1.0) - F) * (1.0 - metalness);
  vec3 diffuse = kD * albedo / PI;

  vec3 result = (diffuse + specular) * NdotL;

  if (clearcoat > 0.05) {
    float ccAlpha = 0.05;
    float ccD = distributionGGX(NdotH, ccAlpha);
    float ccG = geometrySmith(NdotV, NdotL, ccAlpha);
    float ccF = fresnelSchlick(HdotV, vec3(0.04)).r;
    result += vec3((ccD * ccG * ccF) / max(4.0 * NdotV * NdotL, 1e-4)) * clearcoat * NdotL;
  }

  return result;
}

vec3 randomSpherePoint(float r1, float r2) {
  float z = 1.0 - 2.0 * r1;
  float r = sqrt(max(0.0, 1.0 - z * z));
  float phi = 2.0 * PI * r2;
  return vec3(r * cos(phi), r * sin(phi), z);
}

void main() {
  ivec2 px = ivec2(gl_FragCoord.xy);
  rngState = pcgHash(uint(px.x) * 1973u + uint(px.y) * 9277u + uint(uSampleIndex + 1) * 26699u);

  // Jittered camera ray for anti-aliasing
  vec2 jitter = vec2(rand() - 0.5, rand() - 0.5) / uResolution;
  vec2 ndc = (vUv + jitter) * 2.0 - 1.0;

  vec3 ro = uCamPos;
  vec3 rd = normalize(
    uCamForward +
    uCamRight * (ndc.x * uTanHalfFov * uAspect) +
    uCamUp * (ndc.y * uTanHalfFov)
  );

  if(uOrthoHeight > 0.0){
    ro += uCamRight * ndc.x * uOrthoHeight * uAspect * 0.5 + uCamUp * ndc.y * uOrthoHeight * 0.5;
    rd = normalize(uCamForward);
  }

  vec3 radiance = vec3(0.0);
  vec3 throughput = vec3(1.0);

  for (int bounce = 0; bounce < 8; bounce++) {
    if (bounce >= uMaxBounces) break;

    HitInfo hit;
    hit.t = INF;
    hit.uv = vec2(0.0);
    hit.tangent = vec3(1.0, 0.0, 0.0);
    hit.bitangent = vec3(0.0, 1.0, 0.0);
    if (!intersectStage(ro, rd, hit)) {
      radiance += throughput * sampleEnvironment(rd);
      break;
    }

    bool entering = dot(rd, hit.geomNormal) < 0.0;
    vec3 N = entering ? hit.normal : -hit.normal;
    vec3 Ng = entering ? hit.geomNormal : -hit.geomNormal;
    if (dot(N, rd) > 0.0) N = -N;
    vec3 V = -rd;

    vec3 albedo;
    float roughness;
    float metalness;
    float ior = 1.5;
    float transmission = 0.0;
    float clearcoat = 0.0;
    float emissiveIntensity = 0.0;
    float emitterOpacity = 1.0;
    float surfaceOpacity = 1.0;
    vec3 emission = vec3(0.0);
    bool mappedEmitter = false;

    if (hit.isFloor) {
      albedo = hit.floorAlbedo;
      roughness = hit.floorRoughness;
      metalness = 0.0;
    } else if (uClayMode == 1) {
      int safeClayIdx = clamp(hit.matIdx, 0, ${ae-1});
      albedo = vec3(0.76, 0.73, 0.69);
      roughness = 0.68;
      metalness = 0.0;
      emissiveIntensity = uMatC[safeClayIdx].x;
    } else {
      int safeMatIdx = clamp(hit.matIdx, 0, ${ae-1});
      vec4 mA = uMatA[safeMatIdx];
      vec4 mB = uMatB[safeMatIdx];
      vec4 mC = uMatC[safeMatIdx];
      vec4 mD = uMatD[safeMatIdx];
      albedo = mA.rgb;
      roughness = clamp(mA.a, 0.025, 1.0);
      metalness = clamp(mB.x, 0.0, 1.0);
      ior = clamp(mB.y, 1.05, 2.4);
      transmission = clamp(mB.z, 0.0, 1.0);
      clearcoat = clamp(mB.w, 0.0, 1.0);
      emissiveIntensity = mC.x;
      emitterOpacity = clamp(mC.y, 0.0, 1.0);
      surfaceOpacity = emissiveIntensity > 0.01 ? 1.0 : clamp(mC.z, 0.0, 1.0);

      vec4 mG = uMatG[safeMatIdx];
      mappedEmitter = mG.w > 0.5 || uMatF[safeMatIdx].w > 0.5;
      if (mappedEmitter || uMatF[safeMatIdx].z > 0.5) surfaceOpacity = materialOpacity(safeMatIdx, hit.uv);
      if (mappedEmitter) emission = mG.rgb * emissiveIntensity;

      if (mD.w > 0.5 || mD.x > 0.5) {
        vec4 mE = uMatE[safeMatIdx];
        vec4 mF = uMatF[safeMatIdx];
        vec2 centeredUv = hit.uv - vec2(0.5);
        float uvCos = cos(mE.z);
        float uvSin = sin(mE.z);
        centeredUv = mat2(uvCos, uvSin, -uvSin, uvCos) * centeredUv;
        vec2 tiledUv = centeredUv * mE.xy + vec2(0.5 + mE.w, 0.5 + mF.x);
        if (mD.w > 1.5) {
          tiledUv = clamp(tiledUv, vec2(0.5 / 1024.0), vec2(1.0 - 0.5 / 1024.0));
        }
        vec3 texCoords = vec3(tiledUv, mD.x);
        vec3 texAlbedo = mD.w > 0.5
          ? pow(texture(uCustomAlbedoArray, texCoords).rgb, vec3(2.2))
          : pow(texture(uAlbedoArray, texCoords).rgb, vec3(2.2));
        vec4 rm = mD.w > 0.5
          ? texture(uCustomRoughMetalArray, texCoords)
          : texture(uRoughMetalArray, texCoords);
        albedo *= texAlbedo;
        if (mF.w > 0.5 && mD.w > 0.5) {
          emission *= pow(texture(uCustomEmissiveArray, texCoords).rgb, vec3(2.2));
        }
        roughness = clamp(roughness * rm.g, 0.025, 1.0);
        if (mF.y > 0.5) metalness = clamp(metalness * rm.b, 0.0, 1.0);

        if (mD.z > 0.01) {
          vec3 nSample = mD.w > 0.5
            ? texture(uCustomNormalArray, texCoords).xyz
            : texture(uNormalArray, texCoords).xyz;
          vec3 nMap = nSample * 2.0 - 1.0;
          nMap.xy *= mD.z;
          vec3 T = hit.tangent - N * dot(N, hit.tangent);
          float tLen2 = dot(T, T);
          vec3 B;
          if (tLen2 > 1e-6) {
            T *= inversesqrt(tLen2);
            B = hit.bitangent - N * dot(N, hit.bitangent) - T * dot(T, hit.bitangent);
            float bLen2 = dot(B, B);
            B = bLen2 > 1e-6 ? B * inversesqrt(bLen2) : cross(N, T);
          } else {
            buildONB(N, T, B);
          }
          vec3 mapTangent = normalize(T * uvCos + B * uvSin);
          vec3 mapBitangent = normalize(B * uvCos - T * uvSin);
          vec3 perturbedN = normalize(mapTangent * nMap.x + mapBitangent * nMap.y + N * max(0.08, nMap.z));
          if (dot(perturbedN, V) < 0.02) {
            perturbedN = normalize(mix(N, perturbedN, 0.25));
          }
          if (dot(perturbedN, V) >= 0.01) {
            N = perturbedN;
          }
        }
      }
    }

    if (mappedEmitter) {
      // Imported PBR emission is additive; unlit texels still scatter light.
      if (surfaceOpacity < 0.999 && rand() >= surfaceOpacity) {
        ro = hit.pos + rd * 0.002;
        continue;
      }
      radiance += throughput * emission * emitterOpacity;
      surfaceOpacity = 1.0;
    } else if (emissiveIntensity > 0.01) {
      radiance += throughput * albedo * emissiveIntensity * emitterOpacity;
      if (emitterOpacity < 0.999) {
        throughput *= 1.0 - emitterOpacity;
        if (max(throughput.r, max(throughput.g, throughput.b)) < 0.002) break;
        ro = hit.pos + rd * 0.002;
        continue;
      }
      break;
    }

    // Stochastic alpha coverage keeps partially transparent surfaces unbiased and
    // lets the existing ray continue through without creating a second transport path.
    if (surfaceOpacity < 0.999 && rand() >= surfaceOpacity) {
      ro = hit.pos + rd * 0.002;
      continue;
    }

    // Dielectric glass / crystal refraction
    if (transmission > 0.15) {
      float eta = entering ? (1.0 / ior) : ior;
      float cosI = clamp(dot(V, N), 0.0, 1.0);
      float sinT2 = eta * eta * (1.0 - cosI * cosI);
      float F0g = pow((1.0 - ior) / (1.0 + ior), 2.0);
      float fresnel = F0g + (1.0 - F0g) * pow(1.0 - cosI, 5.0);

      // Direct specular highlight from studio lights on glass surface
      for (int li = 0; li < ${Le}; li++) {
        vec4 colEn = uLightColorEnabled[li];
        if (colEn.w < 0.5) continue;
        vec4 posRad = uLightPosRadius[li];
        vec3 lightPos = posRad.xyz + randomSpherePoint(rand(), rand()) * posRad.w;
        vec3 L = lightPos - hit.pos;
        float dist = length(L);
        L /= max(dist, 1e-4);
        float NdotL = max(dot(N, L), 0.0);
        if (NdotL > 0.0) {
          vec3 vis = intersectShadow(hit.pos + Ng * 0.001, L, dist);
          if (max(vis.r, max(vis.g, vis.b)) > 0.01) {
            vec3 H = normalize(V + L);
            float spec = pow(max(dot(N, H), 0.0), mix(180.0, 24.0, roughness));
            float atten = 1.0 / (dist * dist * 0.35 + 1.0);
            radiance += throughput * vis * colEn.rgb * spec * atten * 0.45;
          }
        }
      }

      if (sinT2 > 1.0 || rand() < fresnel) {
        vec3 reflDir = reflect(rd, N);
        if (roughness > 0.04) {
          reflDir = normalize(mix(reflDir, sampleGGXHalf(N, roughness * roughness, rand(), rand()), 0.35));
        }
        ro = hit.pos + Ng * 0.001;
        rd = reflDir;
      } else {
        vec3 refrDir = refract(rd, N, eta);
        if (roughness > 0.04) {
          refrDir = normalize(refrDir + randomSpherePoint(rand(), rand()) * (roughness * 0.25));
        }
        if (!entering) {
          vec3 absorb = exp(-(vec3(1.0) - albedo) * hit.t * 1.4);
          throughput *= absorb;
        } else {
          throughput *= mix(vec3(1.0), albedo, 0.22);
        }
        ro = hit.pos - Ng * 0.0012;
        rd = refrDir;
      }
      continue;
    }

    // Next Event Estimation (Direct Studio Lighting with Soft Area Shadows)
    for (int li = 0; li < ${Le}; li++) {
      vec4 colEn = uLightColorEnabled[li];
      if (colEn.w < 0.5) continue;

      vec4 posRad = uLightPosRadius[li];
      vec3 lightSample = posRad.xyz + randomSpherePoint(rand(), rand()) * posRad.w;
      vec3 L = lightSample - hit.pos;
      float dist = length(L);
      L /= max(dist, 1e-4);

      float NdotL = dot(N, L);
      if (NdotL > 0.0) {
        vec3 shadowVis = intersectShadow(hit.pos + Ng * 0.001, L, dist);
        if (max(shadowVis.r, max(shadowVis.g, shadowVis.b)) > 0.005) {
          vec3 brdf = evalDirectBRDF(N, V, L, albedo, roughness, metalness, clearcoat);
          float atten = 1.0 / (dist * dist * 0.32 + 1.0);
          radiance += throughput * shadowVis * colEn.rgb * brdf * atten;
        }
      }
    }

    // Indirect Bounce Selection (Specular / Clearcoat vs Diffuse)
    float specProb = mix(0.18 + 0.5 * clearcoat, 0.96, metalness);
    if (roughness < 0.2 && metalness < 0.2) {
      specProb = max(specProb, 0.35);
    }

    if (rand() < specProb) {
      float alpha = max(0.03, roughness * roughness);
      if (clearcoat > 0.4 && rand() < 0.45) {
        alpha = 0.05;
      }
      vec3 H = sampleGGXHalf(N, alpha, rand(), rand());
      vec3 L = reflect(-V, H);
      if (dot(N, L) <= 0.0) break;

      float NdotV = max(dot(N, V), 1e-4);
      float NdotL = max(dot(N, L), 1e-4);
      float NdotH = max(dot(N, H), 1e-4);
      float VdotH = max(dot(V, H), 1e-4);

      vec3 F0 = mix(vec3(0.04), albedo, metalness);
      vec3 F = fresnelSchlick(VdotH, F0);
      float G = geometrySmith(NdotV, NdotL, alpha);

      vec3 weight = (F * G * VdotH) / max(NdotH * NdotV * specProb, 1e-4);
      throughput *= min(weight, vec3(3.5)); // Clamp fireflies
      rd = L;
    } else {
      vec3 L = sampleCosineHemisphere(N, rand(), rand());
      vec3 kD = albedo * (1.0 - metalness);
      throughput *= kD / max(1.0 - specProb, 0.05);
      rd = L;
    }

    ro = hit.pos + Ng * 0.001;

    // Russian roulette termination after bounce 2
    if (bounce >= 2) {
      float p = clamp(max(throughput.r, max(throughput.g, throughput.b)), 0.05, 0.95);
      if (rand() > p) break;
      throughput /= p;
    }
  }

  // Guard against NaN/Inf and suppress extreme fireflies for 1-spp stability
  if (any(isnan(radiance)) || any(isinf(radiance))) {
    radiance = vec3(0.0);
  }
  float lum = dot(radiance, vec3(0.2126, 0.7152, 0.0722));
  if (lum > 14.0) {
    radiance *= 14.0 / lum;
  }

  vec3 accumulated = uSampleIndex == 0
    ? radiance
    : mix(texture(uPrevFrame, vUv).rgb, radiance, 1.0 / float(uSampleIndex + 1));

  fragColor = vec4(accumulated, 1.0);
}
`,$t=`precision highp float;
precision highp int;

in vec2 vUv;
out vec4 fragColor;

uniform sampler2D uAccumTex;
uniform vec2 uResolution;
uniform float uExposure;
uniform int uDenoiser;
uniform int uSampleCount;

vec3 acesFilm(vec3 x) {
  float a = 2.51;
  float b = 0.03;
  float c = 2.43;
  float d = 0.59;
  float e = 0.14;
  return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
}

void main() {
  vec2 texel = 1.0 / uResolution;
  vec3 center = texture(uAccumTex, vUv).rgb;
  vec3 col = center;

  if (uDenoiser == 1 && uSampleCount < 64) {
    // Fast joint-bilateral edge-preserving denoiser (fades out cleanly as spp grows)
    float strength = mix(1.0, 0.15, clamp(float(uSampleCount) / 48.0, 0.0, 1.0));
    float centerLum = dot(center, vec3(0.299, 0.587, 0.114));
    vec3 sum = center;
    float weightSum = 1.0;

    for (int dx = -2; dx <= 2; dx++) {
      for (int dy = -2; dy <= 2; dy++) {
        if (dx == 0 && dy == 0) continue;
        vec3 s = texture(uAccumTex, vUv + vec2(float(dx), float(dy)) * texel).rgb;
        float sLum = dot(s, vec3(0.299, 0.587, 0.114));
        float colorDist = length(s - center) / max(0.15, centerLum + 0.15);
        float spatialW = exp(-float(dx * dx + dy * dy) * 0.28);
        float rangeW = exp(-colorDist * colorDist * (3.2 / max(0.25, strength)));
        float w = spatialW * rangeW;
        sum += s * w;
        weightSum += w;
      }
    }
    col = mix(center, sum / weightSum, strength);
  }

  col *= uExposure;
  col = acesFilm(col);
  col = pow(col, vec3(1.0 / 2.2));
  fragColor = vec4(col, 1.0);
}
`,Yt={studio:0,golden:1,loft:2,cornell:3,obsidian:4},ke=class{constructor(e){N(this,"renderer");N(this,"quadScene");N(this,"quadCamera");N(this,"quadMesh");N(this,"traceMat");N(this,"displayMat");N(this,"rtA");N(this,"rtB");N(this,"pingPong",0);N(this,"sampleIndex",0);N(this,"width",640);N(this,"height",480);N(this,"targetType");N(this,"bvhData",null);N(this,"dummyTex");N(this,"dummyArrayTex");N(this,"camPos",new B.Vector3);N(this,"camRight",new B.Vector3);N(this,"camUp",new B.Vector3);N(this,"camForward",new B.Vector3);this.renderer=e;let t=e.getContext(),r=!!t.getExtension("EXT_color_buffer_float"),n=!!t.getExtension("EXT_color_buffer_half_float");this.targetType=r?B.FloatType:n?B.HalfFloatType:B.UnsignedByteType,this.rtA=this.createTarget(this.width,this.height),this.rtB=this.createTarget(this.width,this.height);let s=Array.from({length:Le},()=>new B.Vector4),a=Array.from({length:Le},()=>new B.Vector4),c=Array.from({length:ae},()=>new B.Vector4(.8,.8,.8,.4)),l=Array.from({length:ae},()=>new B.Vector4(0,1.5,0,0)),f=Array.from({length:ae},()=>new B.Vector4(0,1,1,0)),i=Array.from({length:ae},()=>new B.Vector4(0,1,1,0)),g=Array.from({length:ae},()=>new B.Vector4(1,1,0,0)),u=Array.from({length:ae},()=>new B.Vector4(0,0,0,0)),b=Array.from({length:ae},()=>new B.Vector4(0,0,0,0));this.dummyTex=new B.DataTexture(new Float32Array(4),1,1,B.RGBAFormat,B.FloatType),this.dummyTex.needsUpdate=!0,this.dummyArrayTex=new B.DataArrayTexture(new Uint8Array([255,255,255,255]),1,1,1),this.dummyArrayTex.format=B.RGBAFormat,this.dummyArrayTex.type=B.UnsignedByteType,this.dummyArrayTex.minFilter=B.LinearFilter,this.dummyArrayTex.magFilter=B.LinearFilter,this.dummyArrayTex.needsUpdate=!0,this.traceMat=new B.RawShaderMaterial({glslVersion:B.GLSL3,vertexShader:xt,fragmentShader:Xt,depthTest:!1,depthWrite:!1,uniforms:{uPrevFrame:{value:this.rtA.texture},uBvhTex:{value:this.dummyTex},uTriPosTex:{value:this.dummyTex},uTriNormTex:{value:this.dummyTex},uTriUvTex:{value:this.dummyTex},uAlbedoArray:{value:this.dummyArrayTex},uNormalArray:{value:this.dummyArrayTex},uRoughMetalArray:{value:this.dummyArrayTex},uCustomAlbedoArray:{value:this.dummyArrayTex},uCustomNormalArray:{value:this.dummyArrayTex},uCustomRoughMetalArray:{value:this.dummyArrayTex},uCustomEmissiveArray:{value:this.dummyArrayTex},uTexWidth:{value:1024},uSampleIndex:{value:0},uMaxBounces:{value:4},uClayMode:{value:0},uEnvMode:{value:0},uEnvIntensity:{value:.85},uResolution:{value:new B.Vector2(this.width,this.height)},uCamPos:{value:new B.Vector3},uCamRight:{value:new B.Vector3(1,0,0)},uCamUp:{value:new B.Vector3(0,1,0)},uCamForward:{value:new B.Vector3(0,0,-1)},uTanHalfFov:{value:.35},uAspect:{value:1.33},uOrthoHeight:{value:0},uLightPosRadius:{value:s},uLightColorEnabled:{value:a},uMatA:{value:c},uMatB:{value:l},uMatC:{value:f},uMatD:{value:i},uMatE:{value:g},uMatF:{value:u},uMatG:{value:b}}}),this.displayMat=new B.RawShaderMaterial({glslVersion:B.GLSL3,vertexShader:xt,fragmentShader:$t,depthTest:!1,depthWrite:!1,uniforms:{uAccumTex:{value:this.rtB.texture},uResolution:{value:new B.Vector2(this.width,this.height)},uExposure:{value:1.08},uDenoiser:{value:1},uSampleCount:{value:1}}});let E=new B.PlaneGeometry(2,2);this.quadMesh=new B.Mesh(E,this.traceMat),this.quadMesh.frustumCulled=!1,this.quadScene=new B.Scene,this.quadScene.add(this.quadMesh),this.quadCamera=new B.OrthographicCamera(-1,1,1,-1,0,1)}createTarget(e,t){return new B.WebGLRenderTarget(e,t,{minFilter:B.NearestFilter,magFilter:B.NearestFilter,format:B.RGBAFormat,type:this.targetType,depthBuffer:!1,stencilBuffer:!1})}setTextureArrays(e){this.traceMat.uniforms.uAlbedoArray.value=e.albedoArray,this.traceMat.uniforms.uNormalArray.value=e.normalArray,this.traceMat.uniforms.uRoughMetalArray.value=e.roughMetalArray,this.traceMat.uniforms.uCustomAlbedoArray.value=e.customAlbedoArray,this.traceMat.uniforms.uCustomNormalArray.value=e.customNormalArray,this.traceMat.uniforms.uCustomRoughMetalArray.value=e.customRoughMetalArray,this.traceMat.uniforms.uCustomEmissiveArray.value=e.customEmissiveArray,this.resetAccumulation()}setBVH(e){this.bvhData&&(this.bvhData.bvhTexture.dispose(),this.bvhData.triPosTexture.dispose(),this.bvhData.triNormTexture.dispose(),this.bvhData.triUvTexture.dispose()),this.bvhData=e,this.traceMat.uniforms.uBvhTex.value=e.bvhTexture,this.traceMat.uniforms.uTriPosTex.value=e.triPosTexture,this.traceMat.uniforms.uTriNormTex.value=e.triNormTexture,this.traceMat.uniforms.uTriUvTex.value=e.triUvTexture,this.traceMat.uniforms.uTexWidth.value=e.texWidth,this.resetAccumulation()}resize(e,t){let r=Math.max(64,Math.floor(e)),n=Math.max(64,Math.floor(t));r===this.width&&n===this.height||(this.width=r,this.height=n,this.rtA.setSize(r,n),this.rtB.setSize(r,n),this.traceMat.uniforms.uResolution.value.set(r,n),this.displayMat.uniforms.uResolution.value.set(r,n),this.resetAccumulation())}resetAccumulation(){this.sampleIndex=0}getSamples(){return this.sampleIndex}getResolution(){return[this.width,this.height]}syncLights(e){let t=this.traceMat.uniforms.uLightPosRadius.value,r=this.traceMat.uniforms.uLightColorEnabled.value;for(let n=0;n<Le;n++){let s=e[n];if(!s){r[n].set(0,0,0,0);continue}let[a,c,l]=gt(s.azimuth,s.elevation,s.distance);t[n].set(a,c,l,s.radius);let f=1,i=1,g=1;if(s.useKelvin){let[b,E,M]=vt(s.kelvin);f=Math.pow(b,2.2),i=Math.pow(E,2.2),g=Math.pow(M,2.2)}else[f,i,g]=Ve(s.color);let u=s.intensity*.48;r[n].set(f*u,i*u,g*u,s.enabled?1:0)}}syncMaterials(e,t,r){if(!this.bvhData)return;let n=this.traceMat.uniforms.uMatA.value,s=this.traceMat.uniforms.uMatB.value,a=this.traceMat.uniforms.uMatC.value,c=this.traceMat.uniforms.uMatD.value,l=this.traceMat.uniforms.uMatE.value,f=this.traceMat.uniforms.uMatF.value,i=this.traceMat.uniforms.uMatG.value;r&&(this.traceMat.uniforms.uCustomAlbedoArray.value=r.customAlbedoArray,this.traceMat.uniforms.uCustomNormalArray.value=r.customNormalArray,this.traceMat.uniforms.uCustomRoughMetalArray.value=r.customRoughMetalArray,this.traceMat.uniforms.uCustomEmissiveArray.value=r.customEmissiveArray);for(let g of e){let u=this.bvhData.materialIdToIndex.get(g.id);if(u===void 0||u>=ae)continue;let[b,E,M]=Ve(g.color),H=t?.get(g.id)??Ne[g.texturePreset]??0,{slice:T,modeFlag:S}=r?r.getLayerShaderInfo(H):{slice:H>=100?H-100:H,modeFlag:H>=100?1:0};n[u].set(b,E,M,g.roughness),s[u].set(g.metalness,g.ior,g.transmission,g.clearcoat),a[u].set(g.emissiveIntensity,g.emissiveOpacity??1,g.surfaceOpacity??1,0),c[u].set(T,g.uvScale,g.normalStrength,S),l[u].set(g.uvScaleX??g.uvScale,g.uvScaleY??g.uvScale,(g.uvRotation??0)*Math.PI/180,g.uvOffsetX??0),f[u].set(g.uvOffsetY??0,g.hasCustomMetalness?1:0,g.hasCustomOpacity?1+(g.alphaCutoff??0):0,g.hasCustomEmissive?1:0);let[A,v,p]=Ve(g.emissiveColor||"#ffffff");i[u].set(A,v,p,g.importedEmission?1:0)}}traceSample(e,t,r,n,s,a,c){this.syncLights(t),this.syncMaterials(r,a,c),e.updateMatrixWorld(),this.camPos.copy(e.position),e.matrixWorld.extractBasis(this.camRight,this.camUp,this.camForward),this.camForward.negate();let l=Math.tan(B.MathUtils.degToRad(e.fov*.5)),f=this.traceMat.uniforms;f.uCamPos.value.copy(this.camPos),f.uCamRight.value.copy(this.camRight),f.uCamUp.value.copy(this.camUp),f.uCamForward.value.copy(this.camForward),f.uTanHalfFov.value=l,f.uAspect.value=e.aspect;let i=e;f.uOrthoHeight.value=i.isOrthographicCamera?(i.top-i.bottom)/e.zoom:0,f.uSampleIndex.value=this.sampleIndex,f.uMaxBounces.value=s?Math.min(2,n.maxBounces):n.maxBounces,f.uClayMode.value=n.clayMode?1:0,f.uEnvMode.value=Yt[n.environment],f.uEnvIntensity.value=n.envIntensity;let g=this.pingPong===0?this.rtA:this.rtB,u=this.pingPong===0?this.rtB:this.rtA;f.uPrevFrame.value=g.texture,this.quadMesh.material=this.traceMat;let b=this.renderer.getRenderTarget(),E=this.renderer.autoClear;this.renderer.autoClear=!1,this.renderer.setRenderTarget(u),this.renderer.render(this.quadScene,this.quadCamera),this.renderer.setRenderTarget(b),this.renderer.autoClear=E,this.pingPong=1-this.pingPong,this.sampleIndex++}prepareDisplay(e){let t=this.pingPong===0?this.rtA:this.rtB;this.displayMat.uniforms.uAccumTex.value=t.texture,this.displayMat.uniforms.uExposure.value=e.exposure,this.displayMat.uniforms.uDenoiser.value=e.denoiser?1:0,this.displayMat.uniforms.uSampleCount.value=Math.max(1,this.sampleIndex),this.quadMesh.material=this.displayMat}capturePixels(e){let t=new B.WebGLRenderTarget(this.width,this.height,{format:B.RGBAFormat,type:B.UnsignedByteType,minFilter:B.NearestFilter,magFilter:B.NearestFilter,depthBuffer:!1,stencilBuffer:!1}),r=this.renderer.getRenderTarget(),n=this.renderer.autoClear;try{this.prepareDisplay(e),this.renderer.autoClear=!1,this.renderer.setRenderTarget(t),this.renderer.render(this.quadScene,this.quadCamera);let s=new Uint8Array(this.width*this.height*4);if(this.renderer.readRenderTargetPixels(t,0,0,this.width,this.height,s),this.renderer.getContext().isContextLost()||s[3]!==255||s[s.length-1]!==255)throw Error("GPU render output could not be read");return s}finally{this.renderer.setRenderTarget(r),this.renderer.autoClear=n,t.dispose()}}displayToScreen(e,t){this.prepareDisplay(e);let r=this.renderer.autoClear;this.renderer.autoClear=!1,this.renderer.setRenderTarget(null),t?(this.renderer.setScissorTest(!0),this.renderer.setScissor(t.x,t.y,t.w,t.h),this.renderer.render(this.quadScene,this.quadCamera),this.renderer.setScissorTest(!1)):this.renderer.render(this.quadScene,this.quadCamera),this.renderer.autoClear=r}dispose(){this.rtA.dispose(),this.rtB.dispose(),this.traceMat.dispose(),this.displayMat.dispose(),this.quadMesh.geometry.dispose(),this.dummyTex.dispose(),this.dummyArrayTex.dispose(),this.bvhData&&(this.bvhData.bvhTexture.dispose(),this.bvhData.triPosTexture.dispose(),this.bvhData.triNormTexture.dispose(),this.bvhData.triUvTexture.dispose())}};var ee=[{id:"key",name:"Key Softbox",role:"key",enabled:!0,useKelvin:!0,kelvin:5200,color:"#fff4e6",intensity:24,azimuth:42,elevation:46,distance:4.4,radius:.65},{id:"fill",name:"Cool Fill",role:"fill",enabled:!0,useKelvin:!0,kelvin:7600,color:"#d8e8ff",intensity:10,azimuth:-58,elevation:28,distance:4.8,radius:1.1},{id:"rim",name:"Edge Rim",role:"rim",enabled:!0,useKelvin:!0,kelvin:3600,color:"#ffd19c",intensity:18,azimuth:-145,elevation:36,distance:4.2,radius:.35},{id:"accent",name:"Overhead Bounce",role:"accent",enabled:!1,useKelvin:!0,kelvin:6200,color:"#eef5ff",intensity:12,azimuth:10,elevation:78,distance:4.5,radius:1.2}],bt=[{id:"three-point",name:"Three-Point Studio",environment:"studio",envIntensity:.85,lights:ee},{id:"golden-hour",name:"Golden Hour",environment:"golden",envIntensity:1.15,lights:[{...ee[0],kelvin:3100,intensity:30,azimuth:64,elevation:18,radius:.45},{...ee[1],kelvin:8200,intensity:8,azimuth:-100,elevation:42,radius:1.3},{...ee[2],kelvin:2600,intensity:22,azimuth:-135,elevation:24,radius:.3},{...ee[3],enabled:!1}]},{id:"chiaroscuro",name:"Chiaroscuro",environment:"obsidian",envIntensity:.15,lights:[{...ee[0],kelvin:4800,intensity:34,azimuth:52,elevation:38,radius:.22},{...ee[1],enabled:!1,intensity:4},{...ee[2],kelvin:5800,intensity:26,azimuth:-152,elevation:40,radius:.18},{...ee[3],enabled:!1}]},{id:"product-softbox",name:"Product Softbox",environment:"loft",envIntensity:1,lights:[{...ee[0],kelvin:5600,intensity:22,azimuth:32,elevation:58,radius:1.25},{...ee[1],kelvin:5600,intensity:14,azimuth:-42,elevation:48,radius:1.25},{...ee[2],kelvin:6500,intensity:16,azimuth:170,elevation:52,radius:.8},{...ee[3],enabled:!0,kelvin:5800,intensity:14,azimuth:0,elevation:82,radius:1.4}]},{id:"cornell-gi",name:"Cornell Bounce",environment:"cornell",envIntensity:.9,lights:[{...ee[0],kelvin:5e3,intensity:24,azimuth:15,elevation:74,distance:3.6,radius:.8},{...ee[1],kelvin:6e3,intensity:6,azimuth:-60,elevation:30,radius:1},{...ee[2],enabled:!1},{...ee[3],enabled:!1}]}],et=[{id:"brushed-titanium",name:"Brushed Titanium",color:"#b4bac2",roughness:.24,metalness:.96,ior:1.5,transmission:0,clearcoat:.15,emissiveIntensity:0,texturePreset:"brushed-metal",uvScale:2,normalStrength:1},{id:"polished-chrome",name:"Mirror Chrome",color:"#eef1f5",roughness:.04,metalness:1,ior:1.5,transmission:0,clearcoat:.2,emissiveIntensity:0,texturePreset:"none",uvScale:1.5,normalStrength:1},{id:"anodized-gold",name:"Satin Brass",color:"#d6a456",roughness:.22,metalness:.94,ior:1.5,transmission:0,clearcoat:.2,emissiveIntensity:0,texturePreset:"brushed-metal",uvScale:2,normalStrength:.8},{id:"optical-crystal",name:"Optical Glass",color:"#eef8ff",roughness:.03,metalness:0,ior:1.54,transmission:.96,clearcoat:1,emissiveIntensity:0,texturePreset:"none",uvScale:1,normalStrength:0},{id:"smoked-acrylic",name:"Smoked Quartz",color:"#6b7b8c",roughness:.12,metalness:0,ior:1.49,transmission:.82,clearcoat:.9,emissiveIntensity:0,texturePreset:"none",uvScale:1,normalStrength:0},{id:"matte-ceramic",name:"Honed Travertine",color:"#d6cfc4",roughness:.72,metalness:0,ior:1.45,transmission:0,clearcoat:0,emissiveIntensity:0,texturePreset:"travertine",uvScale:2,normalStrength:1},{id:"car-lacquer",name:"Carbon Lacquer",color:"#1b1f26",roughness:.24,metalness:.15,ior:1.5,transmission:0,clearcoat:1,emissiveIntensity:0,texturePreset:"carbon-weave",uvScale:2,normalStrength:1},{id:"warm-emissive",name:"Filament Glow",color:"#ffbe6b",roughness:.2,metalness:0,ior:1.45,transmission:0,clearcoat:0,emissiveIntensity:3.5,texturePreset:"none",uvScale:1,normalStrength:0},{id:"brushed-aluminum",name:"Brushed Aluminum",color:"#c5ccd2",roughness:.31,metalness:.94,ior:1.5,transmission:0,clearcoat:.1,emissiveIntensity:0,texturePreset:"brushed-metal",uvScale:2.2,normalStrength:.72},{id:"warm-copper",name:"Warm Copper",color:"#b66c46",roughness:.27,metalness:.97,ior:1.5,transmission:0,clearcoat:.18,emissiveIntensity:0,texturePreset:"brushed-metal",uvScale:1.8,normalStrength:.68},{id:"black-oxide-steel",name:"Black Oxide Steel",color:"#343a40",roughness:.34,metalness:.93,ior:1.5,transmission:0,clearcoat:.22,emissiveIntensity:0,texturePreset:"brushed-metal",uvScale:1.6,normalStrength:.7},{id:"pearl-enamel",name:"Pearl Enamel",color:"#e7e0d5",roughness:.16,metalness:.08,ior:1.48,transmission:0,clearcoat:.92,emissiveIntensity:0,texturePreset:"none",uvScale:1,normalStrength:0},{id:"matte-polymer",name:"Matte Polymer",color:"#59616b",roughness:.62,metalness:.03,ior:1.46,transmission:0,clearcoat:.08,emissiveIntensity:0,texturePreset:"none",uvScale:1,normalStrength:0},{id:"walnut-wood",name:"Walnut Wood",color:"#75452f",roughness:.43,metalness:0,ior:1.46,transmission:0,clearcoat:.12,emissiveIntensity:0,texturePreset:"cedar-wood",uvScale:1.7,normalStrength:.78},{id:"black-leather",name:"Black Leather",color:"#282321",roughness:.7,metalness:0,ior:1.46,transmission:0,clearcoat:.04,emissiveIntensity:0,texturePreset:"vulcanite",uvScale:1.35,normalStrength:.68},{id:"cast-concrete",name:"Cast Concrete",color:"#888780",roughness:.91,metalness:0,ior:1.45,transmission:0,clearcoat:0,emissiveIntensity:0,texturePreset:"concrete",uvScale:1.4,normalStrength:.82},{id:"polished-marble",name:"Polished Marble",color:"#d7d1c7",roughness:.19,metalness:0,ior:1.5,transmission:0,clearcoat:.38,emissiveIntensity:0,texturePreset:"travertine",uvScale:1.65,normalStrength:.55},{id:"frosted-glass",name:"Frosted Glass",color:"#c5dbe4",roughness:.28,metalness:0,ior:1.48,transmission:.78,clearcoat:.92,emissiveIntensity:0,texturePreset:"none",uvScale:1,normalStrength:0},{id:"emerald-glass",name:"Emerald Glass",color:"#287466",roughness:.07,metalness:0,ior:1.52,transmission:.94,clearcoat:1,emissiveIntensity:0,texturePreset:"none",uvScale:1,normalStrength:0},{id:"soft-rubber",name:"Soft Rubber",color:"#242629",roughness:.84,metalness:0,ior:1.46,transmission:0,clearcoat:0,emissiveIntensity:0,texturePreset:"vulcanite",uvScale:1.1,normalStrength:.7},{id:"warm-limestone",name:"Warm Limestone",color:"#c9b99b",roughness:.67,metalness:0,ior:1.48,transmission:0,clearcoat:.06,emissiveIntensity:0,texturePreset:"limestone",uvScale:1.35,normalStrength:.58},{id:"red-clay-brick",name:"Red Clay Brick",color:"#a64f39",roughness:.9,metalness:0,ior:1.46,transmission:0,clearcoat:0,emissiveIntensity:0,texturePreset:"brick",uvScale:.82,normalStrength:.86},{id:"spotted-gum",name:"Spotted Gum",color:"#a8653e",roughness:.48,metalness:0,ior:1.46,transmission:0,clearcoat:.14,emissiveIntensity:0,texturePreset:"cedar-wood",uvScale:2.1,normalStrength:.74},{id:"architectural-terrazzo",name:"Terrazzo",color:"#d8d0c2",roughness:.32,metalness:0,ior:1.5,transmission:0,clearcoat:.22,emissiveIntensity:0,texturePreset:"terrazzo",uvScale:1.25,normalStrength:.36},{id:"glazed-ceramic-tile",name:"Glazed Ceramic Tile",color:"#e6e2d8",roughness:.16,metalness:0,ior:1.49,transmission:0,clearcoat:.88,emissiveIntensity:0,texturePreset:"ceramic-tile",uvScale:1,normalStrength:.18},{id:"lime-plaster",name:"Lime Plaster",color:"#d7cfbd",roughness:.86,metalness:0,ior:1.46,transmission:0,clearcoat:.02,emissiveIntensity:0,texturePreset:"plaster",uvScale:1.5,normalStrength:.42},{id:"corten-steel",name:"Weathered Corten Steel",color:"#a75536",roughness:.71,metalness:.82,ior:1.5,transmission:0,clearcoat:.12,emissiveIntensity:0,texturePreset:"corten-steel",uvScale:1.7,normalStrength:.7},{id:"polished-concrete",name:"Polished Concrete",color:"#a3a09a",roughness:.29,metalness:0,ior:1.48,transmission:0,clearcoat:.18,emissiveIntensity:0,texturePreset:"concrete",uvScale:1.35,normalStrength:.36}],Mt={maxBounces:4,maxSamples:128,exposure:1.08,denoiser:!0,interactiveScale:.5,clayMode:!1,showLightGizmos:!0,environment:"studio",envIntensity:.85};function Et(o,e){if(!/^#[\da-f]{6}$/i.test(o))return"#808080";let t=Number.parseInt(o.slice(1),16);return`#${[16,8,0].map(r=>{let n=t>>r&255,s=e>=0?n+(255-n)*e:n*(1+e);return Math.round(Math.max(0,Math.min(255,s))).toString(16).padStart(2,"0")}).join("")}`}function Zt(o,e){let t='stroke="#ffffff" stroke-opacity=".24" fill="none"';switch(o.texturePreset){case"brushed-metal":return`<pattern id="${e}" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M0 1H8M0 5H8" ${t} stroke-width=".7"/></pattern>`;case"carbon-weave":return`<pattern id="${e}" width="9" height="9" patternUnits="userSpaceOnUse"><path d="M0 0H4V4H0ZM5 5H9V9H5Z" fill="#fff" fill-opacity=".18"/><path d="M5 0H9V4H5ZM0 5H4V9H0Z" fill="#000" fill-opacity=".2"/></pattern>`;case"vulcanite":return`<pattern id="${e}" width="8" height="8" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="#fff" fill-opacity=".22"/><circle cx="6" cy="6" r="1" fill="#000" fill-opacity=".22"/></pattern>`;case"guilloche":return`<pattern id="${e}" width="18" height="18" patternUnits="userSpaceOnUse"><circle cx="9" cy="9" r="5.5" ${t} stroke-width=".7"/><circle cx="9" cy="9" r="2.5" ${t} stroke-width=".6"/></pattern>`;case"concrete":return`<pattern id="${e}" width="13" height="13" patternUnits="userSpaceOnUse"><circle cx="3" cy="4" r=".9" fill="#000" fill-opacity=".22"/><circle cx="10" cy="9" r=".8" fill="#fff" fill-opacity=".32"/><path d="M1 11L5 10M8 2L12 1" ${t} stroke-width=".6"/></pattern>`;case"cedar-wood":return`<pattern id="${e}" width="15" height="15" patternUnits="userSpaceOnUse"><path d="M0 3C4 1 10 5 15 2M0 10C5 7 10 12 15 9" ${t} stroke-width="1"/></pattern>`;case"travertine":return`<pattern id="${e}" width="18" height="18" patternUnits="userSpaceOnUse"><path d="M-2 5C3 1 9 9 20 3M-2 13C4 9 11 17 20 11" ${t} stroke-width="1.1"/></pattern>`;case"limestone":return`<pattern id="${e}" width="16" height="14" patternUnits="userSpaceOnUse"><path d="M0 3C4 1 9 5 16 2M0 9C5 7 11 11 16 8" ${t} stroke-width="1"/><circle cx="4" cy="12" r=".7" fill="#000" fill-opacity=".2"/><circle cx="13" cy="5" r=".55" fill="#fff" fill-opacity=".32"/></pattern>`;case"brick":return`<pattern id="${e}" width="20" height="14" patternUnits="userSpaceOnUse"><path d="M0 0H20M0 7H20M0 14H20M10 0V7M0 7V14" stroke="#eee2d3" stroke-opacity=".5" stroke-width="1.2"/><path d="M1 1H9V6H1ZM11 1H19V6H11ZM1 8H9V13H1ZM11 8H19V13H11Z" fill="#000" fill-opacity=".08"/></pattern>`;case"terrazzo":return`<pattern id="${e}" width="18" height="18" patternUnits="userSpaceOnUse"><path d="M2 4L5 2 7 5 4 7ZM11 3L14 2 15 5 12 6ZM8 11L11 9 13 12 10 14ZM1 14L3 12 5 14 3 16ZM15 15L17 13 18 16Z" fill="#66584c" fill-opacity=".58"/><circle cx="7" cy="3" r="1" fill="#a47758" fill-opacity=".65"/><circle cx="14" cy="10" r=".8" fill="#737b70" fill-opacity=".58"/></pattern>`;case"ceramic-tile":return`<pattern id="${e}" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M0 0H20V20H0Z" fill="none" stroke="#fff" stroke-opacity=".62" stroke-width="1.5"/><path d="M2 2H18V18H2Z" fill="none" stroke="#000" stroke-opacity=".08" stroke-width=".7"/></pattern>`;case"plaster":return`<pattern id="${e}" width="16" height="16" patternUnits="userSpaceOnUse"><path d="M1 4C4 2 8 5 12 3M3 12C7 9 11 13 15 10M7 1L8 2M13 7L14 8" ${t} stroke-width=".75"/></pattern>`;case"corten-steel":return`<pattern id="${e}" width="16" height="16" patternUnits="userSpaceOnUse"><circle cx="3" cy="4" r="2.2" fill="#411d16" fill-opacity=".24"/><circle cx="11" cy="3" r="1.5" fill="#e09a62" fill-opacity=".38"/><circle cx="8" cy="12" r="3" fill="#59271a" fill-opacity=".2"/><path d="M0 9C4 7 10 11 16 8" stroke="#f2bd84" stroke-opacity=".28" fill="none" stroke-width="1"/></pattern>`;default:return""}}function Tt(o,e="material"){let t=o.id.replace(/[^a-z0-9-]/gi,"-"),r=`${e}-sphere-${t}`,n=`${e}-clip-${t}`,s=`${e}-pattern-${t}`,a=o.transmission>.55,c=Math.min(.8,.2+o.metalness*.28+o.clearcoat*.25),l=4+o.roughness*10,f=o.texturePreset==="none"?"":`<circle cx="40" cy="40" r="31" fill="url(#${s})" clip-path="url(#${n})" opacity=".85"/>`,i=o.texturePreset==="none"?"":Zt(o,s);return`<svg viewBox="0 0 80 80" aria-hidden="true" focusable="false"><defs><radialGradient id="${r}" cx="31%" cy="25%" r="78%"><stop offset="0%" stop-color="${Et(o.color,.72)}"/><stop offset="38%" stop-color="${o.color}"/><stop offset="100%" stop-color="${Et(o.color,-.42)}"/></radialGradient><clipPath id="${n}"><circle cx="40" cy="40" r="31"/></clipPath>${i}</defs>${o.emissiveIntensity>0?`<circle cx="40" cy="40" r="35" fill="${o.color}" opacity=".18"/>`:""}<circle cx="40" cy="40" r="31" fill="url(#${r})"/>${f}${a?'<circle cx="40" cy="40" r="29.5" fill="#d8f3ff" opacity=".1"/>':""}<ellipse cx="30" cy="25" rx="${l}" ry="${3+o.roughness*4}" transform="rotate(-28 30 25)" fill="#fff" opacity="${c}"/><ellipse cx="48" cy="52" rx="17" ry="8" transform="rotate(-34 48 52)" fill="#fff" opacity="${Math.max(.04,(1-o.roughness)*.14)}"/><circle cx="40" cy="40" r="30.5" fill="none" stroke="${a?"#dff7ff":"#fff"}" stroke-opacity="${a?.72:.24}" stroke-width="${a?1.8:1}"/></svg>`}function At(o){try{let e=o.getContext(),t=e.getExtension("WEBGL_debug_renderer_info"),r=t?t.UNMASKED_RENDERER_WEBGL:e.RENDERER;return/SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(String(e.getParameter(r)))}catch{return!0}}function wt(o){o&&o.group.traverse(e=>{e.geometry?.dispose?.();for(let t of Array.isArray(e.material)?e.material:[e.material])t?.dispose?.()})}async function Lr(o,e,t=[]){let r=new ze(o.capabilities.getMaxAnisotropy()),n=new Map,s=null,a=null;try{let M=function(){return{settings:{...f},lights:i.map(d=>({...d})),materials:u.materials.map(d=>{let y=n.get(d.id)??Ne[d.texturePreset]??0;return{...d,mapPreviews:{albedo:r.getMapPreviewDataUrl(y,"albedo"),normal:r.getMapPreviewDataUrl(y,"normal"),roughness:r.getMapPreviewDataUrl(y,"roughness"),metalness:d.hasCustomMetalness?r.getMapPreviewDataUrl(y,"metalness"):null,emissive:d.hasCustomEmissive?r.getMapPreviewDataUrl(y,"emissive"):null,opacity:d.hasCustomOpacity?r.getMapPreviewDataUrl(y,"opacity"):null,displacement:d.displacementPreview||null}}}),samples:a?.getSamples()??0,resolution:a?.getResolution()??[0,0],materialPresets:et.map(d=>({...d,previewSvg:Tt(d,"boxlab-material")}))}},H=function(d){for(let y=0;y<i.length;y++)d[y]&&Object.assign(i[y],d[y]);a?.resetAccumulation()},T=function(d,y){let w=u.materials.find(L=>L.id===d);if(!w)return;let R={};for(let L of["color","roughness","metalness","ior","transmission","clearcoat","emissiveIntensity","emissiveOpacity","surfaceOpacity","texturePreset","uvScale","uvScaleX","uvScaleY","uvOffsetX","uvOffsetY","uvRotation","normalStrength"])y[L]!==void 0&&Object.assign(R,{[L]:y[L]});let P=!!(w.hasCustomAlbedo||w.hasCustomNormal||w.hasCustomRoughness||w.hasCustomMetalness||w.hasCustomEmissive||w.hasCustomOpacity);P&&delete R.texturePreset,Object.assign(w,R),!P&&R.texturePreset&&n.set(d,Ne[R.texturePreset]),a?.resetAccumulation()},A=function(d){let y=u.materials.find(P=>P.id===d);if(!y)return;let w=n.get(d);w!==void 0&&r.releaseCustomLayer(w);let R=b.get(d);R!==void 0&&r.releaseCustomLayer(R),n.delete(d),y.hasCustomAlbedo=!1,y.hasCustomNormal=!1,y.hasCustomRoughness=!1,y.hasCustomMetalness=!1,y.hasCustomEmissive=!1,y.hasCustomOpacity=!1,y.importedEmission&&(y.emissiveIntensity=0),y.importedEmission=!1,a?.resetAccumulation()},v=function(d,y){let w=u.materials.find(P=>P.id===d),R=et.find(P=>P.id===y);!w||!R||T(d,{...R})},p=function(d){Object.assign(f,d),a?.resetAccumulation()},m=function(d){let y=bt.find(w=>w.id===d);y&&(H(y.lights.map(w=>({...w}))),p({environment:y.environment,envIntensity:y.envIntensity}))},h=function(d){p(d.settings),H(d.lights);for(let y of u.materials){let w=d.materials.find(R=>R.id===y.id);w&&T(y.id,w)}},x=function(){E=!0,a?.dispose(),a=null,r.dispose(),wt(u)},c=new File([e],"BoxLab_Current.glb",{type:"model/gltf-binary"});if(s=await yt(c,At(o),r,n),t.length){let d=await st(s.group,t);for(let y of s.materials){let w=d.get(y.id);w&&(y.displacementPreview=w.preview,y.displacementTriangles=w.triangles)}}let l=tt(s.group);a=new ke(o),a.setTextureArrays(r),a.setBVH(l);let f={...Mt},i=ee.map(d=>({...d})),g={scale:s.rayTransform.scale,offset:s.rayTransform.offset.clone()},u=s,b=new Map,E=!1;async function S(d,y,w){let R=u.materials.find(V=>V.id===d);if(!R||!w.type.startsWith("image/"))return;if(E)throw new Error("Helios scene has been disposed.");if(b.has(d))throw new Error("Wait for this material texture upload to finish.");let P=n.get(d),L=P===void 0||P<de;L&&(P=r.allocateCustomLayer(R.texturePreset,!1)),b.set(d,P);try{if(await r.writeFileToLayer(P,y,w),E)throw new Error("Texture upload cancelled: Helios scene closed.");n.set(d,P)}catch(V){throw L&&r.releaseCustomLayer(P),V}finally{b.delete(d)}y==="albedo"?R.hasCustomAlbedo=!0:y==="normal"?R.hasCustomNormal=!0:y==="roughness"?R.hasCustomRoughness=!0:y==="metalness"?R.hasCustomMetalness=!0:y==="emissive"?(R.hasCustomEmissive=!0,R.importedEmission=!0,R.emissiveColor="#ffffff",R.emissiveIntensity<=.01&&(R.emissiveIntensity=1)):y==="opacity"&&(R.hasCustomOpacity=!0,R.alphaCutoff=0),a?.resetAccumulation()}return{transform:g,getState:M,updateLights:H,updateMaterial:T,uploadMaterialMap:S,restoreMaterialPresetMaps:A,applyMaterialPreset:v,updateSettings:p,applyLightingRig:m,applyPreferences:h,render(d,y=!1){if(!a)return 0;let w=y?1:f.maxSamples;return a.getSamples()<w&&a.traceSample(d,i,u.materials,f,y,n,r),a.displayToScreen(f),a.getSamples()},resize(d,y,w=!1){let R=At(o)?1:Math.min(window.devicePixelRatio||1,1.5),P=w?f.interactiveScale:1;a?.resize(Math.floor(d*R*P),Math.floor(y*R*P))},beginOutput(d,y){if(!a)throw Error("Helios trace is not ready");let w=o.capabilities.maxTextureSize;if(!Number.isInteger(d)||!Number.isInteger(y)||d<256||y<256||d>Math.min(1920,w)||y>Math.min(1920,w)||d*y>2073600)throw Error("Render size exceeds the bounded GPU output budget");a.resize(d,y),a.resetAccumulation()},renderOutput(d){if(!a)throw Error("Helios trace is not ready");if(o.getContext().isContextLost())throw Error("Graphics context lost");return a.getSamples()<f.maxSamples&&a.traceSample(d,i,u.materials,f,!1,n,r),a.getSamples()},captureOutput(){if(!a||a.getSamples()<f.maxSamples)throw Error("Render is incomplete");let[d,y]=a.getResolution(),w=a.capturePixels(f),R=document.createElement("canvas");R.width=d,R.height=y;let P=R.getContext("2d");if(!P)throw Error("Cannot allocate PNG output");let L=P.createImageData(d,y),V=d*4;for(let D=0;D<y;D++)L.data.set(w.subarray((y-1-D)*V,(y-D)*V),D*V);P.putImageData(L,0,0);let ce=R.toDataURL("image/png");if(R.width=R.height=1,!ce.startsWith("data:image/png;base64,"))throw Error("PNG output failed");return ce},captureSnapshot(){return!a||a.getSamples()<f.maxSamples?null:(a.displayToScreen(f),o.domElement.toDataURL("image/png"))},reset(){a?.resetAccumulation()},dispose:x}}catch(c){throw a?.dispose(),r.dispose(),wt(s),c}}export{Lr as createBoxLabHeliosTrace};
