/* HeliosStudio 0.1.4 integration base 0e79c5163e5d87703d369250e1a9fff9e2b9085f; BoxLab .1190 selectively ports H1 texture safety from HeliosStudio 0.1.5 cb4e68d04f3837f12266468e3cca59450ae9081a; retains packed metalness and surface opacity. BoxLab adds bounded exact-pixel offscreen output. Rebuild with npm run build:helios-tracer. */
var bt=Object.defineProperty;var Mt=(i,e,t)=>e in i?bt(i,e,{enumerable:!0,configurable:!0,writable:!0,value:t}):i[e]=t;var L=(i,e,t)=>Mt(i,typeof e!="symbol"?e+"":e,t);import*as D from"three";var Z=1024,Tt=24;function He(i,e,t){let a=new D.DataTexture(i,e,t,D.RGBAFormat,D.FloatType);return a.minFilter=D.NearestFilter,a.magFilter=D.NearestFilter,a.generateMipmaps=!1,a.wrapS=D.ClampToEdgeWrapping,a.wrapT=D.ClampToEdgeWrapping,a.needsUpdate=!0,a}function Qe(i){i.updateMatrixWorld(!0);let e=[],t=new Map,a=new D.Vector3,n=new D.Vector3,r=new D.Vector3,l=new D.Vector3,m=new D.Vector3,c=new D.Vector3,u=new D.Vector3,o=new D.Vector3,v=new D.Vector3,p=new D.Matrix3;if(i.traverse(k=>{let C=k;if(!C.isMesh||!C.geometry||!C.visible||C.userData.excludeFromRaytracer)return;let B=C.geometry,V=B.getAttribute("position");if(!V)return;let X=B.getAttribute("normal"),Q=B.getAttribute("uv"),q=B.getIndex(),le=String(C.userData.materialId||"default"),ie=t.get(le);ie===void 0&&(ie=Math.min(t.size,Tt-1),t.set(le,ie));let de=C.matrixWorld;p.getNormalMatrix(de);let Y=Math.floor(q?q.count/3:V.count/3);for(let ce=0;ce<Y;ce++){let fe=q?q.getX(ce*3):ce*3,Ee=q?q.getX(ce*3+1):ce*3+1,Re=q?q.getX(ce*3+2):ce*3+2;if(a.fromBufferAttribute(V,fe).applyMatrix4(de),n.fromBufferAttribute(V,Ee).applyMatrix4(de),r.fromBufferAttribute(V,Re).applyMatrix4(de),u.subVectors(n,a),o.subVectors(r,a),v.crossVectors(u,o),v.lengthSq()<1e-12)continue;X?(l.fromBufferAttribute(X,fe).applyMatrix3(p).normalize(),m.fromBufferAttribute(X,Ee).applyMatrix3(p).normalize(),c.fromBufferAttribute(X,Re).applyMatrix3(p).normalize()):(v.normalize(),l.copy(v),m.copy(v),c.copy(v));let Ae=0,j=0,te=0,re=0,pe=0,ye=0;if(Q)Ae=Q.getX(fe),j=Q.getY(fe),te=Q.getX(Ee),re=Q.getY(Ee),pe=Q.getX(Re),ye=Q.getY(Re);else{let xe=Math.abs(v.x),be=Math.abs(v.y),ve=Math.abs(v.z);if(be>=xe&&be>=ve){let K=v.y>=0?-1:1;Ae=a.x,j=a.z*K,te=n.x,re=n.z*K,pe=r.x,ye=r.z*K}else if(xe>=be&&xe>=ve){let K=v.x>=0?-1:1;Ae=a.z*K,j=a.y,te=n.z*K,re=n.y,pe=r.z*K,ye=r.y}else{let K=v.z>=0?1:-1;Ae=a.x*K,j=a.y,te=n.x*K,re=n.y,pe=r.x*K,ye=r.y}}e.push({v0x:a.x,v0y:a.y,v0z:a.z,v1x:n.x,v1y:n.y,v1z:n.z,v2x:r.x,v2y:r.y,v2z:r.z,n0x:l.x,n0y:l.y,n0z:l.z,n1x:m.x,n1y:m.y,n1z:m.z,n2x:c.x,n2y:c.y,n2z:c.z,u0:Ae,v0:j,u1:te,v1:re,u2:pe,v2:ye,cx:(a.x+n.x+r.x)/3,cy:(a.y+n.y+r.y)/3,cz:(a.z+n.z+r.z)/3,minX:Math.min(a.x,n.x,r.x),minY:Math.min(a.y,n.y,r.y),minZ:Math.min(a.z,n.z,r.z),maxX:Math.max(a.x,n.x,r.x),maxY:Math.max(a.y,n.y,r.y),maxZ:Math.max(a.z,n.z,r.z),matIdx:ie})}}),e.length===0){let k=new Float32Array(Z*4),C=new Float32Array(Z*4),B=new Float32Array(Z*4),V=new Float32Array(Z*4);return{triangleCount:0,nodeCount:1,bvhTexture:He(k,Z,1),triPosTexture:He(C,Z,1),triNormTexture:He(B,Z,1),triUvTexture:He(V,Z,1),texWidth:Z,bvhTexHeight:1,triTexHeight:1,materialIdToIndex:t}}let h=new Int32Array(e.length);for(let k=0;k<e.length;k++)h[k]=k;let x=new Array(e.length*2+2),E=1;function A(k,C,B){let V=1/0,X=1/0,Q=1/0,q=-1/0,le=-1/0,ie=-1/0;for(let de=0;de<B;de++){let Y=e[h[C+de]];Y.minX<V&&(V=Y.minX),Y.minY<X&&(X=Y.minY),Y.minZ<Q&&(Q=Y.minZ),Y.maxX>q&&(q=Y.maxX),Y.maxY>le&&(le=Y.maxY),Y.maxZ>ie&&(ie=Y.maxZ)}x[k]={minX:V-1e-4,minY:X-1e-4,minZ:Q-1e-4,maxX:q+1e-4,maxY:le+1e-4,maxZ:ie+1e-4,leftFirst:C,triCount:B}}let T=8,I=new Float64Array(T),M=new Float64Array(T),f=new Float64Array(T),d=new Float64Array(T),b=new Float64Array(T),g=new Float64Array(T),s=new Int32Array(T),y=new Float64Array(T-1),R=new Int32Array(T-1);function w(k,C,B,V,X,Q){let q=V-k,le=X-C,ie=Q-B;return q<=0&&le<=0&&ie<=0?0:2*(q*le+le*ie+ie*q)}function H(k,C){let B=x[k],V=B.leftFirst,X=B.triCount;if(X<=2||C>=26)return;let Q=-1,q=0,le=1/0,ie=w(B.minX,B.minY,B.minZ,B.maxX,B.maxY,B.maxZ),de=X;for(let j=0;j<3;j++){let te=1/0,re=-1/0;for(let P=0;P<X;P++){let $=e[h[V+P]],we=j===0?$.cx:j===1?$.cy:$.cz;we<te&&(te=we),we>re&&(re=we)}if(re-te<1e-6)continue;s.fill(0);for(let P=0;P<T;P++)I[P]=1/0,M[P]=1/0,f[P]=1/0,d[P]=-1/0,b[P]=-1/0,g[P]=-1/0;let pe=T/(re-te);for(let P=0;P<X;P++){let $=e[h[V+P]],we=j===0?$.cx:j===1?$.cy:$.cz,ae=Math.min(T-1,Math.floor((we-te)*pe));s[ae]++,$.minX<I[ae]&&(I[ae]=$.minX),$.minY<M[ae]&&(M[ae]=$.minY),$.minZ<f[ae]&&(f[ae]=$.minZ),$.maxX>d[ae]&&(d[ae]=$.maxX),$.maxY>b[ae]&&(b[ae]=$.maxY),$.maxZ>g[ae]&&(g[ae]=$.maxZ)}let ye=1/0,xe=1/0,be=1/0,ve=-1/0,K=-1/0,ze=-1/0,De=0;for(let P=T-1;P>0;P--)s[P]>0&&(De+=s[P],I[P]<ye&&(ye=I[P]),M[P]<xe&&(xe=M[P]),f[P]<be&&(be=f[P]),d[P]>ve&&(ve=d[P]),b[P]>K&&(K=b[P]),g[P]>ze&&(ze=g[P])),R[P-1]=De,y[P-1]=De>0?w(ye,xe,be,ve,K,ze):0;let _e=1/0,Oe=1/0,Xe=1/0,$e=-1/0,We=-1/0,Ye=-1/0,Ze=0,xt=ie>1e-8?1/ie:1;for(let P=0;P<T-1;P++){s[P]>0&&(Ze+=s[P],I[P]<_e&&(_e=I[P]),M[P]<Oe&&(Oe=M[P]),f[P]<Xe&&(Xe=f[P]),d[P]>$e&&($e=d[P]),b[P]>We&&(We=b[P]),g[P]>Ye&&(Ye=g[P]));let $=R[P];if(Ze===0||$===0)continue;let we=w(_e,Oe,Xe,$e,We,Ye),ae=.5+(Ze*we+$*y[P])*xt;ae<le&&(le=ae,Q=j,q=te+(P+1)/T*(re-te))}}if(Q===-1||le>=de&&X<=4)return;let Y=V,ce=V+X-1;for(;Y<=ce;){let j=e[h[Y]];if((Q===0?j.cx:Q===1?j.cy:j.cz)<q)Y++;else{let re=h[Y];h[Y]=h[ce],h[ce]=re,ce--}}let fe=Y-V;if(fe===0||fe===X){let j=B.maxX-B.minX,te=B.maxY-B.minY,re=B.maxZ-B.minZ,pe=j>=te&&j>=re?0:te>=re?1:2;h.subarray(V,V+X).sort((xe,be)=>{let ve=e[xe],K=e[be];return pe===0?ve.cx-K.cx:pe===1?ve.cy-K.cy:ve.cz-K.cz})}let Ee=fe===0||fe===X?Math.floor(X/2):fe,Re=E++,Ae=E++;A(Re,V,Ee),A(Ae,V+Ee,X-Ee),B.leftFirst=Re,B.triCount=0,H(Re,C+1),H(Ae,C+1)}A(0,0,e.length),H(0,0);let F=E*2,N=Math.max(1,Math.ceil(F/Z)),O=new Float32Array(Z*N*4);for(let k=0;k<E;k++){let C=x[k],B=k*8;O[B+0]=C.minX,O[B+1]=C.minY,O[B+2]=C.minZ,O[B+3]=C.leftFirst,O[B+4]=C.maxX,O[B+5]=C.maxY,O[B+6]=C.maxZ,O[B+7]=C.triCount}let se=e.length*3,_=Math.max(1,Math.ceil(se/Z)),G=new Float32Array(Z*_*4),W=new Float32Array(Z*_*4),Fe=Math.max(1,Math.ceil(e.length*2/Z)),he=new Float32Array(Z*Fe*4);for(let k=0;k<e.length;k++){let C=e[h[k]],B=k*12;G[B+0]=C.v0x,G[B+1]=C.v0y,G[B+2]=C.v0z,G[B+3]=C.matIdx,G[B+4]=C.v1x,G[B+5]=C.v1y,G[B+6]=C.v1z,G[B+7]=0,G[B+8]=C.v2x,G[B+9]=C.v2y,G[B+10]=C.v2z,G[B+11]=0,W[B+0]=C.n0x,W[B+1]=C.n0y,W[B+2]=C.n0z,W[B+3]=0,W[B+4]=C.n1x,W[B+5]=C.n1y,W[B+6]=C.n1z,W[B+7]=0,W[B+8]=C.n2x,W[B+9]=C.n2y,W[B+10]=C.n2z,W[B+11]=0;let V=k*8;he[V+0]=C.u0,he[V+1]=C.v0,he[V+2]=C.u1,he[V+3]=C.v1,he[V+4]=C.u2,he[V+5]=C.v2,he[V+6]=0,he[V+7]=0}return{triangleCount:e.length,nodeCount:E,bvhTexture:He(O,Z,N),triPosTexture:He(G,Z,_),triNormTexture:He(W,Z,_),triUvTexture:He(he,Z,Fe),texWidth:Z,bvhTexHeight:N,triTexHeight:_,materialIdToIndex:t}}import*as z from"three";import{GLTFLoader as wt}from"three/addons/loaders/GLTFLoader.js";import{OBJLoader as Ht}from"three/addons/loaders/OBJLoader.js";import{STLLoader as St}from"three/addons/loaders/STLLoader.js";import*as U from"three";import*as Te from"three";var Me=new Te.Vector3,Se=new Te.Vector3,Be=new Te.Vector3,et=new Te.Vector3,tt=new Te.Vector3,Ce=new Te.Vector3;function Et(i){if(i.getAttribute("normal")||i.computeVertexNormals(),!i.index)return i;let e=i.toNonIndexed();return i.dispose(),e}function nt(i,e=1){let t=Et(i),a=t.getAttribute("position");if(!a)return t;let n=new Float32Array(a.count*2),r=Math.floor(a.count/3);for(let l=0;l<r;l++){let m=l*3,c=l*3+1,u=l*3+2;Me.fromBufferAttribute(a,m),Se.fromBufferAttribute(a,c),Be.fromBufferAttribute(a,u),et.subVectors(Se,Me),tt.subVectors(Be,Me),Ce.crossVectors(et,tt);let o=Math.abs(Ce.x),v=Math.abs(Ce.y),p=Math.abs(Ce.z);if(v>=o&&v>=p){let h=Ce.y>=0?1:-1;n[m*2+0]=Me.x*e,n[m*2+1]=-Me.z*h*e,n[c*2+0]=Se.x*e,n[c*2+1]=-Se.z*h*e,n[u*2+0]=Be.x*e,n[u*2+1]=-Be.z*h*e}else if(o>=v&&o>=p){let h=Ce.x>=0?-1:1;n[m*2+0]=Me.z*h*e,n[m*2+1]=Me.y*e,n[c*2+0]=Se.z*h*e,n[c*2+1]=Se.y*e,n[u*2+0]=Be.z*h*e,n[u*2+1]=Be.y*e}else{let h=Ce.z>=0?1:-1;n[m*2+0]=Me.x*h*e,n[m*2+1]=Me.y*e,n[c*2+0]=Se.x*h*e,n[c*2+1]=Se.y*e,n[u*2+0]=Be.x*h*e,n[u*2+1]=Be.y*e}}return t.setAttribute("uv",new Te.BufferAttribute(n,2)),t}function je(i,e,t){return`${Math.round(i*1e4)},${Math.round(e*1e4)},${Math.round(t*1e4)}`}function ot(i){let e=[],t=1/0,a=-1/0,n=1/0,r=-1/0,l=new Map,m=[];for(let u of i){let o=u.getAttribute("position"),v=u.getAttribute("uv");if(!o||!v)continue;let p=u.getIndex(),h=Math.floor(p?p.count/3:o.count/3);for(let x=0;x<h;x++){let E=p?p.getX(x*3):x*3,A=p?p.getX(x*3+1):x*3+1,T=p?p.getX(x*3+2):x*3+2,I=v.getX(E),M=v.getY(E),f=v.getX(A),d=v.getY(A),b=v.getX(T),g=v.getY(T);e.push(I,M,f,d,b,g),I<t&&(t=I),f<t&&(t=f),b<t&&(t=b),I>a&&(a=I),f>a&&(a=f),b>a&&(a=b),M<n&&(n=M),d<n&&(n=d),g<n&&(n=g),M>r&&(r=M),d>r&&(r=d),g>r&&(r=g);let s=[je(o.getX(E),o.getY(E),o.getZ(E)),je(o.getX(A),o.getY(A),o.getZ(A)),je(o.getX(T),o.getY(T),o.getZ(T))],y=[[I,M],[f,d],[b,g]];for(let R=0;R<3;R++){let w=R,H=(R+1)%3,F=s[w],N=s[H];if(F===N)continue;let O=F<N,se=O?`${F}|${N}`:`${N}|${F}`,_=O?{kA:F,kB:N,uA:y[w][0],vA:y[w][1],uB:y[H][0],vB:y[H][1]}:{kA:N,kB:F,uA:y[H][0],vA:y[H][1],uB:y[w][0],vB:y[w][1]},G=l.get(se);if(!G)l.set(se,_);else{let W=Math.hypot(G.uA-_.uA,G.vA-_.vA),Fe=Math.hypot(G.uB-_.uB,G.vB-_.vB);(W>.0015||Fe>.0015)&&m.push({uA1:G.uA,vA1:G.vA,uB1:G.uB,vB1:G.vB,uA2:_.uA,vA2:_.vA,uB2:_.uB,vB2:_.vB})}}}}let c=e.length>0&&t>=-.05&&a<=1.05&&n>=-.05&&r<=1.05;return{triangles:new Float32Array(e),isAtlas:c,seamPairs:m}}function Ve(i,e,t){let a=t?Math.max(0,Math.min(.999999,i)):i-Math.floor(i);return Math.max(0,Math.min(e-1,Math.floor(a*e)))}function Rt(i,e){let t=new Uint8Array(e*e),a=i.length/6;for(let n=0;n<a;n++){let r=n*6,l=i[r+0]*e,m=i[r+1]*e,c=i[r+2]*e,u=i[r+3]*e,o=i[r+4]*e,v=i[r+5]*e,p=Math.max(0,Math.floor(Math.min(l,c,o))-1),h=Math.min(e-1,Math.ceil(Math.max(l,c,o))+1),x=Math.max(0,Math.floor(Math.min(m,u,v))-1),E=Math.min(e-1,Math.ceil(Math.max(m,u,v))+1),A=(c-l)*(v-m)-(o-l)*(u-m);if(Math.abs(A)<1e-4){let M=Math.max(0,Math.min(e-1,Math.round(l))),f=Math.max(0,Math.min(e-1,Math.round(m))),d=Math.max(0,Math.min(e-1,Math.round(c))),b=Math.max(0,Math.min(e-1,Math.round(u))),g=Math.max(0,Math.min(e-1,Math.round(o))),s=Math.max(0,Math.min(e-1,Math.round(v)));t[f*e+M]=1,t[b*e+d]=1,t[s*e+g]=1;continue}let T=1/A,I=.5/Math.max(1,Math.sqrt(Math.abs(A)));for(let M=x;M<=E;M++){let f=M+.5;for(let d=p;d<=h;d++){let b=d+.5,g=((c-b)*(v-f)-(o-b)*(u-f))*T,s=((o-b)*(m-f)-(l-b)*(v-f))*T,y=1-g-s;g>=-I&&s>=-I&&y>=-I&&(t[M*e+d]=1)}}}return t}function rt(i,e,t,a,n){let r=t*t,l=new Int16Array(r);l.fill(-1);let m=new Int32Array(r),c=0,u=0;for(let p=0;p<r;p++)e[p]===1&&(l[p]=0,m[u++]=p);if(u===0||u===r)return;let o=[-1,0,1,-1,1,-1,0,1],v=[-1,-1,-1,0,0,1,1,1];for(;c<u;){let p=m[c++],h=l[p];if(h>=a)continue;let x=p%t,E=(p-x)/t;for(let A=0;A<8;A++){let T=x+o[A],I=E+v[A];if(T<0||T>=t||I<0||I>=t)continue;let M=I*t+T;if(l[M]!==-1)continue;let f=0,d=0,b=0,g=0;for(let s=0;s<8;s++){let y=T+o[s],R=I+v[s];if(y<0||y>=t||R<0||R>=t)continue;let w=R*t+y;if(l[w]!==-1&&l[w]<=h){let H=w*4;n?(f+=i[H+0]-128,d+=i[H+1]-128,b+=i[H+2]-128):(f+=i[H+0],d+=i[H+1],b+=i[H+2]),g++}}if(g>0){let s=M*4;if(n){let y=f/g,R=d/g,w=b/g,H=Math.hypot(y,R,w)||1;i[s+0]=Math.max(0,Math.min(255,Math.round(y/H*127+128))),i[s+1]=Math.max(0,Math.min(255,Math.round(R/H*127+128))),i[s+2]=Math.max(0,Math.min(255,Math.round(w/H*127+128)))}else i[s+0]=Math.round(f/g),i[s+1]=Math.round(d/g),i[s+2]=Math.round(b/g);i[s+3]=255,l[M]=h+1,m[u++]=M}}}}function at(i,e,t,a,n,r){let l=0,m=0,c=0,u=0;for(let o=-3;o<=3;o++){let v=a+o;if(!(v<0||v>=n))for(let p=-3;p<=3;p++){let h=t+p;if(h<0||h>=n)continue;let x=v*n+h;if(e[x]===0)continue;let E=1/(1+p*p+o*o),A=x*4;r?(l+=(i[A+0]-128)*E,m+=(i[A+1]-128)*E,c+=(i[A+2]-128)*E):(l+=i[A+0]*E,m+=i[A+1]*E,c+=i[A+2]*E),u+=E}}if(u<=0){let o=(a*n+t)*4;return[i[o+0],i[o+1],i[o+2]]}if(r){let o=Math.hypot(l,m,c)||1;return[Math.max(0,Math.min(255,Math.round(l/o*127+128))),Math.max(0,Math.min(255,Math.round(m/o*127+128))),Math.max(0,Math.min(255,Math.round(c/o*127+128)))]}return[l/u,m/u,c/u]}function st(i,e,t,a,n){let r=t*t,l=new Uint8Array(r);if(n&&n.triangles.length>0&&n.isAtlas){let m=Rt(n.triangles,t),c=!1;for(let o=0;o<r;o++)m[o]===1&&e[o]>=230&&(l[o]=1,c=!0);c||l.fill(1);let u=new Uint8Array(r);for(let o=1;o<t-1;o++)for(let v=1;v<t-1;v++){let p=o*t+v;l[p]===1&&l[p-1]===1&&l[p+1]===1&&l[p-t]===1&&l[p+t]===1&&(u[p]=1)}if(!a){let o=new Uint8Array(i);for(let v=1;v<t-1;v++)for(let p=1;p<t-1;p++){let h=v*t+p;if(l[h]===1&&u[h]===0){let x=h*4,E=o[x]*.299+o[x+1]*.587+o[x+2]*.114,A=0,T=0,I=0,M=0,f=0;for(let d=-1;d<=1;d++)for(let b=-1;b<=1;b++){let g=(v+d)*t+(p+b);if(u[g]===1){let s=g*4,y=o[s]*.299+o[s+1]*.587+o[s+2]*.114;y>f&&(f=y),A+=o[s],T+=o[s+1],I+=o[s+2],M++}}M>0&&E<f*.78&&(i[x+0]=Math.round(A/M),i[x+1]=Math.round(T/M),i[x+2]=Math.round(I/M))}}}if(n.seamPairs.length>0){let o=new Uint8Array(i),v=[.92,.62,.3,.12],p=(h,x,E,A,T,I)=>{if(h<0||h>=t||x<0||x>=t)return;let M=x*t+h;if(l[M]===0)return;let f=M*4,d=1-I;if(a){let b=(o[f+0]-128)*d+(E-128)*I,g=(o[f+1]-128)*d+(A-128)*I,s=(o[f+2]-128)*d+(T-128)*I,y=Math.hypot(b,g,s)||1;i[f+0]=Math.max(0,Math.min(255,Math.round(b/y*127+128))),i[f+1]=Math.max(0,Math.min(255,Math.round(g/y*127+128))),i[f+2]=Math.max(0,Math.min(255,Math.round(s/y*127+128)))}else i[f+0]=Math.round(o[f+0]*d+E*I),i[f+1]=Math.round(o[f+1]*d+A*I),i[f+2]=Math.round(o[f+2]*d+T*I)};for(let h of n.seamPairs){let x=Math.hypot(h.uB1-h.uA1,h.vB1-h.vA1)*t,E=Math.hypot(h.uB2-h.uA2,h.vB2-h.vA2)*t,A=Math.max(2,Math.min(1024,Math.ceil(Math.max(x,E))));for(let T=0;T<=A;T++){let I=T/A,M=Ve(h.uA1+(h.uB1-h.uA1)*I,t,!0),f=Ve(h.vA1+(h.vB1-h.vA1)*I,t,!0),d=Ve(h.uA2+(h.uB2-h.uA2)*I,t,!0),b=Ve(h.vA2+(h.vB2-h.vA2)*I,t,!0),g=at(o,u,M,f,t,a),s=at(o,u,d,b,t,a),y=a?g:[(g[0]+s[0])*.5,(g[1]+s[1])*.5,(g[2]+s[2])*.5],R=a?s:y;for(let w=-3;w<=3;w++)for(let H=-3;H<=3;H++){let F=Math.round(Math.hypot(H,w));if(F>=v.length)continue;let N=a?v[F]*.88:v[F];p(M+H,f+w,y[0],y[1],y[2],N),p(d+H,b+w,R[0],R[1],R[2],N)}}}}rt(i,l,t,14,a)}else{let m=!1;for(let c=0;c<r;c++)e[c]>=230?l[c]=1:m=!0;m&&rt(i,l,t,14,a)}}function it(i,e,t,a,n,r){if(r!==1&&r!==2)throw new RangeError("Packed PBR scalar channel must be G or B.");if(e<0||a<0||n<0||e+n*4>i.length||a+n*4>t.length)throw new RangeError("Packed PBR scalar data is outside the texture buffer.");for(let l=0;l<n;l++)i[e+l*4+r]=t[a+l*4+r]}var ee=256,Ue=14,ne=1024,ge=8,me=100;var Pe={none:0,"brushed-metal":1,"carbon-weave":2,vulcanite:3,guilloche:4,concrete:5,"cedar-wood":6,travertine:7,limestone:8,brick:9,terrazzo:10,"ceramic-tile":11,plaster:12,"corten-steel":13};function Ie(i,e,t,a){let n=(i%t+t)%t,r=(e%a+a)%a,l=n*374761393+r*668265263;return l=(l^l>>13)*1274126177,((l^l>>16)>>>0)/4294967295}function qe(i,e,t,a){let n=i*t,r=e*a,l=Math.floor(n),m=Math.floor(r),c=n-l,u=r-m,o=c*c*(3-2*c),v=u*u*(3-2*u),p=Ie(l,m,t,a),h=Ie(l+1,m,t,a),x=Ie(l,m+1,t,a),E=Ie(l+1,m+1,t,a);return p+(h-p)*o+(x-p)*v+(p-h-x+E)*o*v}function lt(i,e,t){return qe(i,e,t,t)}function Ne(i,e,t,a,n=4){let r=0,l=.5,m=0,c=t,u=a;for(let o=0;o<n;o++)r+=qe(i,e,c,u)*l,m+=l,l*=.5,c*=2,u*=2;return r/m}function ue(i,e,t,a=4){return Ne(i,e,t,t,a)}function At(i,e,t,a,n){for(let r=0;r<e;r++){let l=(r-1+e)%e,m=(r+1)%e;for(let c=0;c<e;c++){let u=(c-1+e)%e,o=(c+1)%e,v=i[r*e+u],p=i[r*e+o],h=i[l*e+c],x=i[m*e+c],E=(v-p)*t,A=(h-x)*t,T=1,I=Math.sqrt(E*E+A*A+T*T),M=n+(r*e+c)*4;a[M+0]=Math.round((E/I*.5+.5)*255),a[M+1]=Math.round((A/I*.5+.5)*255),a[M+2]=Math.round((T/I*.5+.5)*255),a[M+3]=255}}}var Ge=class{constructor(e){L(this,"albedoArray");L(this,"normalArray");L(this,"roughMetalArray");L(this,"customAlbedoArray");L(this,"customNormalArray");L(this,"customRoughMetalArray");L(this,"albedoBytes");L(this,"normalBytes");L(this,"roughMetalBytes");L(this,"customAllocated",!1);L(this,"customAlbedoBytes",null);L(this,"customNormalBytes",null);L(this,"customRoughMetalBytes",null);L(this,"customIsAtlas",new Array(ge).fill(!1));L(this,"threeMapsCache",new Map);L(this,"previewCache",new Map);L(this,"customLeases",new Map);L(this,"disposed",!1);L(this,"maxAnisotropy");this.maxAnisotropy=Math.min(8,Math.max(1,e));let a=ee*ee*4*Ue;this.albedoBytes=new Uint8Array(a),this.normalBytes=new Uint8Array(a),this.roughMetalBytes=new Uint8Array(a);for(let n=0;n<Ue;n++)this.fillNeutralPresetLayer(n);this.generatePresetLayer("brushed-metal",1),this.generatePresetLayer("carbon-weave",2),this.generatePresetLayer("vulcanite",3),this.generatePresetLayer("guilloche",4),this.generatePresetLayer("concrete",5),this.generatePresetLayer("cedar-wood",6),this.generatePresetLayer("travertine",7),this.generatePresetLayer("limestone",8),this.generatePresetLayer("brick",9),this.generatePresetLayer("terrazzo",10),this.generatePresetLayer("ceramic-tile",11),this.generatePresetLayer("plaster",12),this.generatePresetLayer("corten-steel",13),this.albedoArray=this.createArrayTexture(this.albedoBytes,ee,Ue),this.normalArray=this.createArrayTexture(this.normalBytes,ee,Ue),this.roughMetalArray=this.createArrayTexture(this.roughMetalBytes,ee,Ue),this.customAlbedoArray=this.createDummyArrayTex([255,255,255,255]),this.customNormalArray=this.createDummyArrayTex([128,128,255,255]),this.customRoughMetalArray=this.createDummyArrayTex([255,255,255,255])}createDummyArrayTex(e){let t=new U.DataArrayTexture(new Uint8Array(e),1,1,1);return t.format=U.RGBAFormat,t.type=U.UnsignedByteType,t.minFilter=U.LinearFilter,t.magFilter=U.LinearFilter,t.wrapS=U.RepeatWrapping,t.wrapT=U.RepeatWrapping,t.generateMipmaps=!1,t.needsUpdate=!0,t}createArrayTexture(e,t,a){let n=new U.DataArrayTexture(e,t,t,a);return n.format=U.RGBAFormat,n.type=U.UnsignedByteType,n.minFilter=U.LinearFilter,n.magFilter=U.LinearFilter,n.wrapS=U.RepeatWrapping,n.wrapT=U.RepeatWrapping,n.generateMipmaps=!1,n.needsUpdate=!0,n}ensureCustomAllocated(){if(this.customAllocated)return;let t=ne*ne*4*ge;this.customAlbedoBytes=new Uint8Array(t),this.customNormalBytes=new Uint8Array(t),this.customRoughMetalBytes=new Uint8Array(t);for(let a=0;a<ge;a++)this.fillNeutralCustomSlice(a);this.customAlbedoArray.dispose(),this.customNormalArray.dispose(),this.customRoughMetalArray.dispose(),this.customAlbedoArray=this.createArrayTexture(this.customAlbedoBytes,ne,ge),this.customNormalArray=this.createArrayTexture(this.customNormalBytes,ne,ge),this.customRoughMetalArray=this.createArrayTexture(this.customRoughMetalBytes,ne,ge),this.customAllocated=!0}fillNeutralPresetLayer(e){let t=ee*ee*4,a=e*t;for(let n=0;n<ee*ee;n++){let r=a+n*4;this.albedoBytes[r+0]=255,this.albedoBytes[r+1]=255,this.albedoBytes[r+2]=255,this.albedoBytes[r+3]=255,this.normalBytes[r+0]=128,this.normalBytes[r+1]=128,this.normalBytes[r+2]=255,this.normalBytes[r+3]=255,this.roughMetalBytes[r+0]=255,this.roughMetalBytes[r+1]=255,this.roughMetalBytes[r+2]=255,this.roughMetalBytes[r+3]=255}}fillNeutralCustomSlice(e){if(!this.customAlbedoBytes||!this.customNormalBytes||!this.customRoughMetalBytes)return;let t=ne*ne,a=e*t*4;for(let n=0;n<t;n++){let r=a+n*4;this.customAlbedoBytes[r+0]=255,this.customAlbedoBytes[r+1]=255,this.customAlbedoBytes[r+2]=255,this.customAlbedoBytes[r+3]=255,this.customNormalBytes[r+0]=128,this.customNormalBytes[r+1]=128,this.customNormalBytes[r+2]=255,this.customNormalBytes[r+3]=255,this.customRoughMetalBytes[r+0]=255,this.customRoughMetalBytes[r+1]=255,this.customRoughMetalBytes[r+2]=255,this.customRoughMetalBytes[r+3]=255}}upscalePresetToCustomSlice(e,t){if(!this.customAlbedoBytes||!this.customNormalBytes||!this.customRoughMetalBytes)return;let a=ne/ee,n=e*ee*ee*4,r=t*ne*ne*4,l=(m,c,u)=>{for(let o=0;o<ne;o++){let v=Math.min(ee-1,Math.floor(o/a));for(let p=0;p<ne;p++){let h=Math.min(ee-1,Math.floor(p/a)),x=n+(v*ee+h)*4,E=r+(o*ne+p)*4;c[E+0]=m[x+0],c[E+1]=m[x+1],c[E+2]=m[x+2],c[E+3]=u?255:m[x+3]}}};l(this.albedoBytes,this.customAlbedoBytes,!1),l(this.normalBytes,this.customNormalBytes,!0),l(this.roughMetalBytes,this.customRoughMetalBytes,!1)}generatePresetLayer(e,t){let a=ee,n=new Float32Array(a*a),r=t*a*a*4,l=2;for(let m=0;m<a;m++){let c=m/a;for(let u=0;u<a;u++){let o=u/a,v=m*a+u,p=r+v*4,h=255,x=255,E=255,A=1,T=.5;if(e==="brushed-metal"){let M=Ne(o,c,2,32,3),f=qe(o,c,8,96),d=.85+M*.11+f*.04;h=x=E=Math.round(d*255),T=M*.72+f*.28,A=.78+M*.42,l=1.4}else if(e==="carbon-weave"){let f=o*12,d=c*12,b=Math.floor(f),g=Math.floor(d),s=f-b,y=d-g,w=(b+g)%4<2,H=w?Math.sin(s*Math.PI)*(.85+.15*Math.sin(y*Math.PI*6)):Math.sin(y*Math.PI)*(.85+.15*Math.sin(s*Math.PI*6)),F=w?.52+H*.42:.38+H*.36;h=x=E=Math.round(F*255),T=H,A=w?.55+(1-H)*.45:.82+(1-H)*.35,l=3.2}else if(e==="vulcanite"){let M=ue(o,c,24,3),f=lt(o,c,48),d=Math.pow(M*.72+f*.28,1.35),b=.7+d*.3;h=x=E=Math.round(b*255),T=d,A=.85+(1-d)*.35,l=4}else if(e==="guilloche"){let M=o-.5,f=c-.5,d=Math.sqrt(M*M+f*f),b=Math.atan2(f,M),g=Math.cos(b*48)*.5+.5,s=Math.cos(d*Math.PI*44)*.5+.5,y=Math.max(Math.abs(M),Math.abs(f)),R=y<.44?1:Math.max(0,(.5-y)/.06),w=.5+(g*.55+s*.45-.5)*R,H=.65+w*.35;h=x=E=Math.round(H*255),T=w,A=.6+(1-w)*.5,l=2.4}else if(e==="concrete"){let M=ue(o,c,6,4),f=ue(o,c,24,3),d=f<.32?(.32-f)*1.8:0,b=Math.abs((c*4+.5)%1-.5)>.486?.12:0,g=Math.max(.45,Math.min(1,.78+(M-.5)*.28-d*.4-b));h=Math.round(g*255),x=Math.round(g*.99*255),E=Math.round(g*.96*255),T=M*.65+f*.35-d*.5-b,A=.85+d*.3+(1-M)*.2,l=3}else if(e==="cedar-wood"){let M=ue(o,c,4,3)*.35,f=Math.sin((o*10+M*8)*Math.PI*2)*.5+.5,d=Ne(o,c,24,3,3),b=f*.65+d*.35;h=Math.round((.68+b*.32)*255),x=Math.round((.54+b*.3)*255),E=Math.round((.42+b*.26)*255),T=b*.7+d*.3,A=.78+(1-b)*.38,l=2.2}else if(e==="travertine"){let M=ue(o,c,4,4),f=Math.pow(Math.abs(Math.sin((c*3+M*2.2)*Math.PI)),.35),d=ue(o*2,c*4,16,3),b=d<.28?(.28-d)*1.4:0,g=Math.max(.55,Math.min(1,.72+f*.26-b*.35));h=Math.round(g*255),x=Math.round(g*.96*255),E=Math.round(g*.9*255),T=f*.6+d*.4-b*.7,A=.72+b*.6+(1-f)*.25,l=2.6}else if(e==="limestone"){let M=Ne(o,c,4,9,3),f=ue(o,c,30,24),d=Math.pow(Math.max(0,Math.cos((c*5+M*.7)*Math.PI*2)),16),b=f<.29?(.29-f)*1.4:0,g=Math.max(.56,Math.min(1,.83+(M-.5)*.18+d*.08-b*.22));h=Math.round(g*255),x=Math.round(g*.99*255),E=Math.round(g*.95*255),T=M*.62+f*.38-b*.5,A=.82+b*.45+(1-d)*.12,l=2}else if(e==="brick"){let f=Math.floor(c*6),d=c*6%1,b=4,g=f%2?.5:0,y=(o*b+g)%1,R=d<.045||d>.955||y<.035||y>.965,w=ue(o,c,28,22),H=R?.67+w*.08:.88+w*.12;h=x=E=Math.round(H*255),T=R?.12+w*.12:.62+w*.2,A=R?1.14:.92+(1-w)*.18,l=3.4}else if(e==="terrazzo"){let f=o*18,d=c*18,b=Math.floor(f),g=Math.floor(d),s=f-b,y=d-g,R=Ie(b,g,18,18),w=.22+Ie(b+17,g,18,18)*.56,H=.22+Ie(b,g+31,18,18)*.56,F=.11+R*.12,N=.09+Ie(b+7,g+13,18,18)*.15,O=(s-w)/F,se=(y-H)/N,_=O*O+se*se<1,G=ue(o,c,35,35),W=_?.62+R*.32:.93+G*.07;h=Math.round(W*255),x=Math.round(W*(_?.96:.99)*255),E=Math.round(W*(_?.91:.97)*255),T=_?.35+R*.42:.52+G*.08,A=_?.9+R*.35:.94+G*.12,l=1.8}else if(e==="ceramic-tile"){let f=o*4%1,d=c*4%1,g=Math.min(f,1-f,d,1-d)<.025,s=ue(o,c,16,16),y=g?.62:.96+s*.04;h=x=E=Math.round(y*255),T=g?.25:.48+s*.04,A=g?1.14:.88+s*.12,l=1.35}else if(e==="plaster"){let M=ue(o,c,14,13),f=lt(o,c,62),d=Math.pow(Math.max(0,Math.sin((o*8+M*1.4)*Math.PI)),5),b=.82+(M-.5)*.16+(f-.5)*.11+d*.025;h=x=E=Math.round(Math.max(.62,Math.min(1,b))*255),T=M*.56+f*.34+d*.1,A=.91+(1-f)*.2,l=1.5}else if(e==="corten-steel"){let M=ue(o,c,7,7),f=ue(o,c,27,24),d=Ne(o,c,5,28,3),b=Math.max(0,M*.72+f*.28-.56),g=Math.max(.58,Math.min(1,.91-b*.36+(d-.5)*.08));h=Math.round(g*255),x=Math.round(g*(.97-b*.04)*255),E=Math.round(g*(.91-b*.1)*255),T=M*.5+f*.35+d*.15,A=.88+b*.38,l=2.3}n[v]=T,this.albedoBytes[p+0]=h,this.albedoBytes[p+1]=x,this.albedoBytes[p+2]=E,this.albedoBytes[p+3]=255;let I=Math.max(12,Math.min(255,Math.round(A*255)));this.roughMetalBytes[p+0]=I,this.roughMetalBytes[p+1]=I,this.roughMetalBytes[p+2]=255,this.roughMetalBytes[p+3]=255}}At(n,a,l,this.normalBytes,r)}allocateCustomLayer(e="none",t=!1){if(this.disposed)throw new Error("Texture manager has been disposed.");let a=0;for(;a<ge&&this.customLeases.has(me+a);)a++;if(a===ge)throw new Error("All eight custom texture layers are in use; restore preset maps before adding another textured material.");this.ensureCustomAllocated();let n=Pe[e];n===0?this.fillNeutralCustomSlice(a):this.upscalePresetToCustomSlice(n,a),this.customIsAtlas[a]=t;let r=me+a;return this.customAlbedoArray.addLayerUpdate(a),this.customNormalArray.addLayerUpdate(a),this.customRoughMetalArray.addLayerUpdate(a),this.invalidateLayer(r),this.customLeases.set(r,Symbol("texture layer")),r}releaseCustomLayer(e){this.customLeases.delete(e)&&(this.customIsAtlas[e-me]=!1,this.invalidateLayer(e))}writeImageToLayer(e,t,a,n=!1,r){if(this.disposed||!this.customLeases.has(e))throw new Error("Texture layer is no longer reserved.");if(this.ensureCustomAllocated(),!this.customAlbedoBytes||!this.customNormalBytes||!this.customRoughMetalBytes)return;let l=e-me;if(l<0||l>=ge)return;let m=ne,c=document.createElement("canvas");c.width=m,c.height=m;let u=c.getContext("2d");if(!u)throw new Error("Unable to prepare texture image.");u.imageSmoothingEnabled=!0,u.imageSmoothingQuality="high",n?(u.save(),u.translate(0,m),u.scale(1,-1),u.drawImage(a,0,0,m,m),u.restore()):u.drawImage(a,0,0,m,m);let o=u.getImageData(0,0,m,m).data,v=m*m,p=v*4,h=l*p,x=new Uint8Array(p),E=new Uint8Array(v);for(let A=0;A<v;A++){let T=A*4;E[A]=o[T+3],x[T+0]=o[T+0],x[T+1]=o[T+1],x[T+2]=o[T+2],x[T+3]=255}if(st(x,E,m,t==="normal",r),r&&(this.customIsAtlas[l]=r.isAtlas),t==="albedo")this.customAlbedoBytes.set(x,h),this.customAlbedoArray.addLayerUpdate(l),this.customAlbedoArray.needsUpdate=!0;else if(t==="normal")this.customNormalBytes.set(x,h),this.customNormalArray.addLayerUpdate(l),this.customNormalArray.needsUpdate=!0;else{let A=t==="roughness"?1:2;it(this.customRoughMetalBytes,h,x,0,v,A),this.customRoughMetalArray.addLayerUpdate(l),this.customRoughMetalArray.needsUpdate=!0}this.invalidateLayer(e)}async writeFileToLayer(e,t,a,n){let r=this.customLeases.get(e);if(this.disposed||!r)throw new Error("Texture layer is no longer reserved.");let l=URL.createObjectURL(a);try{let m=await new Promise((c,u)=>{let o=new Image;o.onload=()=>c(o),o.onerror=()=>u(new Error(`Unable to decode image ${a.name}`)),o.src=l});if(this.disposed||this.customLeases.get(e)!==r)throw new Error("Texture upload was cancelled; its layer has been released.");this.writeImageToLayer(e,t,m,!1,n)}finally{URL.revokeObjectURL(l)}}getLayerShaderInfo(e){if(e>=me){let t=Math.max(0,Math.min(ge-1,e-me));return{slice:t,modeFlag:this.customIsAtlas[t]?2:1}}return{slice:e,modeFlag:0}}disposeMapSet(e){new Set([e.map,e.normalMap,e.roughnessMap,e.metalnessMap]).forEach(t=>t?.dispose())}clearThreeMapsCache(){for(let e of this.threeMapsCache.values())this.disposeMapSet(e);this.threeMapsCache.clear()}invalidateLayer(e){let t=String(e)+":";for(let[a,n]of this.threeMapsCache)a.startsWith(t)&&(this.disposeMapSet(n),this.threeMapsCache.delete(a));for(let a of this.previewCache.keys())a.startsWith(t)&&this.previewCache.delete(a);this.albedoArray.needsUpdate=!0,this.normalArray.needsUpdate=!0,this.roughMetalArray.needsUpdate=!0,this.customAlbedoArray.needsUpdate=!0,this.customNormalArray.needsUpdate=!0,this.customRoughMetalArray.needsUpdate=!0}getMapPreviewDataUrl(e,t){let a=String(e)+":"+t,n=this.previewCache.get(a);if(n)return n;let r=e>=me,l=r?e-me:e,m=r?ne:ee,c=t==="albedo"?r?this.customAlbedoBytes:this.albedoBytes:t==="normal"?r?this.customNormalBytes:this.normalBytes:r?this.customRoughMetalBytes:this.roughMetalBytes;if(!c)return null;let u=72,o=document.createElement("canvas");o.width=u,o.height=u;let v=o.getContext("2d");if(!v)return null;let p=v.createImageData(u,u),h=l*m*m*4;for(let E=0;E<u;E++){let A=Math.min(m-1,Math.floor(E/u*m));for(let T=0;T<u;T++){let I=Math.min(m-1,Math.floor(T/u*m)),M=h+(A*m+I)*4,f=(E*u+T)*4;if(t==="roughness"||t==="metalness"){let d=c[M+(t==="roughness"?1:2)];p.data[f]=d,p.data[f+1]=d,p.data[f+2]=d}else p.data[f]=c[M],p.data[f+1]=c[M+1],p.data[f+2]=c[M+2];p.data[f+3]=255}}v.putImageData(p,0,0);let x=o.toDataURL("image/png");return this.previewCache.set(a,x),x}getThreeMapsForLayer(e,t,a=t,n=0,r=0,l=0){if(e===0)return{map:null,normalMap:null,roughnessMap:null,metalnessMap:null};let m=e>=me,c=m?e-me:e,u=m?ne:ee,o=m&&!!this.customIsAtlas[c],v=[e,t,a,n,r,l].join(":"),p=this.threeMapsCache.get(v);if(!p){let x=m?this.customAlbedoBytes:this.albedoBytes,E=m?this.customNormalBytes:this.normalBytes,A=m?this.customRoughMetalBytes:this.roughMetalBytes;if(!x||!E||!A)return{map:null,normalMap:null,roughnessMap:null,metalnessMap:null};let T=u*u*4,I=c*T,M=(d,b)=>{let g=new Uint8Array(T);g.set(d.subarray(I,I+T));let s=new U.DataTexture(g,u,u,U.RGBAFormat);s.colorSpace=b?U.SRGBColorSpace:U.NoColorSpace;let y=o&&t<=1.02&&a<=1.02?U.ClampToEdgeWrapping:U.RepeatWrapping;return s.wrapS=y,s.wrapT=y,s.minFilter=U.LinearMipmapLinearFilter,s.magFilter=U.LinearFilter,s.generateMipmaps=!0,s.anisotropy=this.maxAnisotropy,s.needsUpdate=!0,s},f=M(A,!1);p={map:M(x,!0),normalMap:M(E,!1),roughnessMap:f,metalnessMap:f},this.threeMapsCache.set(v,p)}let h=o&&t<=1.02&&a<=1.02?U.ClampToEdgeWrapping:U.RepeatWrapping;return new Set([p.map,p.normalMap,p.roughnessMap,p.metalnessMap]).forEach(x=>{x&&(x.repeat.set(t,a),x.offset.set(n,r),x.center.set(.5,.5),x.rotation=l*Math.PI/180,x.updateMatrix(),(x.wrapS!==h||x.wrapT!==h)&&(x.wrapS=h,x.wrapT=h,x.needsUpdate=!0))}),p}resetCustomCounter(){this.customLeases.clear(),this.customIsAtlas.fill(!1);for(let[e,t]of this.threeMapsCache)Number(e.split(":")[0])>=me&&(this.disposeMapSet(t),this.threeMapsCache.delete(e))}dispose(){this.disposed=!0,this.customLeases.clear(),this.albedoArray.dispose(),this.normalArray.dispose(),this.roughMetalArray.dispose(),this.customAlbedoArray.dispose(),this.customNormalArray.dispose(),this.customRoughMetalArray.dispose(),this.clearThreeMapsCache()}};function Bt(i,e){let t=i.emissiveIntensity>.01,a=t?i.emissiveOpacity??1:1,n=t?1:i.surfaceOpacity??1,r=a*n,l=new z.MeshPhysicalMaterial({color:new z.Color(i.color),opacity:r,transparent:r<.999,depthWrite:r>=.999,roughness:i.roughness,metalness:i.metalness,ior:i.ior,clearcoat:i.clearcoat,clearcoatRoughness:Math.max(.04,i.roughness*.4),envMapIntensity:1.05});return i.transmission>.05&&(e?(l.transparent=!0,l.opacity=Math.max(.28,1-i.transmission*.65)*r,l.depthWrite=!1):(l.transmission=i.transmission,l.opacity=r,l.transparent=r<.999,l.depthWrite=r>=.999,l.thickness=.65,l.attenuationColor=new z.Color(i.color),l.attenuationDistance=1.6)),i.emissiveIntensity>.01&&(l.emissive=new z.Color(i.color),l.emissiveIntensity=i.emissiveIntensity),l}async function ct(i,e,t,a){let n=i.name.split(".").pop()?.toLowerCase()??"",r=await i.arrayBuffer(),l;if(n==="glb"||n==="gltf"){let f=new wt;l=(await new Promise((b,g)=>{f.parse(r,"",s=>b(s),g)})).scene}else if(n==="obj"){let f=new TextDecoder().decode(r);l=new Ht().parse(f)}else if(n==="stl"){let d=new St().parse(r);d.computeVertexNormals();let b=new z.Mesh(d);l=new z.Group,l.add(b)}else throw new Error(`Unsupported format ".${n}". Please import GLB, GLTF, OBJ, or STL.`);l.updateMatrixWorld(!0);let m=new z.Box3().setFromObject(l);if(m.isEmpty())throw new Error("The imported file contains no renderable 3D geometry.");let c=new z.Vector3,u=new z.Vector3;m.getSize(c),m.getCenter(u);let v=1.45/Math.max(c.x,c.y,c.z,1e-4),p=new z.Vector3(-u.x*v,-m.min.y*v,-u.z*v),h=new z.Group;l.position.copy(p),l.scale.setScalar(v),h.add(l),h.updateMatrixWorld(!0);let x=[],E=new Map,A=new Map,T=new Map,I=new Map,M=1;if(h.traverse(f=>{let d=f;if(!d.isMesh||!d.geometry)return;let b=d.geometry;b.getAttribute("normal")||b.computeVertexNormals(),b.getAttribute("uv")||(d.geometry=nt(b,1));let g=Array.isArray(d.material)?d.material[0]:d.material,s=g,y=g?g.uuid:"imported_default",R=E.get(y);if(!R)if(x.length>=20)R=x[0].id;else{R=`imported_mat_${x.length+1}`,E.set(y,R),T.set(R,s);let O=s&&s.color?`#${s.color.getHexString()}`:x.length===0?"#cfd3d9":"#9ca3af",se=s&&typeof s.roughness=="number"?s.roughness:.45,_=s&&typeof s.metalness=="number"?s.metalness:.15,G=s&&s.name||d.name||`Surface ${x.length+1}`,W=!!s?.map?.image,Fe=!!s?.normalMap?.image,he=!!s?.roughnessMap?.image,k=!!s?.metalnessMap?.image,C=s?.normalScale&&typeof s.normalScale.x=="number"?Math.max(0,Math.min(2,s.normalScale.x)):1;x.push({id:R,name:G.slice(0,24),color:O,roughness:Math.max(.03,Math.min(1,se)),metalness:Math.max(0,Math.min(1,_)),surfaceOpacity:Math.max(0,Math.min(1,s&&typeof s.opacity=="number"?s.opacity:1)),ior:1.5,transmission:0,clearcoat:.1,emissiveIntensity:0,texturePreset:"none",uvScale:1,normalStrength:C,hasCustomAlbedo:W,hasCustomNormal:Fe,hasCustomRoughness:he,hasCustomMetalness:k})}let w=x.find(O=>O.id===R),H=Bt(w,e);d.material=H,d.castShadow=!0,d.receiveShadow=!0,d.userData.materialId=R,d.userData.partName=d.name||`Mesh Part ${M++}`;let F=A.get(R)??[];F.push(d),A.set(R,F);let N=I.get(R)??[];N.push(d.geometry),I.set(R,N)}),x.length===0)throw new Error("No mesh triangles found in the imported file.");if(t&&a){let f=[],d=new Map;try{for(let b of x){let g=T.get(b.id),s=!!g?.map?.image,y=!!g?.normalMap?.image,R=!!g?.roughnessMap?.image,w=!!g?.metalnessMap?.image;if(s||y||R||w){let H=I.get(b.id)??[],F=ot(H),N=t.allocateCustomLayer("none",F.isAtlas);f.push(N),g?.map?.image&&t.writeImageToLayer(N,"albedo",g.map.image,!!g.map.flipY,F),g?.normalMap?.image&&t.writeImageToLayer(N,"normal",g.normalMap.image,!!g.normalMap.flipY,F),g?.roughnessMap?.image&&t.writeImageToLayer(N,"roughness",g.roughnessMap.image,!!g.roughnessMap.flipY,F),g?.metalnessMap?.image&&t.writeImageToLayer(N,"metalness",g.metalnessMap.image,!!g.metalnessMap.flipY,F),d.set(b.id,N)}else d.set(b.id,0)}for(let[b,g]of d)a.set(b,g)}catch(b){for(let g of f)t.releaseCustomLayer(g);throw h.traverse(g=>{let s=g;if(s.isMesh){s.geometry?.dispose();for(let y of Array.isArray(s.material)?s.material:[s.material])y?.dispose()}}),b}}return{group:h,materials:x,meshMap:A,rayTransform:{scale:v,offset:p}}}import*as S from"three";function ut(i){let e=Math.max(1e3,Math.min(4e4,i))/100,t,a,n;return e<=66?(t=255,a=99.4708025861*Math.log(e)-161.1195681661,n=e<=19?0:138.5177312231*Math.log(e-10)-305.0447927307):(t=329.698727446*Math.pow(e-60,-.1332047592),a=288.1221695283*Math.pow(e-60,-.0755148492),n=255),[Math.max(0,Math.min(255,t))/255,Math.max(0,Math.min(255,a))/255,Math.max(0,Math.min(255,n))/255]}function Ke(i){let e=i.replace("#",""),t=parseInt(e.length===3?e.split("").map(m=>m+m).join(""):e,16),a=m=>m<=.04045?m/12.92:Math.pow((m+.055)/1.055,2.4),n=(t>>16&255)/255,r=(t>>8&255)/255,l=(t&255)/255;return[a(n),a(r),a(l)]}function mt(i,e,t){let a=i*Math.PI/180,n=e*Math.PI/180,r=Math.cos(n),l=t*r*Math.sin(a),m=t*Math.sin(n),c=t*r*Math.cos(a);return[l,m,c]}var Le=4,oe=24,ht=`precision highp float;
in vec3 position;
in vec2 uv;
out vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`,It=`precision highp float;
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

// Material uniforms: 6 vec4s per material
// matA = (albedo.r, albedo.g, albedo.b, roughness)
// matB = (metalness, ior, transmission, clearcoat)
// matC = (emissiveIntensity, emitterOpacity, surfaceOpacity, 0)
// matD = (texSlice, legacyScale, normalStrength, modeFlag: 0=preset, 1=custom tile, 2=custom atlas)
// matE = (scaleU, scaleV, rotationRadians, offsetU)
// matF = (offsetV, customMetalnessFlag, 0, 0)
uniform vec4 uMatA[${oe}];
uniform vec4 uMatB[${oe}];
uniform vec4 uMatC[${oe}];
uniform vec4 uMatD[${oe}];
uniform vec4 uMatE[${oe}];
uniform vec4 uMatF[${oe}];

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
          int matIdx = clamp(int(p0.w + 0.5), 0, ${oe-1});
          if (uClayMode == 1) {
            return vec3(0.0);
          }
          float trans = uMatB[matIdx].z;
          float surfaceOpacity = uMatC[matIdx].x > 0.01 ? 1.0 : clamp(uMatC[matIdx].z, 0.0, 1.0);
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

    if (hit.isFloor) {
      albedo = hit.floorAlbedo;
      roughness = hit.floorRoughness;
      metalness = 0.0;
    } else if (uClayMode == 1) {
      int safeClayIdx = clamp(hit.matIdx, 0, ${oe-1});
      albedo = vec3(0.76, 0.73, 0.69);
      roughness = 0.68;
      metalness = 0.0;
      emissiveIntensity = uMatC[safeClayIdx].x;
    } else {
      int safeMatIdx = clamp(hit.matIdx, 0, ${oe-1});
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

    if (emissiveIntensity > 0.01) {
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
`,Ct=`precision highp float;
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
`,Pt={studio:0,golden:1,loft:2,cornell:3,obsidian:4},ke=class{constructor(e){L(this,"renderer");L(this,"quadScene");L(this,"quadCamera");L(this,"quadMesh");L(this,"traceMat");L(this,"displayMat");L(this,"rtA");L(this,"rtB");L(this,"pingPong",0);L(this,"sampleIndex",0);L(this,"width",640);L(this,"height",480);L(this,"targetType");L(this,"bvhData",null);L(this,"dummyTex");L(this,"dummyArrayTex");L(this,"camPos",new S.Vector3);L(this,"camRight",new S.Vector3);L(this,"camUp",new S.Vector3);L(this,"camForward",new S.Vector3);this.renderer=e;let t=e.getContext(),a=!!t.getExtension("EXT_color_buffer_float"),n=!!t.getExtension("EXT_color_buffer_half_float");this.targetType=a?S.FloatType:n?S.HalfFloatType:S.UnsignedByteType,this.rtA=this.createTarget(this.width,this.height),this.rtB=this.createTarget(this.width,this.height);let r=Array.from({length:Le},()=>new S.Vector4),l=Array.from({length:Le},()=>new S.Vector4),m=Array.from({length:oe},()=>new S.Vector4(.8,.8,.8,.4)),c=Array.from({length:oe},()=>new S.Vector4(0,1.5,0,0)),u=Array.from({length:oe},()=>new S.Vector4(0,1,1,0)),o=Array.from({length:oe},()=>new S.Vector4(0,1,1,0)),v=Array.from({length:oe},()=>new S.Vector4(1,1,0,0)),p=Array.from({length:oe},()=>new S.Vector4(0,0,0,0));this.dummyTex=new S.DataTexture(new Float32Array(4),1,1,S.RGBAFormat,S.FloatType),this.dummyTex.needsUpdate=!0,this.dummyArrayTex=new S.DataArrayTexture(new Uint8Array([255,255,255,255]),1,1,1),this.dummyArrayTex.format=S.RGBAFormat,this.dummyArrayTex.type=S.UnsignedByteType,this.dummyArrayTex.minFilter=S.LinearFilter,this.dummyArrayTex.magFilter=S.LinearFilter,this.dummyArrayTex.needsUpdate=!0,this.traceMat=new S.RawShaderMaterial({glslVersion:S.GLSL3,vertexShader:ht,fragmentShader:It,depthTest:!1,depthWrite:!1,uniforms:{uPrevFrame:{value:this.rtA.texture},uBvhTex:{value:this.dummyTex},uTriPosTex:{value:this.dummyTex},uTriNormTex:{value:this.dummyTex},uTriUvTex:{value:this.dummyTex},uAlbedoArray:{value:this.dummyArrayTex},uNormalArray:{value:this.dummyArrayTex},uRoughMetalArray:{value:this.dummyArrayTex},uCustomAlbedoArray:{value:this.dummyArrayTex},uCustomNormalArray:{value:this.dummyArrayTex},uCustomRoughMetalArray:{value:this.dummyArrayTex},uTexWidth:{value:1024},uSampleIndex:{value:0},uMaxBounces:{value:4},uClayMode:{value:0},uEnvMode:{value:0},uEnvIntensity:{value:.85},uResolution:{value:new S.Vector2(this.width,this.height)},uCamPos:{value:new S.Vector3},uCamRight:{value:new S.Vector3(1,0,0)},uCamUp:{value:new S.Vector3(0,1,0)},uCamForward:{value:new S.Vector3(0,0,-1)},uTanHalfFov:{value:.35},uAspect:{value:1.33},uOrthoHeight:{value:0},uLightPosRadius:{value:r},uLightColorEnabled:{value:l},uMatA:{value:m},uMatB:{value:c},uMatC:{value:u},uMatD:{value:o},uMatE:{value:v},uMatF:{value:p}}}),this.displayMat=new S.RawShaderMaterial({glslVersion:S.GLSL3,vertexShader:ht,fragmentShader:Ct,depthTest:!1,depthWrite:!1,uniforms:{uAccumTex:{value:this.rtB.texture},uResolution:{value:new S.Vector2(this.width,this.height)},uExposure:{value:1.08},uDenoiser:{value:1},uSampleCount:{value:1}}});let h=new S.PlaneGeometry(2,2);this.quadMesh=new S.Mesh(h,this.traceMat),this.quadMesh.frustumCulled=!1,this.quadScene=new S.Scene,this.quadScene.add(this.quadMesh),this.quadCamera=new S.OrthographicCamera(-1,1,1,-1,0,1)}createTarget(e,t){return new S.WebGLRenderTarget(e,t,{minFilter:S.NearestFilter,magFilter:S.NearestFilter,format:S.RGBAFormat,type:this.targetType,depthBuffer:!1,stencilBuffer:!1})}setTextureArrays(e){this.traceMat.uniforms.uAlbedoArray.value=e.albedoArray,this.traceMat.uniforms.uNormalArray.value=e.normalArray,this.traceMat.uniforms.uRoughMetalArray.value=e.roughMetalArray,this.traceMat.uniforms.uCustomAlbedoArray.value=e.customAlbedoArray,this.traceMat.uniforms.uCustomNormalArray.value=e.customNormalArray,this.traceMat.uniforms.uCustomRoughMetalArray.value=e.customRoughMetalArray,this.resetAccumulation()}setBVH(e){this.bvhData&&(this.bvhData.bvhTexture.dispose(),this.bvhData.triPosTexture.dispose(),this.bvhData.triNormTexture.dispose(),this.bvhData.triUvTexture.dispose()),this.bvhData=e,this.traceMat.uniforms.uBvhTex.value=e.bvhTexture,this.traceMat.uniforms.uTriPosTex.value=e.triPosTexture,this.traceMat.uniforms.uTriNormTex.value=e.triNormTexture,this.traceMat.uniforms.uTriUvTex.value=e.triUvTexture,this.traceMat.uniforms.uTexWidth.value=e.texWidth,this.resetAccumulation()}resize(e,t){let a=Math.max(64,Math.floor(e)),n=Math.max(64,Math.floor(t));a===this.width&&n===this.height||(this.width=a,this.height=n,this.rtA.setSize(a,n),this.rtB.setSize(a,n),this.traceMat.uniforms.uResolution.value.set(a,n),this.displayMat.uniforms.uResolution.value.set(a,n),this.resetAccumulation())}resetAccumulation(){this.sampleIndex=0}getSamples(){return this.sampleIndex}getResolution(){return[this.width,this.height]}syncLights(e){let t=this.traceMat.uniforms.uLightPosRadius.value,a=this.traceMat.uniforms.uLightColorEnabled.value;for(let n=0;n<Le;n++){let r=e[n];if(!r){a[n].set(0,0,0,0);continue}let[l,m,c]=mt(r.azimuth,r.elevation,r.distance);t[n].set(l,m,c,r.radius);let u=1,o=1,v=1;if(r.useKelvin){let[h,x,E]=ut(r.kelvin);u=Math.pow(h,2.2),o=Math.pow(x,2.2),v=Math.pow(E,2.2)}else[u,o,v]=Ke(r.color);let p=r.intensity*.48;a[n].set(u*p,o*p,v*p,r.enabled?1:0)}}syncMaterials(e,t,a){if(!this.bvhData)return;let n=this.traceMat.uniforms.uMatA.value,r=this.traceMat.uniforms.uMatB.value,l=this.traceMat.uniforms.uMatC.value,m=this.traceMat.uniforms.uMatD.value,c=this.traceMat.uniforms.uMatE.value,u=this.traceMat.uniforms.uMatF.value;for(let o of e){let v=this.bvhData.materialIdToIndex.get(o.id);if(v===void 0||v>=oe)continue;let[p,h,x]=Ke(o.color),E=t?.get(o.id)??Pe[o.texturePreset]??0,{slice:A,modeFlag:T}=a?a.getLayerShaderInfo(E):{slice:E>=100?E-100:E,modeFlag:E>=100?1:0};n[v].set(p,h,x,o.roughness),r[v].set(o.metalness,o.ior,o.transmission,o.clearcoat),l[v].set(o.emissiveIntensity,o.emissiveOpacity??1,o.surfaceOpacity??1,0),m[v].set(A,o.uvScale,o.normalStrength,T),c[v].set(o.uvScaleX??o.uvScale,o.uvScaleY??o.uvScale,(o.uvRotation??0)*Math.PI/180,o.uvOffsetX??0),u[v].set(o.uvOffsetY??0,o.hasCustomMetalness?1:0,0,0)}}traceSample(e,t,a,n,r,l,m){this.syncLights(t),this.syncMaterials(a,l,m),e.updateMatrixWorld(),this.camPos.copy(e.position),e.matrixWorld.extractBasis(this.camRight,this.camUp,this.camForward),this.camForward.negate();let c=Math.tan(S.MathUtils.degToRad(e.fov*.5)),u=this.traceMat.uniforms;u.uCamPos.value.copy(this.camPos),u.uCamRight.value.copy(this.camRight),u.uCamUp.value.copy(this.camUp),u.uCamForward.value.copy(this.camForward),u.uTanHalfFov.value=c,u.uAspect.value=e.aspect;let o=e;u.uOrthoHeight.value=o.isOrthographicCamera?(o.top-o.bottom)/e.zoom:0,u.uSampleIndex.value=this.sampleIndex,u.uMaxBounces.value=r?Math.min(2,n.maxBounces):n.maxBounces,u.uClayMode.value=n.clayMode?1:0,u.uEnvMode.value=Pt[n.environment],u.uEnvIntensity.value=n.envIntensity;let v=this.pingPong===0?this.rtA:this.rtB,p=this.pingPong===0?this.rtB:this.rtA;u.uPrevFrame.value=v.texture,this.quadMesh.material=this.traceMat;let h=this.renderer.getRenderTarget(),x=this.renderer.autoClear;this.renderer.autoClear=!1,this.renderer.setRenderTarget(p),this.renderer.render(this.quadScene,this.quadCamera),this.renderer.setRenderTarget(h),this.renderer.autoClear=x,this.pingPong=1-this.pingPong,this.sampleIndex++}prepareDisplay(e){let t=this.pingPong===0?this.rtA:this.rtB;this.displayMat.uniforms.uAccumTex.value=t.texture,this.displayMat.uniforms.uExposure.value=e.exposure,this.displayMat.uniforms.uDenoiser.value=e.denoiser?1:0,this.displayMat.uniforms.uSampleCount.value=Math.max(1,this.sampleIndex),this.quadMesh.material=this.displayMat}capturePixels(e){let t=new S.WebGLRenderTarget(this.width,this.height,{format:S.RGBAFormat,type:S.UnsignedByteType,minFilter:S.NearestFilter,magFilter:S.NearestFilter,depthBuffer:!1,stencilBuffer:!1}),a=this.renderer.getRenderTarget(),n=this.renderer.autoClear;try{this.prepareDisplay(e),this.renderer.autoClear=!1,this.renderer.setRenderTarget(t),this.renderer.render(this.quadScene,this.quadCamera);let r=new Uint8Array(this.width*this.height*4);if(this.renderer.readRenderTargetPixels(t,0,0,this.width,this.height,r),this.renderer.getContext().isContextLost()||r[3]!==255||r[r.length-1]!==255)throw Error("GPU render output could not be read");return r}finally{this.renderer.setRenderTarget(a),this.renderer.autoClear=n,t.dispose()}}displayToScreen(e,t){this.prepareDisplay(e);let a=this.renderer.autoClear;this.renderer.autoClear=!1,this.renderer.setRenderTarget(null),t?(this.renderer.setScissorTest(!0),this.renderer.setScissor(t.x,t.y,t.w,t.h),this.renderer.render(this.quadScene,this.quadCamera),this.renderer.setScissorTest(!1)):this.renderer.render(this.quadScene,this.quadCamera),this.renderer.autoClear=a}dispose(){this.rtA.dispose(),this.rtB.dispose(),this.traceMat.dispose(),this.displayMat.dispose(),this.quadMesh.geometry.dispose(),this.dummyTex.dispose(),this.dummyArrayTex.dispose(),this.bvhData&&(this.bvhData.bvhTexture.dispose(),this.bvhData.triPosTexture.dispose(),this.bvhData.triNormTexture.dispose(),this.bvhData.triUvTexture.dispose())}};var J=[{id:"key",name:"Key Softbox",role:"key",enabled:!0,useKelvin:!0,kelvin:5200,color:"#fff4e6",intensity:24,azimuth:42,elevation:46,distance:4.4,radius:.65},{id:"fill",name:"Cool Fill",role:"fill",enabled:!0,useKelvin:!0,kelvin:7600,color:"#d8e8ff",intensity:10,azimuth:-58,elevation:28,distance:4.8,radius:1.1},{id:"rim",name:"Edge Rim",role:"rim",enabled:!0,useKelvin:!0,kelvin:3600,color:"#ffd19c",intensity:18,azimuth:-145,elevation:36,distance:4.2,radius:.35},{id:"accent",name:"Overhead Bounce",role:"accent",enabled:!1,useKelvin:!0,kelvin:6200,color:"#eef5ff",intensity:12,azimuth:10,elevation:78,distance:4.5,radius:1.2}],dt=[{id:"three-point",name:"Three-Point Studio",environment:"studio",envIntensity:.85,lights:J},{id:"golden-hour",name:"Golden Hour",environment:"golden",envIntensity:1.15,lights:[{...J[0],kelvin:3100,intensity:30,azimuth:64,elevation:18,radius:.45},{...J[1],kelvin:8200,intensity:8,azimuth:-100,elevation:42,radius:1.3},{...J[2],kelvin:2600,intensity:22,azimuth:-135,elevation:24,radius:.3},{...J[3],enabled:!1}]},{id:"chiaroscuro",name:"Chiaroscuro",environment:"obsidian",envIntensity:.15,lights:[{...J[0],kelvin:4800,intensity:34,azimuth:52,elevation:38,radius:.22},{...J[1],enabled:!1,intensity:4},{...J[2],kelvin:5800,intensity:26,azimuth:-152,elevation:40,radius:.18},{...J[3],enabled:!1}]},{id:"product-softbox",name:"Product Softbox",environment:"loft",envIntensity:1,lights:[{...J[0],kelvin:5600,intensity:22,azimuth:32,elevation:58,radius:1.25},{...J[1],kelvin:5600,intensity:14,azimuth:-42,elevation:48,radius:1.25},{...J[2],kelvin:6500,intensity:16,azimuth:170,elevation:52,radius:.8},{...J[3],enabled:!0,kelvin:5800,intensity:14,azimuth:0,elevation:82,radius:1.4}]},{id:"cornell-gi",name:"Cornell Bounce",environment:"cornell",envIntensity:.9,lights:[{...J[0],kelvin:5e3,intensity:24,azimuth:15,elevation:74,distance:3.6,radius:.8},{...J[1],kelvin:6e3,intensity:6,azimuth:-60,elevation:30,radius:1},{...J[2],enabled:!1},{...J[3],enabled:!1}]}],Je=[{id:"brushed-titanium",name:"Brushed Titanium",color:"#b4bac2",roughness:.24,metalness:.96,ior:1.5,transmission:0,clearcoat:.15,emissiveIntensity:0,texturePreset:"brushed-metal",uvScale:2,normalStrength:1},{id:"polished-chrome",name:"Mirror Chrome",color:"#eef1f5",roughness:.04,metalness:1,ior:1.5,transmission:0,clearcoat:.2,emissiveIntensity:0,texturePreset:"none",uvScale:1.5,normalStrength:1},{id:"anodized-gold",name:"Satin Brass",color:"#d6a456",roughness:.22,metalness:.94,ior:1.5,transmission:0,clearcoat:.2,emissiveIntensity:0,texturePreset:"brushed-metal",uvScale:2,normalStrength:.8},{id:"optical-crystal",name:"Optical Glass",color:"#eef8ff",roughness:.03,metalness:0,ior:1.54,transmission:.96,clearcoat:1,emissiveIntensity:0,texturePreset:"none",uvScale:1,normalStrength:0},{id:"smoked-acrylic",name:"Smoked Quartz",color:"#6b7b8c",roughness:.12,metalness:0,ior:1.49,transmission:.82,clearcoat:.9,emissiveIntensity:0,texturePreset:"none",uvScale:1,normalStrength:0},{id:"matte-ceramic",name:"Honed Travertine",color:"#d6cfc4",roughness:.72,metalness:0,ior:1.45,transmission:0,clearcoat:0,emissiveIntensity:0,texturePreset:"travertine",uvScale:2,normalStrength:1},{id:"car-lacquer",name:"Carbon Lacquer",color:"#1b1f26",roughness:.24,metalness:.15,ior:1.5,transmission:0,clearcoat:1,emissiveIntensity:0,texturePreset:"carbon-weave",uvScale:2,normalStrength:1},{id:"warm-emissive",name:"Filament Glow",color:"#ffbe6b",roughness:.2,metalness:0,ior:1.45,transmission:0,clearcoat:0,emissiveIntensity:3.5,texturePreset:"none",uvScale:1,normalStrength:0},{id:"brushed-aluminum",name:"Brushed Aluminum",color:"#c5ccd2",roughness:.31,metalness:.94,ior:1.5,transmission:0,clearcoat:.1,emissiveIntensity:0,texturePreset:"brushed-metal",uvScale:2.2,normalStrength:.72},{id:"warm-copper",name:"Warm Copper",color:"#b66c46",roughness:.27,metalness:.97,ior:1.5,transmission:0,clearcoat:.18,emissiveIntensity:0,texturePreset:"brushed-metal",uvScale:1.8,normalStrength:.68},{id:"black-oxide-steel",name:"Black Oxide Steel",color:"#343a40",roughness:.34,metalness:.93,ior:1.5,transmission:0,clearcoat:.22,emissiveIntensity:0,texturePreset:"brushed-metal",uvScale:1.6,normalStrength:.7},{id:"pearl-enamel",name:"Pearl Enamel",color:"#e7e0d5",roughness:.16,metalness:.08,ior:1.48,transmission:0,clearcoat:.92,emissiveIntensity:0,texturePreset:"none",uvScale:1,normalStrength:0},{id:"matte-polymer",name:"Matte Polymer",color:"#59616b",roughness:.62,metalness:.03,ior:1.46,transmission:0,clearcoat:.08,emissiveIntensity:0,texturePreset:"none",uvScale:1,normalStrength:0},{id:"walnut-wood",name:"Walnut Wood",color:"#75452f",roughness:.43,metalness:0,ior:1.46,transmission:0,clearcoat:.12,emissiveIntensity:0,texturePreset:"cedar-wood",uvScale:1.7,normalStrength:.78},{id:"black-leather",name:"Black Leather",color:"#282321",roughness:.7,metalness:0,ior:1.46,transmission:0,clearcoat:.04,emissiveIntensity:0,texturePreset:"vulcanite",uvScale:1.35,normalStrength:.68},{id:"cast-concrete",name:"Cast Concrete",color:"#888780",roughness:.91,metalness:0,ior:1.45,transmission:0,clearcoat:0,emissiveIntensity:0,texturePreset:"concrete",uvScale:1.4,normalStrength:.82},{id:"polished-marble",name:"Polished Marble",color:"#d7d1c7",roughness:.19,metalness:0,ior:1.5,transmission:0,clearcoat:.38,emissiveIntensity:0,texturePreset:"travertine",uvScale:1.65,normalStrength:.55},{id:"frosted-glass",name:"Frosted Glass",color:"#c5dbe4",roughness:.28,metalness:0,ior:1.48,transmission:.78,clearcoat:.92,emissiveIntensity:0,texturePreset:"none",uvScale:1,normalStrength:0},{id:"emerald-glass",name:"Emerald Glass",color:"#287466",roughness:.07,metalness:0,ior:1.52,transmission:.94,clearcoat:1,emissiveIntensity:0,texturePreset:"none",uvScale:1,normalStrength:0},{id:"soft-rubber",name:"Soft Rubber",color:"#242629",roughness:.84,metalness:0,ior:1.46,transmission:0,clearcoat:0,emissiveIntensity:0,texturePreset:"vulcanite",uvScale:1.1,normalStrength:.7},{id:"warm-limestone",name:"Warm Limestone",color:"#c9b99b",roughness:.67,metalness:0,ior:1.48,transmission:0,clearcoat:.06,emissiveIntensity:0,texturePreset:"limestone",uvScale:1.35,normalStrength:.58},{id:"red-clay-brick",name:"Red Clay Brick",color:"#a64f39",roughness:.9,metalness:0,ior:1.46,transmission:0,clearcoat:0,emissiveIntensity:0,texturePreset:"brick",uvScale:.82,normalStrength:.86},{id:"spotted-gum",name:"Spotted Gum",color:"#a8653e",roughness:.48,metalness:0,ior:1.46,transmission:0,clearcoat:.14,emissiveIntensity:0,texturePreset:"cedar-wood",uvScale:2.1,normalStrength:.74},{id:"architectural-terrazzo",name:"Terrazzo",color:"#d8d0c2",roughness:.32,metalness:0,ior:1.5,transmission:0,clearcoat:.22,emissiveIntensity:0,texturePreset:"terrazzo",uvScale:1.25,normalStrength:.36},{id:"glazed-ceramic-tile",name:"Glazed Ceramic Tile",color:"#e6e2d8",roughness:.16,metalness:0,ior:1.49,transmission:0,clearcoat:.88,emissiveIntensity:0,texturePreset:"ceramic-tile",uvScale:1,normalStrength:.18},{id:"lime-plaster",name:"Lime Plaster",color:"#d7cfbd",roughness:.86,metalness:0,ior:1.46,transmission:0,clearcoat:.02,emissiveIntensity:0,texturePreset:"plaster",uvScale:1.5,normalStrength:.42},{id:"corten-steel",name:"Weathered Corten Steel",color:"#a75536",roughness:.71,metalness:.82,ior:1.5,transmission:0,clearcoat:.12,emissiveIntensity:0,texturePreset:"corten-steel",uvScale:1.7,normalStrength:.7},{id:"polished-concrete",name:"Polished Concrete",color:"#a3a09a",roughness:.29,metalness:0,ior:1.48,transmission:0,clearcoat:.18,emissiveIntensity:0,texturePreset:"concrete",uvScale:1.35,normalStrength:.36}],ft={maxBounces:4,maxSamples:128,exposure:1.08,denoiser:!0,interactiveScale:.5,clayMode:!1,showLightGizmos:!0,environment:"studio",envIntensity:.85};function pt(i,e){if(!/^#[\da-f]{6}$/i.test(i))return"#808080";let t=Number.parseInt(i.slice(1),16);return`#${[16,8,0].map(a=>{let n=t>>a&255,r=e>=0?n+(255-n)*e:n*(1+e);return Math.round(Math.max(0,Math.min(255,r))).toString(16).padStart(2,"0")}).join("")}`}function Lt(i,e){let t='stroke="#ffffff" stroke-opacity=".24" fill="none"';switch(i.texturePreset){case"brushed-metal":return`<pattern id="${e}" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M0 1H8M0 5H8" ${t} stroke-width=".7"/></pattern>`;case"carbon-weave":return`<pattern id="${e}" width="9" height="9" patternUnits="userSpaceOnUse"><path d="M0 0H4V4H0ZM5 5H9V9H5Z" fill="#fff" fill-opacity=".18"/><path d="M5 0H9V4H5ZM0 5H4V9H0Z" fill="#000" fill-opacity=".2"/></pattern>`;case"vulcanite":return`<pattern id="${e}" width="8" height="8" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="#fff" fill-opacity=".22"/><circle cx="6" cy="6" r="1" fill="#000" fill-opacity=".22"/></pattern>`;case"guilloche":return`<pattern id="${e}" width="18" height="18" patternUnits="userSpaceOnUse"><circle cx="9" cy="9" r="5.5" ${t} stroke-width=".7"/><circle cx="9" cy="9" r="2.5" ${t} stroke-width=".6"/></pattern>`;case"concrete":return`<pattern id="${e}" width="13" height="13" patternUnits="userSpaceOnUse"><circle cx="3" cy="4" r=".9" fill="#000" fill-opacity=".22"/><circle cx="10" cy="9" r=".8" fill="#fff" fill-opacity=".32"/><path d="M1 11L5 10M8 2L12 1" ${t} stroke-width=".6"/></pattern>`;case"cedar-wood":return`<pattern id="${e}" width="15" height="15" patternUnits="userSpaceOnUse"><path d="M0 3C4 1 10 5 15 2M0 10C5 7 10 12 15 9" ${t} stroke-width="1"/></pattern>`;case"travertine":return`<pattern id="${e}" width="18" height="18" patternUnits="userSpaceOnUse"><path d="M-2 5C3 1 9 9 20 3M-2 13C4 9 11 17 20 11" ${t} stroke-width="1.1"/></pattern>`;case"limestone":return`<pattern id="${e}" width="16" height="14" patternUnits="userSpaceOnUse"><path d="M0 3C4 1 9 5 16 2M0 9C5 7 11 11 16 8" ${t} stroke-width="1"/><circle cx="4" cy="12" r=".7" fill="#000" fill-opacity=".2"/><circle cx="13" cy="5" r=".55" fill="#fff" fill-opacity=".32"/></pattern>`;case"brick":return`<pattern id="${e}" width="20" height="14" patternUnits="userSpaceOnUse"><path d="M0 0H20M0 7H20M0 14H20M10 0V7M0 7V14" stroke="#eee2d3" stroke-opacity=".5" stroke-width="1.2"/><path d="M1 1H9V6H1ZM11 1H19V6H11ZM1 8H9V13H1ZM11 8H19V13H11Z" fill="#000" fill-opacity=".08"/></pattern>`;case"terrazzo":return`<pattern id="${e}" width="18" height="18" patternUnits="userSpaceOnUse"><path d="M2 4L5 2 7 5 4 7ZM11 3L14 2 15 5 12 6ZM8 11L11 9 13 12 10 14ZM1 14L3 12 5 14 3 16ZM15 15L17 13 18 16Z" fill="#66584c" fill-opacity=".58"/><circle cx="7" cy="3" r="1" fill="#a47758" fill-opacity=".65"/><circle cx="14" cy="10" r=".8" fill="#737b70" fill-opacity=".58"/></pattern>`;case"ceramic-tile":return`<pattern id="${e}" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M0 0H20V20H0Z" fill="none" stroke="#fff" stroke-opacity=".62" stroke-width="1.5"/><path d="M2 2H18V18H2Z" fill="none" stroke="#000" stroke-opacity=".08" stroke-width=".7"/></pattern>`;case"plaster":return`<pattern id="${e}" width="16" height="16" patternUnits="userSpaceOnUse"><path d="M1 4C4 2 8 5 12 3M3 12C7 9 11 13 15 10M7 1L8 2M13 7L14 8" ${t} stroke-width=".75"/></pattern>`;case"corten-steel":return`<pattern id="${e}" width="16" height="16" patternUnits="userSpaceOnUse"><circle cx="3" cy="4" r="2.2" fill="#411d16" fill-opacity=".24"/><circle cx="11" cy="3" r="1.5" fill="#e09a62" fill-opacity=".38"/><circle cx="8" cy="12" r="3" fill="#59271a" fill-opacity=".2"/><path d="M0 9C4 7 10 11 16 8" stroke="#f2bd84" stroke-opacity=".28" fill="none" stroke-width="1"/></pattern>`;default:return""}}function yt(i,e="material"){let t=i.id.replace(/[^a-z0-9-]/gi,"-"),a=`${e}-sphere-${t}`,n=`${e}-clip-${t}`,r=`${e}-pattern-${t}`,l=i.transmission>.55,m=Math.min(.8,.2+i.metalness*.28+i.clearcoat*.25),c=4+i.roughness*10,u=i.texturePreset==="none"?"":`<circle cx="40" cy="40" r="31" fill="url(#${r})" clip-path="url(#${n})" opacity=".85"/>`,o=i.texturePreset==="none"?"":Lt(i,r);return`<svg viewBox="0 0 80 80" aria-hidden="true" focusable="false"><defs><radialGradient id="${a}" cx="31%" cy="25%" r="78%"><stop offset="0%" stop-color="${pt(i.color,.72)}"/><stop offset="38%" stop-color="${i.color}"/><stop offset="100%" stop-color="${pt(i.color,-.42)}"/></radialGradient><clipPath id="${n}"><circle cx="40" cy="40" r="31"/></clipPath>${o}</defs>${i.emissiveIntensity>0?`<circle cx="40" cy="40" r="35" fill="${i.color}" opacity=".18"/>`:""}<circle cx="40" cy="40" r="31" fill="url(#${a})"/>${u}${l?'<circle cx="40" cy="40" r="29.5" fill="#d8f3ff" opacity=".1"/>':""}<ellipse cx="30" cy="25" rx="${c}" ry="${3+i.roughness*4}" transform="rotate(-28 30 25)" fill="#fff" opacity="${m}"/><ellipse cx="48" cy="52" rx="17" ry="8" transform="rotate(-34 48 52)" fill="#fff" opacity="${Math.max(.04,(1-i.roughness)*.14)}"/><circle cx="40" cy="40" r="30.5" fill="none" stroke="${l?"#dff7ff":"#fff"}" stroke-opacity="${l?.72:.24}" stroke-width="${l?1.8:1}"/></svg>`}function vt(i){try{let e=i.getContext(),t=e.getExtension("WEBGL_debug_renderer_info"),a=t?t.UNMASKED_RENDERER_WEBGL:e.RENDERER;return/SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(String(e.getParameter(a)))}catch{return!0}}function gt(i){i&&i.group.traverse(e=>{e.geometry?.dispose?.();for(let t of Array.isArray(e.material)?e.material:[e.material])t?.dispose?.()})}async function yr(i,e){let t=new Ge(i.capabilities.getMaxAnisotropy()),a=new Map,n=null,r=null;try{let x=function(){return{settings:{...c},lights:u.map(s=>({...s})),materials:v.materials.map(s=>{let y=a.get(s.id)??Pe[s.texturePreset]??0;return{...s,mapPreviews:{albedo:t.getMapPreviewDataUrl(y,"albedo"),normal:t.getMapPreviewDataUrl(y,"normal"),roughness:t.getMapPreviewDataUrl(y,"roughness"),metalness:s.hasCustomMetalness?t.getMapPreviewDataUrl(y,"metalness"):null}}}),samples:r?.getSamples()??0,resolution:r?.getResolution()??[0,0],materialPresets:Je.map(s=>({...s,previewSvg:yt(s,"boxlab-material")}))}},E=function(s){for(let y=0;y<u.length;y++)s[y]&&Object.assign(u[y],s[y]);r?.resetAccumulation()},A=function(s,y){let R=v.materials.find(F=>F.id===s);if(!R)return;let w={};for(let F of["color","roughness","metalness","ior","transmission","clearcoat","emissiveIntensity","emissiveOpacity","surfaceOpacity","texturePreset","uvScale","uvScaleX","uvScaleY","uvOffsetX","uvOffsetY","uvRotation","normalStrength"])y[F]!==void 0&&Object.assign(w,{[F]:y[F]});let H=!!(R.hasCustomAlbedo||R.hasCustomNormal||R.hasCustomRoughness||R.hasCustomMetalness);H&&delete w.texturePreset,Object.assign(R,w),!H&&w.texturePreset&&a.set(s,Pe[w.texturePreset]),r?.resetAccumulation()},I=function(s){let y=v.materials.find(H=>H.id===s);if(!y)return;let R=a.get(s);R!==void 0&&t.releaseCustomLayer(R);let w=p.get(s);w!==void 0&&t.releaseCustomLayer(w),a.delete(s),y.hasCustomAlbedo=!1,y.hasCustomNormal=!1,y.hasCustomRoughness=!1,y.hasCustomMetalness=!1,r?.resetAccumulation()},M=function(s,y){let R=v.materials.find(H=>H.id===s),w=Je.find(H=>H.id===y);!R||!w||A(s,{...w})},f=function(s){Object.assign(c,s),r?.resetAccumulation()},d=function(s){let y=dt.find(R=>R.id===s);y&&(E(y.lights.map(R=>({...R}))),f({environment:y.environment,envIntensity:y.envIntensity}))},b=function(s){f(s.settings),E(s.lights);for(let y of v.materials){let R=s.materials.find(w=>w.id===y.id);R&&A(y.id,R)}},g=function(){h=!0,r?.dispose(),r=null,t.dispose(),gt(v)},l=new File([e],"BoxLab_Current.glb",{type:"model/gltf-binary"});n=await ct(l,vt(i),t,a);let m=Qe(n.group);r=new ke(i),r.setTextureArrays(t),r.setBVH(m);let c={...ft},u=J.map(s=>({...s})),o={scale:n.rayTransform.scale,offset:n.rayTransform.offset.clone()},v=n,p=new Map,h=!1;async function T(s,y,R){let w=v.materials.find(N=>N.id===s);if(!w||!R.type.startsWith("image/"))return;if(h)throw new Error("Helios scene has been disposed.");if(p.has(s))throw new Error("Wait for this material texture upload to finish.");let H=a.get(s),F=H===void 0||H<me;F&&(H=t.allocateCustomLayer(w.texturePreset,!1)),p.set(s,H);try{if(await t.writeFileToLayer(H,y,R),h)throw new Error("Texture upload cancelled: Helios scene closed.");a.set(s,H)}catch(N){throw F&&t.releaseCustomLayer(H),N}finally{p.delete(s)}y==="albedo"?w.hasCustomAlbedo=!0:y==="normal"?w.hasCustomNormal=!0:y==="roughness"?w.hasCustomRoughness=!0:y==="metalness"&&(w.hasCustomMetalness=!0),r?.resetAccumulation()}return{transform:o,getState:x,updateLights:E,updateMaterial:A,uploadMaterialMap:T,restoreMaterialPresetMaps:I,applyMaterialPreset:M,updateSettings:f,applyLightingRig:d,applyPreferences:b,render(s,y=!1){if(!r)return 0;let R=y?1:c.maxSamples;return r.getSamples()<R&&r.traceSample(s,u,v.materials,c,y,a,t),r.displayToScreen(c),r.getSamples()},resize(s,y,R=!1){let w=vt(i)?1:Math.min(window.devicePixelRatio||1,1.5),H=R?c.interactiveScale:1;r?.resize(Math.floor(s*w*H),Math.floor(y*w*H))},beginOutput(s,y){if(!r)throw Error("Helios trace is not ready");let R=i.capabilities.maxTextureSize;if(!Number.isInteger(s)||!Number.isInteger(y)||s<256||y<256||s>Math.min(1920,R)||y>Math.min(1920,R)||s*y>2073600)throw Error("Render size exceeds the bounded GPU output budget");r.resize(s,y),r.resetAccumulation()},renderOutput(s){if(!r)throw Error("Helios trace is not ready");if(i.getContext().isContextLost())throw Error("Graphics context lost");return r.getSamples()<c.maxSamples&&r.traceSample(s,u,v.materials,c,!1,a,t),r.getSamples()},captureOutput(){if(!r||r.getSamples()<c.maxSamples)throw Error("Render is incomplete");let[s,y]=r.getResolution(),R=r.capturePixels(c),w=document.createElement("canvas");w.width=s,w.height=y;let H=w.getContext("2d");if(!H)throw Error("Cannot allocate PNG output");let F=H.createImageData(s,y),N=s*4;for(let se=0;se<y;se++)F.data.set(R.subarray((y-1-se)*N,(y-se)*N),se*N);H.putImageData(F,0,0);let O=w.toDataURL("image/png");if(w.width=w.height=1,!O.startsWith("data:image/png;base64,"))throw Error("PNG output failed");return O},captureSnapshot(){return!r||r.getSamples()<c.maxSamples?null:(r.displayToScreen(c),i.domElement.toDataURL("image/png"))},reset(){r?.resetAccumulation()},dispose:g}}catch(l){throw r?.dispose(),t.dispose(),gt(n),l}}export{yr as createBoxLabHeliosTrace};
