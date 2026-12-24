(() => {
  const $ = (s) => document.querySelector(s);
  const drop = $('#drop'), input = $('#files'), convertBtn = $('#convert'), zipBtn = $('#downloadZip'), clearBtn = $('#clear');
  const formatEl = $('#format'), qualityEl = $('#quality'), qualityOut = $('#qualityOut'), maxDimEl = $('#maxDim'), targetKbEl = $('#targetKb');
  const statusEl = $('#status'), resultsEl = $('#results'), fileCountEl = $('#fileCount');
  let files = [], outputs = [];
  const assetBase = document.body.dataset.assets || 'assets/';
  const loadedScripts = {};
  function loadScript(name){
    if(!loadedScripts[name]){
      loadedScripts[name]=new Promise((resolve,reject)=>{
        const s=document.createElement('script');
        s.src=assetBase+'vendor/'+name;
        s.onload=resolve;
        s.onerror=()=>reject(new Error('A converter library failed to load. Refresh and try again.'));
        document.head.appendChild(s);
      });
    }
    return loadedScripts[name];
  }

  const preset = document.body.dataset.preset || '';
  if (preset === 'jpg-to-pdf' || preset === 'heic-to-pdf') formatEl.value = 'pdf';
  if (preset === 'compress-100kb') { formatEl.value = 'jpg'; targetKbEl.value = '100'; }
  if (preset === 'webp-to-jpg' || preset === 'png-to-jpg' || preset === 'heic-to-jpg') formatEl.value = 'jpg';

  function fmtBytes(n){ if(!n && n!==0) return ''; const u=['B','KB','MB','GB']; let i=0; while(n>=1024&&i<u.length-1){n/=1024;i++} return `${n.toFixed(n>=10||i===0?0:1)} ${u[i]}`; }
  function baseName(name){ return name.replace(/\.[^.]+$/,'') || 'converted'; }
  function extFor(format){ return format==='jpg'?'jpg':format; }
  function mimeFor(format){ return format==='jpg'?'image/jpeg':format==='png'?'image/png':'image/webp'; }
  function setStatus(msg,type=''){ statusEl.textContent=msg; statusEl.className='status '+type; }
  function updateButtons(){ convertBtn.disabled=!files.length; clearBtn.disabled=!files.length; zipBtn.disabled=!outputs.length; fileCountEl.textContent=files.length?`${files.length} file${files.length===1?'':'s'} selected`:''; }
  function addFiles(list){
    const accepted=[...list].filter(f=>/\.(heic|heif|jpe?g|png|webp|avif|bmp|gif)$/i.test(f.name)||f.type.startsWith('image/'));
    if(!accepted.length){ setStatus('Please choose HEIC, JPG, PNG or WebP images.','error'); return; }
    files.push(...accepted); outputs=[]; resultsEl.innerHTML=''; updateButtons();
    setStatus(`${files.length} image${files.length===1?'':'s'} ready. Nothing has been uploaded.`);
  }

  drop.addEventListener('click',e=>{ if(e.target.tagName!=='BUTTON') input.click(); });
  $('#browse').addEventListener('click',e=>{e.stopPropagation();input.click();});
  input.addEventListener('change',()=>addFiles(input.files));
  ['dragenter','dragover'].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();drop.classList.add('drag')}));
  ['dragleave','drop'].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();drop.classList.remove('drag')}));
  drop.addEventListener('drop',e=>addFiles(e.dataTransfer.files));
  document.addEventListener('paste',e=>{ const f=[...(e.clipboardData?.files||[])]; if(f.length) addFiles(f); });
  qualityEl.addEventListener('input',()=>qualityOut.textContent=qualityEl.value+'%');
  clearBtn.addEventListener('click',()=>{files=[];outputs=[];input.value='';resultsEl.innerHTML='';setStatus('Cleared.');updateButtons();});

  async function decode(file){
    let blob=file;
    if(/\.(heic|heif)$/i.test(file.name)||/heic|heif/i.test(file.type)){
      await loadScript('heic2any.min.js');
      if(typeof heic2any==='undefined') throw new Error('HEIC decoder did not load. Check your connection and refresh.');
      const converted=await heic2any({blob:file,toType:'image/png'});
      blob=Array.isArray(converted)?converted[0]:converted;
    }
    if(window.createImageBitmap){
      try{ return await createImageBitmap(blob); }catch(_){}
    }
    const url=URL.createObjectURL(blob);
    try{
      const img=new Image(); img.src=url; await img.decode(); return img;
    } finally { setTimeout(()=>URL.revokeObjectURL(url),1000); }
  }

  function canvasFor(bitmap,scale=1){
    const maxDim=parseInt(maxDimEl.value||'0',10);
    let w=bitmap.width,h=bitmap.height;
    if(maxDim>0 && Math.max(w,h)>maxDim){ const r=maxDim/Math.max(w,h); w=Math.round(w*r); h=Math.round(h*r); }
    w=Math.max(1,Math.round(w*scale)); h=Math.max(1,Math.round(h*scale));
    const c=document.createElement('canvas'); c.width=w;c.height=h;
    const ctx=c.getContext('2d');
    if(formatEl.value==='jpg'){ ctx.fillStyle='#ffffff';ctx.fillRect(0,0,w,h); }
    ctx.drawImage(bitmap,0,0,w,h);
    return c;
  }
  const toBlob=(canvas,mime,q)=>new Promise(res=>canvas.toBlob(res,mime,q));

  async function encode(bitmap){
    const format=formatEl.value, mime=mimeFor(format), targetKb=parseFloat(targetKbEl.value||'0');
    let quality=parseInt(qualityEl.value,10)/100;
    if(format==='png' || !(targetKb>0)){
      const canvas=canvasFor(bitmap); const blob=await toBlob(canvas,mime,quality);
      if(!blob) throw new Error('Your browser could not encode this image.');
      return {blob,width:canvas.width,height:canvas.height};
    }
    const target=targetKb*1000; // strict decimal KB so form limits pass either way
    let scale=1,best=null;
    for(let pass=0;pass<8;pass++){
      const canvas=canvasFor(bitmap,scale);
      let lo=.05,hi=Math.max(.1,quality),candidate=null;
      for(let i=0;i<9;i++){
        const q=(lo+hi)/2; const blob=await toBlob(canvas,mime,q);
        if(blob && blob.size<=target){ candidate={blob,width:canvas.width,height:canvas.height}; lo=q; } else { hi=q; }
      }
      if(candidate){ best=candidate; break; }
      const smallest=await toBlob(canvas,mime,.05);
      best={blob:smallest,width:canvas.width,height:canvas.height};
      scale*=0.82;
    }
    return best;
  }

  function showOutput(out){
    const url=URL.createObjectURL(out.blob);
    const card=document.createElement('article'); card.className='result';
    const img=document.createElement('img'); img.alt='Converted image preview'; img.src=out.previewUrl||url;
    const meta=document.createElement('div'); meta.className='meta';
    meta.innerHTML=`<div class="name"></div><div class="sub"></div>`;
    meta.querySelector('.name').textContent=out.name;
    meta.querySelector('.sub').textContent=`${fmtBytes(out.originalSize)} → ${fmtBytes(out.blob.size)}${out.width?` • ${out.width}×${out.height}px`:''}`;
    const a=document.createElement('a'); a.href=url;a.download=out.name;a.className='btn small';a.textContent='Download';
    meta.appendChild(a); card.append(img,meta); resultsEl.appendChild(card);
  }

  async function makePdf(items){
    await loadScript('pdf-lib.min.js');
    if(typeof PDFLib==='undefined') throw new Error('PDF library did not load. Refresh and try again.');
    const pdf=await PDFLib.PDFDocument.create();
    for(const item of items){
      const bytes=new Uint8Array(await item.blob.arrayBuffer());
      const image=await pdf.embedJpg(bytes);
      const maxW=595.28,maxH=841.89,margin=24;
      const scale=Math.min((maxW-margin*2)/image.width,(maxH-margin*2)/image.height);
      const w=image.width*scale,h=image.height*scale;
      const page=pdf.addPage([maxW,maxH]);
      page.drawImage(image,{x:(maxW-w)/2,y:(maxH-h)/2,width:w,height:h});
    }
    const bytes=await pdf.save();
    return new Blob([bytes],{type:'application/pdf'});
  }

  convertBtn.addEventListener('click',async()=>{
    if(!files.length) return;
    convertBtn.disabled=true; zipBtn.disabled=true; outputs=[]; resultsEl.innerHTML='';
    const format=formatEl.value;
    if(format==='png' && parseFloat(targetKbEl.value||'0')>0){
      setStatus('Target KB works with JPG or WebP. PNG is lossless and usually larger.','error'); updateButtons(); return;
    }
    try{
      const encoded=[], failures=[];
      for(let i=0;i<files.length;i++){
        setStatus(`Converting ${i+1} of ${files.length}: ${files[i].name}`);
        try{
          const bitmap=await decode(files[i]);
          const previousFormat=formatEl.value;
          if(format==='pdf') formatEl.value='jpg';
          const result=await encode(bitmap);
          formatEl.value=previousFormat;
          if(bitmap.close) bitmap.close();
          encoded.push({...result,source:files[i]});
        }catch(err){ console.error(err); failures.push(files[i].name); }
      }
      if(!encoded.length) throw new Error('None of those files could be converted. They may be damaged or unsupported.');
      if(format==='pdf'){
        const blob=await makePdf(encoded);
        const previewUrl=URL.createObjectURL(encoded[0].blob);
        outputs=[{name:'converted-images.pdf',blob,originalSize:files.reduce((a,f)=>a+f.size,0),previewUrl}];
      } else {
        const used=new Set();
        outputs=encoded.map(r=>{
          let name=`${baseName(r.source.name)}.${extFor(format)}`, n=2;
          while(used.has(name.toLowerCase())) name=`${baseName(r.source.name)}-${n++}.${extFor(format)}`;
          used.add(name.toLowerCase());
          return {name,blob:r.blob,width:r.width,height:r.height,originalSize:r.source.size};
        });
      }
      outputs.forEach(showOutput);
      setStatus(`Done — ${outputs.length} file${outputs.length===1?'':'s'} ready to download.${failures.length?` Could not convert: ${failures.join(', ')}`:''}`,failures.length?'error':'ok');
    }catch(err){
      console.error(err); setStatus(err.message||'Conversion failed. Try a smaller batch.','error');
    }finally{ updateButtons(); }
  });

  zipBtn.addEventListener('click',async()=>{
    if(!outputs.length) return;
    try{ await loadScript('jszip.min.js'); }catch(e){ setStatus(e.message,'error'); return; }
    if(typeof JSZip==='undefined'){ setStatus('ZIP library did not load. Download files individually.','error'); return; }
    zipBtn.disabled=true; setStatus('Building ZIP…');
    try{
      const zip=new JSZip(); outputs.forEach(o=>zip.file(o.name,o.blob));
      const blob=await zip.generateAsync({type:'blob',compression:'STORE'});
      const a=document.createElement('a'); a.href=URL.createObjectURL(blob);a.download='converted-images.zip';a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href),2000); setStatus('ZIP downloaded.','ok');
    }catch(err){ setStatus('Could not build ZIP. Download files individually.','error'); }
    finally{ updateButtons(); }
  });

  updateButtons();
})();
