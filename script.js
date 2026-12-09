(()=>{
const nav=document.querySelector('.nav'),toggle=document.querySelector('.menu-toggle');
if(nav&&toggle){
  toggle.addEventListener('click',()=>{const open=nav.classList.toggle('open');toggle.setAttribute('aria-expanded',String(open));toggle.textContent=open?'×':'☰'});
  nav.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{nav.classList.remove('open');toggle.setAttribute('aria-expanded','false');toggle.textContent='☰'}));
}
document.querySelectorAll('[data-product]').forEach(a=>a.addEventListener('click',()=>{const field=document.getElementById('product-input');if(field)field.value=a.dataset.product}));
const box=document.getElementById('lightbox');
if(box){
  const boxImg=box.querySelector('img');
  document.querySelectorAll('[data-lightbox]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();boxImg.src=a.href;boxImg.alt=a.querySelector('img')?.alt||'Product photograph';box.hidden=false;document.body.style.overflow='hidden'}));
  function closeBox(){box.hidden=true;boxImg.src='';document.body.style.overflow=''}
  box.querySelector('button').addEventListener('click',closeBox);
  box.addEventListener('click',e=>{if(e.target===box)closeBox()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')closeBox()});
}
const enquiry=document.getElementById('enquiry-form');
if(enquiry){
  enquiry.addEventListener('submit',e=>{
    e.preventDefault();const d=new FormData(e.currentTarget);
    const rows=[['Name',d.get('name')],['Business',d.get('business')],['Phone / WhatsApp',d.get('phone')],['Email',d.get('email')],['Location',d.get('location')],['Category',d.get('category')],['Product',d.get('product')],['Quantity (metres)',d.get('quantity')],['Details',d.get('details')]];
    const content='ASHARFI SALES CORPORATION — WHOLESALE ENQUIRY\n\n'+rows.map(([k,v])=>k+': '+(v||'Not provided')).join('\n');
    const blob=new Blob([content],{type:'text/plain;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');
    a.href=url;a.download='asharfi-fabric-enquiry.txt';document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url);
    document.getElementById('form-status').textContent='Your enquiry details have been downloaded. Please send this file to the Asharfi sales team.';
  });
}
const year=document.getElementById('year');if(year)year.textContent=new Date().getFullYear();

/* ASC Virtual Tailor: image files stay in browser memory and are sent only for the requested generation. */
const tryForm=document.getElementById('tryon-form');
if(tryForm){
  const customerInput=document.getElementById('customer-photo'),fabricInput=document.getElementById('fabric-photo');
  const fabricSource=document.getElementById('fabric-source'),status=document.getElementById('tailor-status');
  const generateBtn=document.getElementById('generate-look'),resultFrame=document.getElementById('result-frame');
  const actions=document.getElementById('result-actions'),download=document.getElementById('download-look');
  const preview=(input,wrapId)=>{
    const wrap=document.getElementById(wrapId),img=wrap.querySelector('img'),file=input.files?.[0];
    if(!file){wrap.hidden=true;img.removeAttribute('src');return}
    img.src=URL.createObjectURL(file);wrap.hidden=false;
  };
  customerInput.addEventListener('change',()=>preview(customerInput,'customer-preview'));
  fabricInput.addEventListener('change',()=>preview(fabricInput,'fabric-preview'));
  document.querySelectorAll('[data-clear]').forEach(btn=>btn.addEventListener('click',()=>{
    const input=document.getElementById(btn.dataset.clear);input.value='';preview(input,btn.dataset.clear==='customer-photo'?'customer-preview':'fabric-preview');
  }));
  function validateFile(file){
    return file && ['image/jpeg','image/png','image/webp'].includes(file.type) && file.size<=10*1024*1024;
  }
  async function toJpeg(fileOrBlob){
    const bitmap=await createImageBitmap(fileOrBlob);
    const scale=Math.min(1,500/Math.max(bitmap.width,bitmap.height));
    const canvas=document.createElement('canvas');canvas.width=Math.round(bitmap.width*scale);canvas.height=Math.round(bitmap.height*scale);
    const ctx=canvas.getContext('2d');ctx.fillStyle='#ffffff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
    bitmap.close?.();
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',0.82));
    const data=await blob.arrayBuffer();
    return {mimeType:'image/jpeg',data:btoa(String.fromCharCode(...new Uint8Array(data)))};
  }
  function setStatus(message,isError=false){status.textContent=message;status.classList.toggle('error',isError)}
  tryForm.addEventListener('submit',async e=>{
    e.preventDefault();
    const customer=customerInput.files?.[0],fabric=fabricInput.files?.[0];
    if(!validateFile(customer)){setStatus('Please upload a JPG, PNG or WEBP photograph under 10 MB.',true);return}
    if(fabric&&!validateFile(fabric)){setStatus('Please upload a fabric image under 10 MB.',true);return}
    if(!document.getElementById('photo-consent').checked){setStatus('Please confirm that you have permission to use this photograph.',true);return}
    const used=Number(sessionStorage.getItem('ascTryOnCount')||'0');
    if(used>=3){setStatus('You have used the three preview attempts allowed in this browser session. Please try again in a new session or contact Asharfi Sales Corporation.',true);return}
    generateBtn.disabled=true;generateBtn.textContent='Creating your look…';setStatus('Preparing your photographs…');
    actions.hidden=true;
    try{
      const customerImage=await toJpeg(customer);
      let fabricImage;
      if(fabric){fabricImage=await toJpeg(fabric)}
      else{
        setStatus('Loading your selected collection reference…');
        const response=await fetch(fabricSource.value);
        if(!response.ok)throw new Error('The selected collection image could not be loaded. Please upload a fabric photo instead.');
        fabricImage=await toJpeg(await response.blob());
      }
      const outfitType=document.getElementById('outfit-type').value;
      const designNotes=document.getElementById('design-notes').value.trim();
      setStatus('Generating your style preview. This can take up to a minute…');
      const response=await fetch('/api/try-on',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({customerImage,fabricImage,outfitType,designNotes})});
      const payload=await response.json().catch(()=>({}));
      if(!response.ok)throw new Error(payload.error||'The image could not be generated. Please try again.');
      if(!payload.imageBase64)throw new Error('The image service returned no preview. Please try again.');
      const dataUrl=`data:${payload.mimeType||'image/png'};base64,${payload.imageBase64}`;
      const img=document.createElement('img');img.src=dataUrl;img.alt='AI-generated virtual tailoring preview';
      resultFrame.replaceChildren(img);download.href=dataUrl;actions.hidden=false;
      sessionStorage.setItem('ascTryOnCount',String(used+1));
      setStatus('Your style preview is ready. Download it or create another look.');
    }catch(error){setStatus(error.message||'Something went wrong. Please try again.',true)}
    finally{generateBtn.disabled=false;generateBtn.textContent='Generate my look ↗'}
  });
  document.getElementById('reset-tailor').addEventListener('click',()=>{
    customerInput.value='';fabricInput.value='';document.getElementById('design-notes').value='';
    document.getElementById('customer-preview').hidden=true;document.getElementById('fabric-preview').hidden=true;
    resultFrame.innerHTML='<div class="result-placeholder"><span>ASC</span><p>Your preview will appear here</p></div>';
    actions.hidden=true;setStatus('Ready for your next design.');
  });
}
})();