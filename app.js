(() => {
"use strict";
const $ = id => document.getElementById(id);
const DEFAULTS = {digits:"0",mode:"normal",orderRounding:"final",voiceGender:"female",showExact:true,groupThousands:true};
let settings = {...DEFAULTS, ...loadSettings()};
let currentValue = null, currentExact = null, recognition = null, listening = false, toastTimer;
const fmt = (n, digits=settings.digits, grouping=settings.groupThousands) => {
  if (!Number.isFinite(n)) return "Không xác định";
  if (digits === "full") return String(Number(n.toPrecision(14)));
  return new Intl.NumberFormat("vi-VN",{minimumFractionDigits:0,maximumFractionDigits:Number(digits),useGrouping:grouping}).format(n);
};
function loadSettings(){try{return JSON.parse(localStorage.getItem("smartCalcSettings")||"{}")}catch{return {}}}
function saveSettings(){localStorage.setItem("smartCalcSettings",JSON.stringify(settings))}
function toast(msg){const t=$("toast");t.textContent=msg;t.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove("show"),2400)}
function normalizeExpression(s){
  // Vietnamese display: dots group thousands, comma marks decimals.
  s=s.replace(/[×x]/gi,"*").replace(/[÷:]/g,"/").replace(/[−–]/g,"-").replace(/\s+/g,"");
  s=s.replace(/(\d)\.(?=\d{3}(?:\D|$))/g,"$1");
  return s.replace(/,/g,".");
}
function evaluate(expr){
  const s=normalizeExpression(expr);
  if(!s) throw Error("Bạn chưa nhập phép tính.");
  if(!/^[0-9.+\-*/()%]+$/.test(s)) throw Error("Phép tính có ký tự chưa được hỗ trợ.");
  const tokens=s.match(/\d*\.?\d+|[()+\-*/%]/g)||[];
  if(tokens.join("")!==s) throw Error("Không đọc được biểu thức. Hãy kiểm tra lại số và phép toán.");
  let i=0;
  const primary=()=>{let t=tokens[i];if(t==="+"||t==="-"){i++;let v=primary();return t==="-"?-v:v}
    if(t==="("){i++;let v=add();if(tokens[i]!==")")throw Error("Thiếu dấu đóng ngoặc.");i++;return v}
    if(!t||!/^\d*\.?\d+$/.test(t))throw Error("Thiếu số trong phép tính.");i++;return Number(t)};
  const postfix=()=>{let v=primary();while(tokens[i]==="%"){i++;v=v/100}return v};
  const mul=()=>{let v=postfix();while(tokens[i]==="*"||tokens[i]==="/"){let op=tokens[i++],b=postfix();if(op==="/"&&b===0)throw Error("Không thể chia cho 0.");v=op==="*"?v*b:v/b}return v};
  const add=()=>{let v=mul();while(tokens[i]==="+"||tokens[i]==="-"){let op=tokens[i++],b=mul();v=op==="+"?v+b:v-b}return v};
  const value=add();if(i!==tokens.length)throw Error("Biểu thức chưa hoàn chỉnh.");if(!Number.isFinite(value))throw Error("Kết quả vượt giới hạn tính toán.");return value;
}
function roundValue(n){
  if(settings.digits==="full")return n;
  const p=10**Number(settings.digits), x=n*p, eps=Number.EPSILON*Math.max(1,Math.abs(x))*4;
  let r;
  if(settings.mode==="up")r=Math.ceil(x-eps);
  else if(settings.mode==="down")r=Math.floor(x+eps);
  else r=Math.sign(x)*Math.floor(Math.abs(x)+0.5+eps);
  return r/p;
}
function showResult(expr, value, addHistory=true){
  currentExact=value;currentValue=roundValue(value);
  $("result").textContent=fmt(currentValue);
  $("exactResult").textContent=settings.showExact?"Chính xác: "+fmt(value,"full",settings.groupThousands):"";
  if(addHistory)saveHistory(expr,value);
}
function calculate(){
  try{const expr=$("expression").value;const v=evaluate(expr);showResult(expr,v);toast("Đã tính xong.");}
  catch(e){toast(e.message)}
}
function saveHistory(expr,value){
  let h=[];try{h=JSON.parse(localStorage.getItem("smartCalcHistory")||"[]")}catch{}
  h.unshift({expr,value,time:Date.now()});h=h.slice(0,100);localStorage.setItem("smartCalcHistory",JSON.stringify(h));renderHistory();
}
function renderHistory(){
  let h=[];try{h=JSON.parse(localStorage.getItem("smartCalcHistory")||"[]")}catch{}
  $("historyList").innerHTML=h.length?h.map((x,i)=>`<button class="history-item" data-history="${i}" style="text-align:left;width:100%"><div class="history-expr">${escapeHtml(x.expr||"(không có biểu thức)")}</div><div class="history-result">${fmt(roundValue(x.value))}</div><div class="history-time">${new Date(x.time).toLocaleString("vi-VN")}</div></button>`).join(""):'<p class="muted">Chưa có phép tính nào.</p>';
}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function applySettingsToUI(){
  $("roundDigits").value=settings.digits;$("roundMode").value=settings.mode;$("orderRounding").value=settings.orderRounding;
  $("voiceGender").value=settings.voiceGender;$("showExact").checked=settings.showExact;$("groupThousands").checked=settings.groupThousands;
  if(currentExact!==null){$("result").textContent=fmt(roundValue(currentExact));$("exactResult").textContent=settings.showExact?"Chính xác: "+fmt(currentExact,"full"):""}
}
function speak(text){
  if(!("speechSynthesis" in window)){toast("Trình duyệt này chưa hỗ trợ đọc văn bản.");return}
  speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang="vi-VN";
  const voices=speechSynthesis.getVoices().filter(v=>v.lang.toLowerCase().startsWith("vi"));
  if(voices.length){let chosen=voices[0];if(settings.voiceGender==="female")chosen=voices.find(v=>/female|woman|mai|linh|female/i.test(v.name))||voices[0];if(settings.voiceGender==="male")chosen=voices.find(v=>/male|man|nam|minh/i.test(v.name))||voices[0];u.voice=chosen}
  speechSynthesis.speak(u);
}
function numberToVietnamese(n){
  if(!Number.isFinite(n))return String(n);
  if(n===0)return "không";
  const units=["","nghìn","triệu","tỷ","nghìn tỷ","triệu tỷ"];
  const digit=["không","một","hai","ba","bốn","năm","sáu","bảy","tám","chín"];
  function group(x,full){let h=Math.floor(x/100),t=Math.floor(x%100/10),u=x%10,out=[];
    if(h)out.push(digit[h],"trăm");else if(full)out.push("không trăm");
    if(t>1){out.push(digit[t],"mươi");if(u===1)out.push("mốt");else if(u===5)out.push("lăm");else if(u)out.push(digit[u])}
    else if(t===1){out.push("mười");if(u===5)out.push("lăm");else if(u)out.push(digit[u])}
    else if(u){if(h||full)out.push("lẻ");out.push(u===5&&h? "năm":digit[u])}
    return out.join(" ");
  }
  let x=Math.floor(Math.abs(n)),parts=[],idx=0;
  while(x>0&&idx<units.length){let g=x%1000;if(g)parts.unshift(group(g,parts.length>0)+" "+units[idx]);x=Math.floor(x/1000);idx++}
  let result=parts.join(" ").trim();if(n<0)result="âm "+result;return result;
}
function speakResult(){if(currentValue===null){toast("Chưa có kết quả để đọc.");return}const v=numberToVietnamese(currentValue);speak("Kết quả là "+v)}
function wordsToNumber(text){
  const w=text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d")
    .replace(/[.,]/g," ").replace(/\b(mot|mốt)\b/g,"mot").replace(/\btu\b/g,"bon").split(/\s+/).filter(Boolean);
  const d={khong:0,mot:1,hai:2,ba:3,bon:4,tu:4,nam:5,lam:5,sau:6, bay:7,bay:7,tam:8,chin:9};
  const scales={nghin:1e3,trieu:1e6,ty:1e9};
  let total=0,group=0,num=0,has=false;
  for(let i=0;i<w.length;i++){
    const a=w[i];
    if(a in d){num=d[a];has=true;continue}
    if(a==="muoi"){group+=(num||1)*10;num=0;has=true;continue}
    if(a==="muoi"?false:false){}
    if(a==="tram"){group+=(num||0)*100;num=0;has=true;continue}
    if(a==="le"||a==="linh"||a==="muoi"){continue}
    if(a in scales){let base=group+num; if(base===0)base=1;total+=base*scales[a];group=0;num=0;has=true;continue}
    if(a==="am"||a==="duong")continue;
  }
  if(!has)return null;
  let value=total+group+num;
  if(w.includes("am"))value=-value;
  return value;
}
function spokenToExpression(raw){
  let s=raw.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d");
  s=s.replace(/\b(ket qua la|tinh|hay tinh|bang|la|cho toi|giup toi)\b/g," ").trim();
  const ops=[[/\b(chia cho|chia)\b/g," / "],[/\b(nhan voi|nhan|x)\b/g," * "],[/\b(cong voi|cong|cong them)\b/g," + "],[/\b(tru di|tru)\b/g," - "]];
  for(const [re,rep] of ops)s=s.replace(re,rep);
  s=s.replace(/\b(phay|phẩy)\b/g,".");
  // First attempt: convert each contiguous Vietnamese number phrase, retaining digits/operators.
  const tokens=s.split(/(\s*[+*/-]\s*|\s+)/).filter(Boolean),out=[];
  for(let i=0;i<tokens.length;){
    const t=tokens[i].trim();
    if(!t){i++;continue}
    if(/^[+*/-]$/.test(t)){out.push(t);i++;continue}
    if(/^\d+(?:[.,]\d+)?$/.test(t)){out.push(t.replace(",", "."));i++;continue}
    let phrase=[],j=i;
    while(j<tokens.length&&!/^[+*/-]$/.test(tokens[j].trim())&&!/^\d+(?:[.,]\d+)?$/.test(tokens[j].trim())){phrase.push(tokens[j].trim());j++}
    const val=wordsToNumber(phrase.join(" "));
    if(val===null){out.push(phrase.join(" "));}else out.push(String(val));
    i=j;
  }
  return out.join(" ").replace(/\s+/g," ").trim();
}
function setupVoice(){
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR){$("micBtn").disabled=true;$("voiceStatus").textContent="Nhận dạng giọng nói chưa được hỗ trợ trên trình duyệt này.";return}
  recognition=new SR();recognition.lang="vi-VN";recognition.continuous=true;recognition.interimResults=true;
  recognition.onstart=()=>{listening=true;$("micBtn").classList.add("listening");$("voiceStatus").textContent="Đang nghe… nói “bằng” để chốt phép tính."};
  recognition.onresult=e=>{
    let finalText="",interim="";
    for(let i=e.resultIndex;i<e.results.length;i++){const part=e.results[i][0].transcript;if(e.results[i].isFinal)finalText+=part+" ";else interim+=part}
    if(finalText){
      const raw=finalText.trim();const hasEquals=/\bbằng\b/i.test(raw);
      const expr=spokenToExpression(raw.replace(/\bbằng\b/ig,""));
      if(expr)$("expression").value=($("expression").value+" "+expr).trim();
      $("voiceStatus").textContent="Đã nhận: "+raw;
      if(hasEquals){stopVoice();calculate();speakResult()}
    }else if(interim)$("voiceStatus").textContent="Đang nghe: "+interim;
  };
  recognition.onerror=e=>{$("voiceStatus").textContent=e.error==="not-allowed"?"Bạn chưa cấp quyền micro.":"Lỗi nhận dạng giọng nói: "+e.error;stopVoice()};
  recognition.onend=()=>{if(listening){try{recognition.start()}catch{stopVoice()}}};
}
function startVoice(){if(!recognition)return;try{recognition.start()}catch{toast("Micro đang khởi động, vui lòng thử lại.")}}
function stopVoice(){listening=false;if(recognition)try{recognition.stop()}catch{}$("micBtn").classList.remove("listening");$("voiceStatus").textContent="Đã dừng nghe."}
function calcOrder(){
  const lines=$("orderLines").value.split(/\n/).map(x=>x.trim()).filter(Boolean);if(!lines.length){toast("Hãy nhập ít nhất một dòng.");return}
  let sumExact=0,sumShown=0,html="";
  lines.forEach((line,i)=>{
    const colon=line.indexOf(":");const label=colon>0?line.slice(0,colon).trim():`Dòng ${i+1}`;const expr=colon>0?line.slice(colon+1).trim():line;
    try{const v=evaluate(expr);sumExact+=v;const shown=settings.orderRounding==="each"?roundValue(v):v;sumShown+=shown;html+=`<div class="order-line"><span>${escapeHtml(label)}<br><small class="muted">${escapeHtml(expr)}</small></span><span>${fmt(roundValue(shown))}</span></div>`}
    catch(e){html+=`<div class="order-line"><span>${escapeHtml(label)}<br><small style="color:#b23c3c">${escapeHtml(e.message)}</small></span><span>—</span></div>`}
  });
  const total=settings.orderRounding==="each"?sumShown:sumExact;
  html+=`<div class="order-total"><span>TỔNG ĐƠN</span><span>${fmt(roundValue(total))}</span></div><div class="exact-result">Tổng chính xác trước làm tròn: ${fmt(sumExact,"full")}</div>`;
  $("orderOutput").innerHTML=html;
  saveHistory("Tổng đơn ("+lines.length+" dòng)",total);
}
function switchTab(name){document.querySelectorAll(".tab").forEach(b=>b.classList.toggle("active",b.dataset.tab===name));document.querySelectorAll(".panel").forEach(p=>p.classList.toggle("active",p.id===name))}
document.querySelectorAll(".tab").forEach(b=>b.addEventListener("click",()=>switchTab(b.dataset.tab)));
$("settingsOpen").addEventListener("click",()=>$("settingsDialog").showModal());
$("roundDigits").addEventListener("change",e=>{settings.digits=e.target.value;saveSettings();applySettingsToUI()});
$("roundMode").addEventListener("change",e=>{settings.mode=e.target.value;saveSettings();applySettingsToUI()});
$("orderRounding").addEventListener("change",e=>{settings.orderRounding=e.target.value;saveSettings()});
$("voiceGender").addEventListener("change",e=>{settings.voiceGender=e.target.value;saveSettings()});
$("showExact").addEventListener("change",e=>{settings.showExact=e.target.checked;saveSettings();applySettingsToUI()});
$("groupThousands").addEventListener("change",e=>{settings.groupThousands=e.target.checked;saveSettings();applySettingsToUI()});
$("resetSettings").addEventListener("click",()=>{settings={...DEFAULTS};saveSettings();applySettingsToUI();toast("Đã khôi phục cài đặt mặc định.")});
$("keypad").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;const a=b.dataset.action;if(a==="equals"){calculate();return}const input=$("expression");if(a==="back")input.value=input.value.slice(0,-1);else input.value+=b.dataset.value;input.focus()});
$("clearExpr").addEventListener("click",()=>{$("expression").value="";currentExact=currentValue=null;$("result").textContent="0";$("exactResult").textContent=""});
$("expression").addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();calculate()}});
$("copyResult").addEventListener("click",async()=>{if(currentValue===null){toast("Chưa có kết quả.");return}try{await navigator.clipboard.writeText(fmt(currentValue));toast("Đã sao chép kết quả.")}catch{toast("Không thể sao chép trên trình duyệt này.")}});
$("speakResult").addEventListener("click",speakResult);
$("micBtn").addEventListener("click",()=>listening?stopVoice():startVoice());
$("calcOrder").addEventListener("click",calcOrder);
$("clearOrder").addEventListener("click",()=>{$("orderLines").value="";$("orderOutput").innerHTML='<p class="muted">Kết quả từng dòng và tổng đơn sẽ hiển thị ở đây.</p>'});
$("clearHistory").addEventListener("click",()=>{if(confirm("Xóa toàn bộ lịch sử tính toán?")){localStorage.removeItem("smartCalcHistory");renderHistory()}});
$("historyList").addEventListener("click",e=>{const b=e.target.closest("[data-history]");if(!b)return;let h=JSON.parse(localStorage.getItem("smartCalcHistory")||"[]");const item=h[Number(b.dataset.history)];if(item){$("expression").value=item.expr;$("result").textContent=fmt(roundValue(item.value));currentExact=item.value;currentValue=roundValue(item.value);switchTab("calculator")}});
applySettingsToUI();renderHistory();setupVoice();
if("serviceWorker" in navigator && location.protocol!=="file:")window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
})();