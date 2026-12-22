// App-only document delivery. The web beta retains its original download flow.
(() => {
  const release=document.title.match(/BoxLab\s+v([^\s]+)/)?.[1];
  if(release)Object.defineProperty(globalThis,'__boxlabLoadedShellVersion',{value:release});
  const bridge=globalThis.webkit?.messageHandlers?.boxlabDocument;
  let busy=false;
  async function deliver(blob,name,mode){
    if(!bridge)throw Error('Native file service unavailable');
    if(busy)throw Error('A file operation is already in progress');
    busy=true;let begun=false;
    try{
      await bridge.postMessage({action:'begin',name,mode,size:blob.size});begun=true;
      // Keep memory bounded; transfer one chunk at a time.
      for(let offset=0;offset<blob.size;offset+=262144){
        const bytes=new Uint8Array(await blob.slice(offset,offset+262144).arrayBuffer());
        let raw='';for(let i=0;i<bytes.length;i+=8192)raw+=String.fromCharCode(...bytes.subarray(i,i+8192));
        await bridge.postMessage({action:'chunk',data:btoa(raw)});
      }
      return await bridge.postMessage({action:'finish'});
    }catch(error){
      if(begun)try{await bridge.postMessage({action:'abort'});}catch{}
      throw Error(error?.message||String(error));
    }finally{busy=false;}
  }
  Object.defineProperty(globalThis,'BoxLabNative',{value:Object.freeze({deliver})});
  const stamp=()=>{const label=document.querySelector('#appVersion');if(label)label.title='Installed BoxLab build; updates through the app store';};
  document.addEventListener('DOMContentLoaded',stamp,{once:true});
})();
