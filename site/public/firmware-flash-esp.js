/* Browser ESP uploader: uses self-hosted esptool-js bundle and signed-in AppDock build artifacts. */
export const ESP_BOARD_CHIP=Object.freeze({esp32:"ESP32",esp32_s2:"ESP32-S2",esp32_s3:"ESP32-S3",esp32_c3:"ESP32-C3",esp32_c6:"ESP32-C6",esp8266:"ESP8266",d1_mini:"ESP8266"});
const decoder=new TextDecoder("utf-8",{fatal:true});
const find=(files,name)=>Object.entries(files).find(([k])=>k===name||k.endsWith("/"+name))?.[1];
export function normalizeFlashSize(value){
 const s=String(value).trim().toLowerCase();
 if(s==="keep"||s==="detect")return s;
 const m=s.match(/^(\d+)\s*(kb|mb|k|m)$/);
 return m?m[1]+(m[2].startsWith("k")?"KB":"MB"):s;
}
export function parseEspArtifact(files,board){
 const bytes=find(files,"flash-manifest.json");if(!bytes)throw Error("Firmware thiếu flash-manifest.json, hãy biên dịch lại");
 const m=JSON.parse(decoder.decode(bytes));
 if(m.schema!==1||m.board!==board||m.protocol!=="esptool"||m.chip!==ESP_BOARD_CHIP[board])throw Error("Firmware không khớp board được chọn");
 if(!Array.isArray(m.images)||m.images.length<1||m.images.length>8)throw Error("Manifest chưa có địa chỉ flash");
 const occupied=[],fileArray=[];
 for(const im of m.images){
  if(!im||typeof im.file!=="string"||!/^[-\w.]+\.bin$/.test(im.file)||!Number.isSafeInteger(im.address)||im.address<0||im.address%4096)throw Error("Tên tệp hoặc địa chỉ flash không hợp lệ");
  const data=find(files,im.file);
  if(!(data instanceof Uint8Array)||!data.length||data.length>16*1024*1024||data.length!==im.size)throw Error("Firmware thiếu tệp hoặc sai kích thước: "+im.file);
  const end=im.address+Math.ceil(data.length/4096)*4096;
  if(end>16*1024*1024||occupied.some(([a,b])=>im.address<b&&end>a))throw Error("Phân vùng flash trùng hoặc vượt dung lượng");
  occupied.push([im.address,end]);fileArray.push({address:im.address,data});
 }
 const opt=m.options||{},mode=String(opt.flashMode||"keep").toLowerCase(),freq=String(opt.flashFreq||"keep").toLowerCase(),size=normalizeFlashSize(opt.flashSize||"keep");
 if(!["keep","qio","qout","dio","dout"].includes(mode)||!["keep","80m","40m","26m","20m"].includes(freq)||!["keep","detect","256KB","512KB","1MB","2MB","4MB","8MB","16MB","32MB"].includes(size))throw Error("Thông số chip flash không hợp lệ");
 return {fileArray,chip:m.chip,options:{flashMode:mode,flashFreq:freq,flashSize:size}};
}
export function chipMatches(board,name){
 const chip=String(name||"").toUpperCase().replace(/[_ ]/g,"-"),expected=ESP_BOARD_CHIP[board];if(!expected)return false;
 if(expected==="ESP32")return /^ESP32(?:$|[- ](?!S2|S3|C3|C6|C2|C5|H2|P4))/.test(chip);
 return chip.includes(expected.toUpperCase());
}
// MD5 is used only for flash transfer integrity, not authentication or signatures.
const md5Shifts=[7,12,17,22,5,9,14,20,4,11,16,23,6,10,15,21];
const md5K=Array.from({length:64},(_,i)=>Math.floor(Math.abs(Math.sin(i+1))*4294967296)>>>0);
export function flashMD5(bytes){
 const len=bytes.length,n=Math.ceil((len+9)/64)*64,buf=new Uint8Array(n);
 buf.set(bytes);buf[len]=128;
 const view=new DataView(buf.buffer);
 view.setUint32(n-8,(len*8)>>>0,true);view.setUint32(n-4,Math.floor(len/536870912),true);
 let a0=0x67452301,b0=0xefcdab89,c0=0x98badcfe,d0=0x10325476;
 for(let off=0;off<n;off+=64){
  let a=a0,b=b0,c=c0,d=d0;
  for(let i=0;i<64;i++){
   let f,g;
   if(i<16){f=(b&c)|(~b&d);g=i;}
   else if(i<32){f=(d&b)|(~d&c);g=(5*i+1)%16;}
   else if(i<48){f=b^c^d;g=(3*i+5)%16;}
   else{f=c^(b|~d);g=(7*i)%16;}
   const x=(a+f+md5K[i]+view.getUint32(off+g*4,true))|0,sh=md5Shifts[(i>>4)*4+i%4];
   const next=(b+((x<<sh)|(x>>>(32-sh))))|0;
   a=d;d=c;c=b;b=next;
  }
  a0=(a0+a)|0;b0=(b0+b)|0;c0=(c0+c)|0;d0=(d0+d)|0;
 }
 return [a0,b0,c0,d0].map(x=>[0,8,16,24].map(sh=>((x>>>sh)&255).toString(16).padStart(2,"0")).join("")).join("");
}
export function flashCapacity(value){
 const m=normalizeFlashSize(value).match(/^(\d+)(KB|MB)$/);
 return m?Number(m[1])*(m[2]==="KB"?1024:1048576):0;
}
export function checkCapacity(images,options,detected){
 const bytes=flashCapacity(detected),requested=flashCapacity(options.flashSize);
 if(!bytes)throw Error("Không xác minh được dung lượng flash thực tế; chưa ghi firmware.");
 if(requested>bytes||images.some(x=>x.address+Math.ceil(x.data.length/4096)*4096>bytes))throw Error("Firmware vượt dung lượng flash thực tế "+detected+"; chọn đúng board/partition.");
 return bytes;
}
// Only preserve NVS on the classic ESP32 when the old and new partition tables
// match exactly and the new merged image contains only erased bytes there.
export function planNvs(images,capacity=16*1024*1024){
 if(images.length!==1||images[0].address!==0||images[0].data.length<0x10000)return null;
 const data=images[0].data,table=data.subarray(0x8000,0x9000),v=new DataView(table.buffer,table.byteOffset,table.byteLength);
 let ranges=[],all=[],hasApp=false,terminated=false;
 for(let i=0;i<0xc00;i+=32){
  const magic=v.getUint16(i,true);
  if(magic===0xffff||magic===0xebeb){terminated=true;break;}
  if(magic!==0x50aa)return null;
  const type=v.getUint8(i+2),sub=v.getUint8(i+3),start=v.getUint32(i+4,true),size=v.getUint32(i+8,true),end=start+size;
  if(!size||start<0x9000||start%4096||size%4096||end>capacity||all.some(r=>start<r.end&&end>r.start))return null;
  all.push({start,end});if(type===0)hasApp=true;
  if(type===1&&(sub===2||sub===4)){if(!data.subarray(start,Math.min(end,data.length)).every(x=>x===255))return null;if(start<Math.ceil(data.length/4096)*4096)ranges.push({start,end});}
 }
 if(!terminated||!hasApp||!ranges.length)return null;
 ranges.sort((a,b)=>a.start-b.start);
 const split=[];let last=0;
 for(const r of ranges){if(r.start>last)split.push({address:last,data:data.subarray(last,r.start)});last=r.end;}
 if(last<data.length)split.push({address:last,data:data.subarray(last)});
 return {tableHash:flashMD5(table),images:split,ranges};
}

