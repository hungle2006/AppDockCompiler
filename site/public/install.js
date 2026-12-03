const store={prompt:null,pending:false,installed:window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true};
const ua=navigator.userAgent;
const ios=/iPhone|iPad|iPod/.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const platform=ios?'ios':/Android/.test(ua)?'android':'desktop';
const downloadIcon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/></svg>';
const guides={
 android:{title:'Android',steps:['Mở AppDock bằng Chrome trên điện thoại.','Nhấn menu ⋮ ở góc trên bên phải.','Chọn Cài đặt ứng dụng hoặc Thêm vào màn hình chính, sau đó xác nhận.'],note:'Nếu đang mở trong Zalo, Facebook hoặc ứng dụng khác, hãy chọn Mở bằng Chrome trước.'},
 ios:{title:'iPhone / iPad',steps:['Mở AppDock bằng Safari.','Nhấn nút Chia sẻ trong thanh công cụ.','Chọn Thêm vào màn hình chính. Nếu có tùy chọn Mở dưới dạng ứng dụng web, hãy bật lên rồi nhấn Thêm.'],note:'Biểu tượng AppDock sẽ xuất hiện trên màn hình chính. Mở từ biểu tượng này để dùng cửa sổ ứng dụng.'},
 desktop:{title:'Laptop',steps:['Mở AppDock bằng Chrome hoặc Edge.','Nhấn biểu tượng cài đặt ở bên phải thanh địa chỉ, hoặc mở menu trình duyệt và tìm Cài đặt AppDock / Cài đặt trang này dưới dạng ứng dụng.','Nhấn Cài đặt. Sau đó mở AppDock từ màn hình desktop hoặc danh sách ứng dụng.'],note:'Trên Mac, bạn cũng có thể mở bằng Safari và chọn Tệp → Thêm vào Dock nếu trình duyệt hỗ trợ.'}
};
let selected=platform;
function render(){
 document.querySelectorAll('[data-install]').forEach(b=>{b.disabled=store.pending;b.setAttribute('aria-label',store.installed?'AppDock đã được cài trên thiết bị này':'Cài AppDock trên thiết bị này');const label=b.querySelector('[data-install-label]');if(label)label.textContent=store.installed?'Đã cài AppDock':store.pending?'Đang mở…':'Cài ứng dụng'});
 document.querySelectorAll('[data-install-confirm]').forEach(b=>{b.disabled=store.pending||store.installed;b.hidden=!store.prompt&&!store.installed;b.textContent=store.installed?'AppDock đã được cài':store.pending?'Đang mở cửa sổ cài đặt…':'Cài trên thiết bị này'});
 document.querySelectorAll('[data-install-status]').forEach(e=>{e.textContent=store.installed?'Bạn đang sử dụng AppDock trong cửa sổ ứng dụng.':store.prompt?'Thiết bị của bạn đã sẵn sàng cài AppDock.':'Chọn thiết bị của bạn và làm theo hướng dẫn bên dưới.'});
}
function guideContent(){return `<div class="install-app-heading"><img src="/icon-192.png" alt="" width="58" height="58"><div><strong>AppDock</strong><p>Kho ứng dụng & trung tâm firmware</p></div><span class="install-version">Ứng dụng web</span></div><p class="install-intro">Thêm AppDock vào điện thoại hoặc laptop để mở nhanh bằng biểu tượng riêng, trong cửa sổ ứng dụng.</p><p class="install-status" data-install-status role="status"></p><button type="button" class="button primary install-confirm" data-install-confirm hidden>Cài trên thiết bị này</button><div class="install-tabs" role="tablist" aria-label="Chọn thiết bị cài đặt">${Object.entries(guides).map(([key,g])=>`<button type="button" role="tab" id="install-tab-${key}" aria-controls="install-guide" aria-selected="${selected===key}" tabindex="${selected===key?'0':'-1'}" data-platform="${key}">${g.title}</button>`).join('')}</div><div id="install-guide" role="tabpanel" tabindex="0"></div><div class="install-details"><span>✓ Biểu tượng trên thiết bị</span><span>✓ Mở bằng cửa sổ riêng</span><span>✓ Tự nhận bản cập nhật</span></div><p class="install-footnote">Cần mạng để đăng nhập, tải ứng dụng và biên dịch firmware. Các tệp HTML đã chọn “Lưu offline” có thể mở khi mất mạng.</p>`}
function renderGuide(root){const g=guides[selected];root.querySelectorAll('[data-platform]').forEach(b=>{const active=b.dataset.platform===selected;b.setAttribute('aria-selected',String(active));b.tabIndex=active?0:-1});const panel=root.querySelector('#install-guide');panel.setAttribute('aria-labelledby','install-tab-'+selected);panel.innerHTML=`<ol class="install-steps">${g.steps.map(s=>`<li>${s}</li>`).join('')}</ol><p class="install-note">${g.note}</p>`}
function mount(root){root.innerHTML=guideContent();root.querySelectorAll('[data-platform]').forEach(b=>{b.onclick=()=>{selected=b.dataset.platform;renderGuide(root)};b.onkeydown=e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const keys=Object.keys(guides),index=keys.indexOf(selected);selected=keys[e.key==='Home'?0:e.key==='End'?keys.length-1:(index+(e.key==='ArrowRight'?1:-1)+keys.length)%keys.length];renderGuide(root);root.querySelector('[data-platform="'+selected+'"]').focus()}});root.querySelector('[data-install-confirm]').onclick=install;renderGuide(root);render()}
function showGuide(){let dialog=document.getElementById('install-dialog');if(!dialog){dialog=document.createElement('dialog');dialog.id='install-dialog';dialog.setAttribute('aria-labelledby','install-dialog-title');dialog.innerHTML='<div class="dialog-head"><h2 id="install-dialog-title">Cài AppDock</h2><button type="button" class="icon-button" aria-label="Đóng hướng dẫn cài đặt">✕</button></div><div class="install-body"></div>';dialog.querySelector('.icon-button').onclick=()=>dialog.close();document.body.append(dialog);mount(dialog.querySelector('.install-body'))}if(!dialog.open)dialog.showModal();render()}
async function install(){
 if(store.pending)return;
 if(store.installed||!store.prompt){showGuide();return}
 const prompt=store.prompt;store.prompt=null;store.pending=true;render();
 try{await prompt.prompt();const choice=await prompt.userChoice;store.pending=false;if(choice.outcome!=='accepted')showGuide();else{const status=document.querySelector('[data-install-status]');if(status)status.textContent='Hoàn tất cài đặt theo cửa sổ của trình duyệt.'}}
 catch{store.pending=false;showGuide()}
 finally{store.pending=false;render()}
}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();store.prompt=e;render()});
window.addEventListener('appinstalled',()=>{store.installed=true;store.prompt=null;render()});
window.matchMedia('(display-mode: standalone)').addEventListener('change',e=>{store.installed=e.matches||navigator.standalone===true;render()});
document.querySelectorAll('[data-install]').forEach(b=>{b.onclick=install;const slot=b.querySelector('[data-install-icon]');if(slot)slot.innerHTML=downloadIcon});
const panel=document.querySelector('[data-install-page]');if(panel)mount(panel);render();
if('serviceWorker' in navigator){navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'}).then(r=>r.update()).catch(()=>{})}
