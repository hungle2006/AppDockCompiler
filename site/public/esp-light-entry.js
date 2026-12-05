(() => {
 const title=document.getElementById('config-title'),form=document.getElementById('config-form');
 if(!title||!form)return;
 const validPair=p => p && p.projectId === "esplight-a94ff" && p.apiKey === "AIzaSyArUn4Dk08qPkucW6MEUf05EwpV5fHFexI" && ['ownerUid','deviceId','deviceEmail','devicePassword'].every(k => typeof p[k] === 'string' && p[k].length > 0 && p[k].length <= 254) && /^[A-Za-z0-9_-]{1,128}$/.test(p.ownerUid) && /^[A-Za-z0-9_-]{1,128}$/.test(p.deviceId) && p.devicePassword.length >= 6 && p.devicePassword.length <= 128 && p.gpio === 27 && p.activeLow === false;
 const cleanPair=p => ({apiKey:p.apiKey,projectId:p.projectId,ownerUid:p.ownerUid,deviceId:p.deviceId,deviceEmail:p.deviceEmail,devicePassword:p.devicePassword,gpio:p.gpio,activeLow:p.activeLow});
 let pair=null, epoch=0, activeProject='';
 const supported=new Set(['esp-light-latch-sim800l','esp-light-monitor-1-1-7','esp-light-5v-local','esp-light-5v-sim-dev']);
 function attach(){
  let box=document.getElementById('esp-light-connect-note');
  if(!box){
   box=document.createElement('details');box.id='esp-light-connect-note';
   box.className='fw-firebase';box.open=true;
   const heading=document.createElement('h3');heading.textContent='ESP JSON · Kết nối Firebase';const header=document.createElement('summary');header.className='fw-section-head';const tag=document.createElement('span');tag.className='fw-count';tag.textContent='Sau khi nạp';header.append(heading,tag);header.insertAdjacentHTML('beforeend','<svg class="glyph fw-toggle" viewBox="0 0 256 256" aria-hidden="true"><use href="/ui-icons.svg#chevron"></use></svg>');
   const note=document.createElement('p');note.textContent='Sau khi nạp, gửi JSON và Wi-Fi qua USB. Thông tin này không được gửi lên máy chủ biên dịch.';note.className='fw-section-note';
   const download=document.createElement('a');download.href='https://esp-light-control.vercel.app/';download.target='_blank';download.rel='noopener noreferrer';download.className='button light';download.textContent='Mở ESP Light · tải JSON';download.classList.add('fw-json-link');
   const label=document.createElement('label');label.className='field';
   const caption=document.createElement('span');caption.textContent='ESP JSON · File JSON ghép nối';
   const input=document.createElement('input');input.id='esp-pair-file';input.type='file';input.accept='.json,application/json';input.setAttribute('aria-describedby','esp-pair-info');
   const info=document.createElement('small');info.id='esp-pair-info';info.setAttribute('role','status');info.textContent='Chọn file từ ESP Light (GPIO27, HIGH = Bật).';
   label.append(caption,input,info);
   input.addEventListener('change',async()=>{
    const tick=++epoch;pair=null;
    try{
     const file=input.files[0];if(!file){info.textContent='Chưa chọn JSON.';return;}
     if(file.size>8192)throw Error('File JSON quá lớn.');
     const parsed=JSON.parse(await file.text());if(tick!==epoch)return;
     if(!validPair(parsed))throw Error('JSON không đúng Firebase esplight-a94ff hoặc GPIO27, HIGH = Bật.');
     pair=cleanPair(parsed);info.textContent='Đã chọn JSON hợp lệ · Firebase esplight-a94ff.';
    }catch(e){if(tick!==epoch)return;input.value='';info.textContent=e instanceof SyntaxError?'File không phải JSON hợp lệ.':e.message;}
   });
   box.append(header,note,download,label);const fields=document.createElement('div');fields.className='fw-firebase-fields';box.append(fields);
   for(const [id,name,type,max] of [['esp-ssid','Tên Wi-Fi 2,4 GHz','text',32],['esp-pass','Mật khẩu Wi-Fi','password',64],['esp-phone','Số điện thoại nhận cảnh báo (không bắt buộc)','tel',16]]){
    const wrap=document.createElement('label');wrap.className='field';
    const cap=document.createElement('span');cap.textContent=name;
    const field=document.createElement('input');field.id=id;field.type=type;field.maxLength=max;field.autocomplete='off';if(type==='tel')field.placeholder='+84901234567';
    wrap.append(cap,field);fields.append(wrap);
   }
   const link=document.createElement('a');link.href='/esp-light-setup.html';link.className='button primary';link.textContent='Ghép nối USB sau khi nạp';
   const clear=document.createElement('button');clear.type='button';clear.className='button light';clear.textContent='Xóa thông tin nhập';
   const clearAll=()=>{++epoch;pair=null;input.value='';info.textContent='Chưa chọn JSON.';for(const id of ['esp-ssid','esp-pass','esp-phone'])document.getElementById(id).value='';try{sessionStorage.removeItem('esplight-usb-draft')}catch{}};
   clear.onclick=clearAll;
   link.onclick=event=>{
    const ssid=document.getElementById('esp-ssid').value,wifiPassword=document.getElementById('esp-pass').value,phone=document.getElementById('esp-phone').value.trim();
    if(!pair||!ssid.trim()||(phone&&!/^\+[0-9]{8,15}$/.test(phone))){event.preventDefault();info.textContent='Hãy chọn JSON hợp lệ và nhập tên Wi-Fi. Nếu dùng module SIM, nhập số điện thoại dạng +84...';return;}
    try{sessionStorage.setItem('esplight-usb-draft',JSON.stringify({ssid,wifiPassword,phone,pairing:pair,expires:Date.now()+120000}));}
    catch{event.preventDefault();info.textContent='Không chuyển được cấu hình. Mở trang USB trực tiếp và nhập lại thông tin.';return;}
    ++epoch;pair=null;input.value='';info.textContent='Đã chuyển sang trang USB.';for(const id of ['esp-ssid','esp-pass','esp-phone'])document.getElementById(id).value='';
   };
   const actions=document.createElement('div');actions.className='fw-firebase-actions';actions.append(link,clear);box.append(actions);form.append(box);
   window.addEventListener('pagehide',()=>{++epoch;pair=null;input.value='';for(const id of ['esp-ssid','esp-pass','esp-phone'])document.getElementById(id).value='';info.textContent='Chưa chọn JSON.';});
  }
  const current=title.dataset.projectId||'';
  const show=supported.has(current);
  if(current!==activeProject){
   ++epoch;pair=null;
   const input=document.getElementById('esp-pair-file');if(input)input.value='';
   for(const id of ['esp-ssid','esp-pass','esp-phone']){const field=document.getElementById(id);if(field)field.value='';}
   const info=document.getElementById('esp-pair-info');if(info)info.textContent='Chọn file từ ESP Light (GPIO27, HIGH = Bật).';
   if(show)box.open=true;
   activeProject=current;
  }
  box.hidden=!show;
 }
 new MutationObserver(attach).observe(title,{childList:true,subtree:true,attributes:true,attributeFilter:['data-project-id']});attach();
})();