export function usbErrorMessage(error,stage){
 const msg=String(error?.message||error||"Lỗi không rõ");
 if(/CHẶN NẠP|không khớp|firmware thiếu|manifest|thông số|dung lượng/i.test(msg))return msg;
 if(/already open|failed to open|access denied|permission|busy|in use|locked|InvalidStateError|chiếm dụng/i.test(msg+" "+error?.name))
  return "Không mở được cổng USB/COM. Đóng Arduino IDE, Serial Monitor và các tab khác đang dùng cổng; rút cắm lại rồi cấp quyền. ("+msg+")";
 if(stage==="connect")return "Không kết nối được bootloader. Kiểm tra cáp USB dữ liệu và nguồn; giữ BOOT, nhấn/thả EN, rồi thả BOOT và thử nạp lại. ("+msg+")";
 if(stage==="preflight")return msg;
 if(stage==="write")return "Ghi flash thất bại. Kiểm tra nguồn ổn định, cáp USB và kết nối. ("+msg+")";
 return msg;
}
export async function flashEspFirmware({zip,port,board,mode="overwrite",log=()=>{},progress=()=>{},runtimeImport=()=>import("/firmware-vendor.js"),confirmManual=message=>typeof window!=="undefined"&&window.confirm(message),confirmWrite=message=>typeof window!=="undefined"&&window.confirm(message)}){
 if(!["overwrite","full","erase"].includes(mode))throw Error("Chế độ nạp không hợp lệ.");
 if(!(zip instanceof Uint8Array)||!zip.length||zip.length>12*1024*1024)throw Error("Firmware ZIP sai hoặc quá lớn");
 if(!port||!ESP_BOARD_CHIP[board])throw Error("Board/cổng không hỗ trợ esptool");
 if(port.readable||port.writable)throw Error("Cổng COM đang mở/chiếm dụng. Đóng Serial Monitor hoặc tab đang dùng cổng trước khi nạp.");
 const {unzipSync,ESPLoader,Transport}=await runtimeImport();
 const artifact=parseEspArtifact(unzipSync(zip),board);let fileArray=artifact.fileArray;const {chip,options}=artifact;
 const terminal={clean:()=>{},write:x=>{if(String(x||"").trim())log(String(x).trim().slice(0,200))},writeLine:x=>{if(String(x||"").trim())log(String(x).trim().slice(0,200))}};
 let transport,loader,stage="connect",actual,resetOk=true,owned=false;
 async function closeOwned(){
  if(!transport)return true;
  const previous=transport;transport=null;
  if(!owned||(!port.readable&&!port.writable)){owned=false;return true;}
  let timer;
  try{
   const closed=await Promise.race([previous.disconnect().then(()=>true),new Promise(resolve=>{timer=setTimeout(()=>resolve(false),4000)})]);
   if(!closed){log("USB chưa giải phóng. Rút/cắm lại cáp trước khi thử tiếp.");return false;}
   return true;
  }catch(e){log("Ngắt USB: "+e.message);return !port.readable&&!port.writable;}
  finally{owned=false;clearTimeout(timer);}
 }
 async function connect(reset){
  if(port.readable||port.writable)throw Error("Cổng COM đang bị chiếm dụng.");
  transport=new Transport(port,false);
  const open=transport.connect.bind(transport),close=transport.disconnect.bind(transport);
  transport.connect=async(...args)=>{await open(...args);owned=true;};
  transport.disconnect=async(...args)=>{await close(...args);owned=false;};
  loader=new ESPLoader({transport,baudrate:115200,terminal,debugLogging:false});
  return loader.main(reset);
 }
 try{
  log("Đang tìm ROM bootloader Espressif (115200 baud)…");
  try{actual=await connect("default_reset");}
  catch(e){
   const reason=String(e?.message||e);
   const released=await closeOwned();
   if(!released||!/failed to connect|no serial data|no response|timed out|timeout|sync failed|wrong boot mode/i.test(reason))throw e;
   log("Không bắt tay được tự động. Có thể thử chế độ BOOT thủ công.");
   if(!await confirmManual("ESP chưa vào BOOT. Giữ BOOT, nhấn rồi thả EN/RESET, sau đó thả BOOT. Nhấn OK để thử kết nối lại (không tự reset)."))throw e;
   actual=await connect("no_reset");
  }
  log("Đã phát hiện chip: "+actual);
  if(!chipMatches(board,actual))throw Error("CHẶN NẠP: Chip "+actual+" không khớp firmware "+chip);
  stage="preflight";
  if(loader.secureDownloadMode)throw Error("Chip đang ở Secure Download Mode; không ghi bằng AppDock.");
  if(typeof loader.detectFlashSize!=="function"||typeof loader.flashMd5sum!=="function")throw Error("Bộ nạp không hỗ trợ xác minh flash; chưa ghi.");
  const detected=normalizeFlashSize(await loader.detectFlashSize());
  checkCapacity(fileArray,options,detected);
  log("Kiểm tra trước khi ghi: chip "+actual+" · flash "+detected+" · firmware hợp lệ.");
  let preserved=false;
  if(mode==="overwrite"&&board==="esp32"){
   const plan=planNvs(fileArray,flashCapacity(detected));
   if(plan){
    try{
     const old=String(await loader.flashMd5sum(0x8000,4096)).toLowerCase();
     if(old===plan.tableHash){
      fileArray=plan.images;preserved=true;
      log("Bảng phân vùng trùng khớp; bỏ qua vùng NVS/NVS keys để giữ Wi-Fi và Firebase.");
     }
    }catch(e){log("Chưa xác minh được bảng phân vùng cũ: "+e.message);}
   }
  }
  const labels={overwrite:"Ghi đè ưu tiên giữ cấu hình",full:"Nạp lại toàn bộ firmware",erase:"Xóa sạch Flash rồi nạp mới"};
  const risk=mode==="erase"?"MỌI dữ liệu trong Flash sẽ bị xóa, bao gồm Wi-Fi, Firebase, NVS và chương trình cũ. Không thể hoàn tác. Chuẩn bị JSON và Wi-Fi để ghép nối lại.":mode==="full"?"Ghi tất cả vùng trong gói firmware, không bỏ qua NVS. Có thể mất cấu hình; không xóa toàn bộ chip.":preserved?"Giữ vùng NVS theo bảng phân vùng đã xác minh.":"Không xác minh được khả năng giữ NVS. Nếu tiếp tục, firmware có thể làm mất cấu hình; giữ JSON ghép nối để cài lại.";
  if(mode==="erase"){
   if(loader.IS_STUB!==true||typeof loader.eraseFlash!=="function")throw Error("Không hỗ trợ xóa toàn bộ Flash trong chế độ bootloader này. Chưa xóa/ghi gì.");
   // Require a bootable, complete ESP artifact, not an application-only binary.
   if(board!=="esp8266"&&board!=="d1_mini"){
    const bootAddr=board==="esp32"?0x1000:0;
    const contains=(addr,magic)=>fileArray.some(x=>addr>=x.address&&addr<x.address+x.data.length&&x.data[addr-x.address]===magic);
    if(!contains(bootAddr,0xe9)||!contains(0x8000,0xaa)||!contains(0x10000,0xe9))throw Error("Gói firmware chưa xác minh đủ bootloader, phân vùng và ứng dụng. Không cho phép xóa sạch Flash.");
   }else if(!fileArray.some(x=>x.address===0&&x.data[0]===0xe9))throw Error("Firmware ESP8266 không hợp lệ để xóa sạch Flash.");
  }
  if(!await confirmWrite("Kiểm tra đạt: "+actual+" / flash "+detected+"\nChế độ: "+labels[mode]+"\n"+risk+"\nTiếp tục?"))throw Error("Đã hủy trước khi ghi flash.");
  if(mode==="erase"&&!await confirmWrite("XÁC NHẬN LẦN CUỐI: XÓA TOÀN BỘ FLASH trên "+actual+"? Mọi cấu hình trên mạch sẽ mất."))throw Error("Đã hủy xóa Flash; chưa ghi dữ liệu.");
  log("Chế độ nạp: "+labels[mode]);
  const sizes=fileArray.map(x=>x.data.length),total=sizes.reduce((a,b)=>a+b,0);
  let lastProgress=0;
  stage="write";
  if(mode==="erase"){log("Đang xóa toàn bộ Flash. Không rút USB.");await loader.eraseFlash();log("Đã xóa toàn bộ Flash; bắt đầu ghi firmware mới.");}
  log("Đang ghi firmware. Không rút USB.");
  await loader.writeFlash({fileArray,...options,eraseAll:false,compress:true,calculateMD5Hash:flashMD5,reportProgress:(idx,written,transferTotal)=>{
   const current=sizes[idx]||0;
   const fraction=transferTotal>0?Math.max(0,Math.min(1,written/transferTotal)):0;
   const done=sizes.slice(0,idx).reduce((a,b)=>a+b,0)+current*fraction;
   lastProgress=Math.max(lastProgress,Math.min(99,Math.round(done/total*100)));progress(lastProgress);
  }});
  log("Đã hoàn tất ghi và kiểm tra MD5 các vùng flash.");
  stage="reset";
  try{await loader.after("hard_reset");}
  catch(e){resetOk=false;log("Đã ghi firmware, nhưng reset tự động không thành công. Nhấn EN/RESET trên ESP32. ("+e.message+")");}
  progress(100);log(resetOk?"Đã ghi firmware và gửi lệnh reset ESP":"Đã ghi firmware; cần reset ESP thủ công");
  return {chip:actual,bytes:total,images:fileArray.length,resetOk,verified:true,nvsPreserved:preserved,mode,erased:mode==="erase"};
 }catch(e){throw Error(usbErrorMessage(e,stage));}
 finally{await closeOwned();}
}
