const K={items:'st_items',reports:'st_reports',logs:'st_history',theme:'st_theme',sound:'st_sound',page:'st_page',draft:'st_draft'};let items=JSON.parse(localStorage.getItem(K.items)||'[]'),reports=JSON.parse(localStorage.getItem(K.reports)||'[]'),logs=JSON.parse(localStorage.getItem(K.logs)||'[]');let editing=null,selectedPhoto='';
const $=id=>document.getElementById(id);const save=()=>{localStorage.setItem(K.items,JSON.stringify(items));localStorage.setItem(K.reports,JSON.stringify(reports));localStorage.setItem(K.logs,JSON.stringify(logs));render();if(window.STCloud?.role==='admin')window.STCloud.sync(items,reports,logs).catch(e=>setSyncStatus('Sync pending: '+e.message))};
// The uploaded video contained a short click event around 0.94–1.10s. That isolated event is used here so the sound starts immediately on the tap.
const clickAudio=new Audio('click.mp3');clickAudio.preload='auto';clickAudio.volume=.85;let sound=localStorage.getItem(K.sound)!=='off';function clickSound(){if(!sound)return;try{clickAudio.pause();clickAudio.currentTime=0;const p=clickAudio.play();if(p)p.catch(()=>{});}catch(e){}}
document.addEventListener('pointerdown',e=>{if(e.target.closest('button,.fileBtn'))clickSound()},{capture:true});
function nav(id){document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));if($(id))$(id).classList.add('active');localStorage.setItem(K.page,id);history.pushState({schooltrack:true,page:id},'',`#${id}`);window.scrollTo(0,0);render()}
// Recovery: remember the current SchoolTrack page so an accidental refresh/reopen does not reset the app.
function restorePage(){const id=localStorage.getItem(K.page)||'dashboard';if($(id))$(id).classList.add('active');else $('dashboard').classList.add('active')}
restorePage();
// Android/browser Back: first press returns to Dashboard; a second press is still intercepted.
function keepAppOpen(){history.pushState({schooltrack:true},'',location.pathname+location.search+'#schooltrack')}keepAppOpen();window.addEventListener('popstate',()=>{const active=document.querySelector('.page.active');if(active&&active.id!=='dashboard'){nav('dashboard')}else{keepAppOpen();$('stockText').textContent='You are still in SchoolTrack';setTimeout(render,1600)}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-go]');if(b)nav(b.dataset.go)});
function applyTheme(){const dark=localStorage.getItem(K.theme)==='dark';document.body.classList.toggle('dark',dark);$('themeBtn').textContent=dark?'☀️':'🌙'}$('themeBtn').onclick=()=>{localStorage.setItem(K.theme,document.body.classList.contains('dark')?'light':'dark');applyTheme()};applyTheme();function toggleSound(){sound=!sound;localStorage.setItem(K.sound,sound?'on':'off');$('soundBtn').textContent=sound?'🔊':'🔇';$('soundQuick').textContent=sound?'🔊 Sound On/Off':'🔇 Sound On/Off'}$('soundBtn').onclick=toggleSound;$('soundQuick').onclick=toggleSound;$('backupQuick').onclick=()=>$('backup').click();$('soundBtn').textContent=sound?'🔊':'🔇';
['itemId','itemName','category','quantity','condition','location','responsible','remarks','lowThreshold'].forEach(id=>$(id).addEventListener('input',()=>{localStorage.setItem(K.draft,JSON.stringify(Object.fromEntries(['itemId','itemName','category','quantity','condition','location','responsible','remarks','lowThreshold'].map(k=>[k,$(k).value]))))}));
function restoreDraft(){try{const d=JSON.parse(localStorage.getItem(K.draft)||'null');if(!d)return;Object.entries(d).forEach(([k,v])=>{if($(k)&&!$(k).value)$(k).value=v})}catch(e){}}
restoreDraft();
$('itemPhoto').onchange=e=>{const f=e.target.files?.[0];if(!f)return;if(!f.type.startsWith('image/')){alert('Please choose an image file.');return}const rd=new FileReader();rd.onload=()=>{const img=new Image();img.onload=()=>{const scale=Math.min(1,700/Math.max(img.width,img.height));const c=document.createElement('canvas');c.width=Math.round(img.width*scale);c.height=Math.round(img.height*scale);c.getContext('2d').drawImage(img,0,0,c.width,c.height);selectedPhoto=c.toDataURL('image/jpeg',.76);$('itemPhotoPreview').src=selectedPhoto;$('itemPhotoPreview').hidden=false};img.onerror=()=>alert('Could not read that image. Please choose another.');img.src=String(rd.result||'')};rd.readAsDataURL(f)};
$('itemForm').onsubmit=e=>{e.preventDefault();const id=$('itemId').value.trim();let q=Math.max(1,+$('quantity').value||1);if(!editing&&items.some(x=>x.id===id)){alert('Item ID already exists.');return}if(editing){const x=items.find(x=>x.id===editing);Object.assign(x,{name:$('itemName').value,category:$('category').value,qty:q,condition:$('condition').value,location:$('location').value,responsible:$('responsible').value,remarks:$('remarks').value,photo:selectedPhoto||x.photo||''});logs.unshift(`Edited ${x.name}`)}else{const x={id,name:$('itemName').value,category:$('category').value,qty:q,available:q,borrowed:0,repair:0,missing:0,condition:$('condition').value,location:$('location').value,responsible:$('responsible').value,remarks:$('remarks').value,photo:selectedPhoto};items.push(x);logs.unshift(`Added ${x.name}`)}editing=null;selectedPhoto='';$('itemPhotoPreview').hidden=true;$('itemPhotoPreview').removeAttribute('src');e.target.reset();$('itemId').disabled=false;localStorage.removeItem(K.draft);$('formTitle').textContent='➕ Add Item';save();nav('inventory')};
function fill(x){editing=x.id;selectedPhoto=x.photo||'';$('itemPhotoPreview').src=selectedPhoto;$('itemPhotoPreview').hidden=!selectedPhoto;$('formTitle').textContent='✏️ Edit Item';$('itemId').value=x.id;$('itemId').disabled=true;[['itemName','name'],['category','category'],['quantity','qty'],['condition','condition'],['location','location'],['responsible','responsible'],['remarks','remarks']].forEach(([a,b])=>$(a).value=x[b]);nav('add')}
function act(id,type){const x=items.find(x=>x.id===id);if(!x)return;if(type==='borrow'&&x.available>0){x.available--;x.borrowed++;logs.unshift(`Borrowed ${x.name}`)}else if(type==='return'&&x.borrowed>0){x.borrowed--;x.available++;logs.unshift(`Returned ${x.name}`)}else if(type==='repair'&&x.available>0){x.available--;x.repair++;logs.unshift(`Sent ${x.name} to repair`)}else if(type==='complete'&&x.repair>0){x.repair--;x.available++;logs.unshift(`Completed repair: ${x.name}`)}else if(type==='missing'&&x.available>0){x.available--;x.missing++;logs.unshift(`Marked missing: ${x.name}`)}else if(type==='found'&&x.missing>0){x.missing--;x.available++;logs.unshift(`Found: ${x.name}`)}else if(type==='delete'){if(confirm('Delete this item?')){items=items.filter(i=>i.id!==id);logs.unshift(`Deleted ${x.name}`)}}else{alert('That action is not available right now.')}save()}
function itemPicture(name,category){
 const n=(name+' '+category).toLowerCase();
 let shape='';
 if(/chair|seat/.test(n)) shape='<path d="M35 18h30v29H35zM30 50h40l-4 9H34zM38 59l-5 23M62 59l5 23M35 24h-8v25M65 24h8v25" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>';
 else if(/table|desk/.test(n)) shape='<path d="M18 30h64v10H18zM25 40l-5 42M75 40l5 42" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>';
 else if(/computer|monitor|tv|screen|projector/.test(n)) shape='<rect x="20" y="16" width="60" height="43" rx="5" fill="none" stroke="currentColor" stroke-width="5"/><path d="M50 59v13M36 75h28" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>';
 else if(/fan/.test(n)) shape='<circle cx="50" cy="38" r="28" fill="none" stroke="currentColor" stroke-width="4"/><circle cx="50" cy="38" r="5" fill="currentColor"/><path d="M50 33c-3-25 18-21 17-10-1 7-9 10-17 15M55 40c25-3 21 18 10 17-7-1-10-9-15-17M47 43c3 25-18 21-17 10 1-7 9-10 17-15M45 35c-25 3-21-18-10-17 7 1 10 9 15 17M50 66v15m-15 0h30" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>';
 else if(/keyboard/.test(n)) shape='<rect x="13" y="29" width="74" height="38" rx="6" fill="none" stroke="currentColor" stroke-width="5"/><path d="M23 40h7m5 0h7m5 0h7m5 0h7m5 0h7M23 51h7m5 0h7m5 0h7m5 0h7m5 0h7M38 59h24" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>';
 else if(/mouse/.test(n)) shape='<path d="M50 15c-15 0-24 11-24 26v18c0 15 9 24 24 24s24-9 24-24V41c0-15-9-26-24-26zM50 16v25m-24 0h48" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>';
 else shape='<rect x="22" y="20" width="56" height="60" rx="9" fill="none" stroke="currentColor" stroke-width="5"/><path d="M34 37h32M34 49h32M34 61h20" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>';
 return `<svg viewBox="0 0 100 100" aria-hidden="true">${shape}</svg>`;
}
function renderCatalog(){
 const q=($('search')?.value||'').toLowerCase();
 const cats=[...new Set(items.map(x=>x.category||'Uncategorized'))].sort();
 const filter=$('catalogCategory');
 if(filter){const prior=filter.value;filter.innerHTML='<option value="">All categories</option>'+cats.map(c=>`<option value="${escapeHTML(c)}">${escapeHTML(c)}</option>`).join('');filter.value=cats.includes(prior)?prior:'';}
 const selected=filter?.value||'';
 const groups=new Map();
 items.filter(x=>(!selected||(x.category||'Uncategorized')===selected)&&[x.name,x.category,x.location].join(' ').toLowerCase().includes(q)).forEach(x=>{
  const key=(x.category||'Uncategorized')+'::'+x.name; if(!groups.has(key))groups.set(key,{name:x.name,category:x.category||'Uncategorized',rows:[]});groups.get(key).rows.push(x);
 });
 const cards=[...groups.values()].map(g=>{const sum=k=>g.rows.reduce((t,x)=>t+(Number(x[k])||0),0);const total=sum('qty'),available=sum('available'),borrowed=sum('borrowed'),repair=sum('repair'),missing=sum('missing');const cond=[...new Set(g.rows.map(x=>x.condition).filter(Boolean))].join(', ')||'Not specified';
 const photo=g.rows.find(x=>x.photo)?.photo;const art=photo&&photo.startsWith('data:image/')?`<img src="${photo}" alt="${escapeHTML(g.name)}">`:itemPicture(g.name,g.category);return `<details class="visualCard"><summary><div class="visualArt">${art}</div><div class="visualInfo"><span class="tag">${escapeHTML(g.category)}</span><strong>${escapeHTML(g.name)}</strong><span class="availabilityCount">${available} <small>available</small></span><span class="visualTotal">${total} total units</span></div><span class="cardChevron">⌄</span></summary><div class="visualBreakdown"><div><b>${total}</b><small>Total</small></div><div><b>${available}</b><small>Available</small></div><div><b>${borrowed}</b><small>Borrowed</small></div><div><b>${repair}</b><small>Repair</small></div><div><b>${missing}</b><small>Missing</small></div></div><p class="visualCondition">Condition: ${escapeHTML(cond)}</p>${g.rows.map(x=>`<div class="visualRecord"><span>${escapeHTML(x.id)} · ${escapeHTML(x.location||'No location')}</span><b>${Number(x.available)||0}/${Number(x.qty)||0}</b></div>`).join('')}</details>`;
 }).join('');
 $('visualCatalog').innerHTML=cards||'<div class="empty">No matching items yet. Admin can add inventory to build the visual catalog.</div>';
}
function render(){let total=items.reduce((s,x)=>s+(Number(x.qty)||0),0),a=items.reduce((s,x)=>s+(Number(x.available)||0),0),b=items.reduce((s,x)=>s+(Number(x.borrowed)||0),0),r=items.reduce((s,x)=>s+(Number(x.repair)||0),0),m=items.reduce((s,x)=>s+(Number(x.missing)||0),0);$('total').textContent=total;$('available').textContent=a;$('borrowed').textContent=b;$('repair').textContent=r;$('missing').textContent=m;$('stockText').textContent=total===0?'Out of stock':a===0?'Out of stock':a<=Math.max(1,Number($('lowThreshold')?.value)||5)?'Low stocks':'In stocks';let q=($('search').value||'').toLowerCase();let list=items.filter(x=>[x.id,x.name,x.category,x.location,x.responsible].join(' ').toLowerCase().includes(q));$('inventoryList').innerHTML=list.length?list.map(x=>`<div class="item"><div class="itemTop"><div><div class="itemName">${escapeHTML(x.name)}</div><span class="tag">${escapeHTML(x.category)}</span></div><b>${x.available}/${x.qty}</b></div><div class="meta">ID: ${escapeHTML(x.id)} · ${escapeHTML(x.condition)}<br>📍 ${escapeHTML(x.location)} · 👤 ${escapeHTML(x.responsible)}</div><div class="actions"><button onclick="act('${String(x.id).replaceAll("'","\\'")}','borrow')">Borrow</button><button onclick="act('${String(x.id).replaceAll("'","\\'")}','return')">Return</button><button onclick="act('${String(x.id).replaceAll("'","\\'")}','repair')">Repair</button><button onclick="act('${String(x.id).replaceAll("'","\\'")}','complete')">Complete</button><button onclick="act('${String(x.id).replaceAll("'","\\'")}','missing')">Missing</button><button onclick="act('${String(x.id).replaceAll("'","\\'")}','found')">Found</button><button onclick="fill(items.find(i=>i.id==='${String(x.id).replaceAll("'","\\'")}'))">Edit</button><button onclick="act('${String(x.id).replaceAll("'","\\'")}','delete')">Delete</button></div></div>`).join(''):'<div class="empty">No inventory records yet.</div>';renderCatalog();renderReports();renderHistory()}
function renderReports(){$('reportsList').innerHTML=reports.length?reports.map((r,i)=>`<div class="report"><strong>${r.item}</strong><div>${r.problem}</div><small>${r.status} · ${r.date}</small><div class="actions"><button onclick="reportStatus(${i},'Pending')">Pending</button><button onclick="reportStatus(${i},'Under Review')">Under Review</button><button onclick="reportStatus(${i},'Resolved')">Resolved</button></div></div>`).join(''):'<div class="empty">No reports yet.</div>'}function reportStatus(i,s){reports[i].status=s;logs.unshift(`Report ${s}: ${reports[i].item}`);save()}$('newReport').onclick=()=>{const item=prompt('Item name?');if(!item)return;const problem=prompt('Problem?');if(!problem)return;reports.unshift({item,problem,status:'Pending',date:new Date().toLocaleDateString()});save()};
function renderHistory(){$('historyList').innerHTML=logs.slice(0,80).map(x=>`<div class="history"><small>${x}</small></div>`).join('')||'<div class="empty">No transactions yet.</div>'}$('search').oninput=render;$('catalogCategory').onchange=renderCatalog;$('backup').onclick=()=>{const stamp=new Date().toISOString();const payload={app:'SchoolTrack EAPIHS',version:1,backupCreatedAt:stamp,items,reports,history:logs,settings:{theme:localStorage.getItem(K.theme)||'light',sound:localStorage.getItem(K.sound)||'on',lowThreshold:Number($('lowThreshold')?.value)||5}};const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'});const a=document.createElement('a');const url=URL.createObjectURL(blob);a.href=url;a.download='SchoolTrack-EAPIHS-Backup-'+stamp.slice(0,10)+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)};$('restore').onchange=e=>{const f=e.target.files[0];if(!f)return;if(!confirm('Restore this backup? Current inventory, reports, and history will be replaced by the backup. Make a backup of current data first if you need it.')){e.target.value='';return}const rd=new FileReader();rd.onload=()=>{try{const d=JSON.parse(rd.result);if(!d||!Array.isArray(d.items)||!Array.isArray(d.reports)||!Array.isArray(d.history))throw new Error('Backup structure is incomplete');items=d.items;reports=d.reports;logs=d.history;if(d.settings){localStorage.setItem(K.theme,d.settings.theme==='dark'?'dark':'light');localStorage.setItem(K.sound,d.settings.sound==='off'?'off':'on');if($('lowThreshold')&&d.settings.lowThreshold)$('lowThreshold').value=d.settings.lowThreshold;applyTheme();sound=localStorage.getItem(K.sound)!=='off';$('soundBtn').textContent=sound?'🔊':'🔇'}save();alert('Backup restored successfully.')}catch{alert('Invalid or incomplete SchoolTrack backup. Your current data was not restored.')}finally{e.target.value=''}};rd.readAsText(f)};$('csv').onclick=()=>{const rows=[['ID','Name','Category','Quantity','Available','Borrowed','Repair','Missing','Condition','Location','Responsible']].concat(items.map(x=>[x.id,x.name,x.category,x.qty,x.available,x.borrowed,x.repair,x.missing,x.condition,x.location,x.responsible]));const csv=rows.map(r=>r.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='SchoolTrack-Inventory.csv';a.click()};$('clear').onclick=()=>{if(confirm('Clear all SchoolTrack data?')){items=[];reports=[];logs=[];save()}};render();

// --- Firebase access, guest requests, and shared inventory ---
let schoolRole='guest';
function setSyncStatus(s){const el=$('syncLabel');if(el)el.textContent=s}
function setRoleUI(){
  document.body.classList.toggle('guestMode',schoolRole!=='admin');
  $('accessGate').hidden=true;$('roleBar').hidden=false;
  $('roleLabel').textContent=schoolRole==='admin'?'Admin mode':'Guest mode';
  $('adminRequestsWrap').hidden=schoolRole!=='admin';
  if(schoolRole!=='admin'){$('add').classList.remove('active');if(document.querySelector('.page.active')?.id==='add')nav('dashboard')}
  renderRequests().catch(e=>setSyncStatus('Requests unavailable'));
}
async function renderRequests(){
  if(!window.STCloud?.session)return;
  const rows=await window.STCloud.refreshRequests();
  const mine=$('myRequestsList'), all=$('adminRequestsList');if($('requestsCount'))$('requestsCount').textContent=rows.length;
  const card=r=>`<div class="requestCard"><strong>${escapeHTML(r.item_name)}</strong> · Qty ${r.quantity}<div>${escapeHTML(r.purpose)}</div><small>By ${escapeHTML(r.requester_name)} · ${new Date(r.created_at).toLocaleString()}</small><div class="requestStatus">${escapeHTML(r.status)}</div></div>`;
  mine.innerHTML=rows.length?rows.map(card).join(''):'<div class="empty">No requests submitted yet.</div>';
  if(schoolRole==='admin'){
    const allRows=await window.STCloud.refreshRequests();
    all.innerHTML=allRows.length?allRows.map(r=>`<div class="requestCard"><strong>${escapeHTML(r.item_name)}</strong> · Qty ${r.quantity}<div>${escapeHTML(r.purpose)}</div><small>By ${escapeHTML(r.requester_name)}</small><div class="requestStatus">${escapeHTML(r.status)}</div><div class="actions"><button onclick="changeRequest('${r.id}','Under Review')">Under Review</button><button onclick="changeRequest('${r.id}','Approved')">Approve</button><button onclick="changeRequest('${r.id}','Rejected')">Reject</button><button onclick="changeRequest('${r.id}','Completed')">Completed</button></div></div>`).join(''):'<div class="empty">No item requests yet.</div>';
  }
}
function escapeHTML(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
window.changeRequest=async(id,s)=>{try{await window.STCloud.updateRequest(id,s);await renderRequests()}catch(e){alert(e.message)}};
$('showAdminLogin').onclick=()=>{$('adminLoginBox').hidden=!$('adminLoginBox').hidden};
$('guestEnter').onclick=async()=>{const btn=$('guestEnter');btn.disabled=true;btn.textContent='Opening Guest Mode…';try{await window.STCloudReady;await window.STCloud.guest();schoolRole='guest';setRoleUI();nav('dashboard');render();setSyncStatus('Guest mode · loading shared inventory…');try{const cloud=await window.STCloud.loadAll();if(cloud){items=cloud.items||[];reports=cloud.reports||[];logs=cloud.logs||[];localStorage.setItem(K.items,JSON.stringify(items));localStorage.setItem(K.reports,JSON.stringify(reports));localStorage.setItem(K.logs,JSON.stringify(logs));render();}setSyncStatus('Guest · shared inventory loaded');}catch(loadError){setSyncStatus('Guest mode · shared data unavailable; check Supabase table policies');$('authMessage').textContent='Guest mode is open, but shared inventory could not load: '+loadError.message;}}catch(e){$('authMessage').textContent='Guest access could not start. Check Supabase Anonymous Sign-Ins and internet: '+(e.message||e);setSyncStatus('Guest sign-in failed');}finally{btn.disabled=false;btn.textContent='Continue as Guest'}};
$('adminLogin').onclick=async()=>{try{setSyncStatus('Signing in…');await window.STCloud.admin($('adminEmail').value.trim(),$('adminPassword').value);schoolRole='admin';const cloud=await window.STCloud.loadAll();if(cloud){if(cloud.items.length)items=cloud.items;if(cloud.reports.length)reports=cloud.reports;if(cloud.logs.length)logs=cloud.logs;}setRoleUI();render();await window.STCloud.sync(items,reports,logs);setSyncStatus('Admin · synced')}catch(e){$('authMessage').textContent=e.message;setSyncStatus('Sign-in failed')}};
$('switchAccount').onclick=async()=>{if(!confirm('Sign out and return to the access screen?'))return;await window.STCloud.signout();schoolRole='guest';$('roleBar').hidden=true;$('accessGate').hidden=false;document.body.classList.remove('guestMode')};
$('requestForm').onsubmit=async e=>{e.preventDefault();try{await window.STCloud.submitRequest({item:$('requestItem').value.trim(),quantity:Number($('requestQty').value),purpose:$('requestPurpose').value.trim(),requester:$('requesterName').value.trim()});e.target.reset();await renderRequests();alert('Request submitted.')}catch(err){alert('Request not sent: '+err.message)}};
(async()=>{
 try{
  await window.STCloudReady;
  await window.STCloud.init();
  if(window.STCloud.session){
   schoolRole=window.STCloud.role;
   const cloud=await window.STCloud.loadAll();
   if(cloud){items=cloud.items||[];reports=cloud.reports||[];logs=cloud.logs||[];localStorage.setItem(K.items,JSON.stringify(items));localStorage.setItem(K.reports,JSON.stringify(reports));localStorage.setItem(K.logs,JSON.stringify(logs));}
   setRoleUI();render();setSyncStatus('Connected · '+schoolRole);
  }else{$('accessGate').hidden=false;$('roleBar').hidden=true;setSyncStatus('Choose Guest or Admin');}
 }catch(e){$('accessGate').hidden=false;$('roleBar').hidden=true;$('authMessage').textContent='Supabase setup needed: '+(e.message||e);setSyncStatus('Not connected');}
})();

window.act=act; window.fill=fill; window.reportStatus=reportStatus;


// --- Built-in QR scanner (Chrome/Android BarcodeDetector API) ---
let qrStream=null, qrTimer=null, qrDetector=null, qrBusy=false;
function stopQRScanner(){
 if(qrTimer){clearInterval(qrTimer);qrTimer=null;}
 if(qrStream){qrStream.getTracks().forEach(t=>t.stop());qrStream=null;}
 const video=$('qrVideo');if(video){video.pause();video.srcObject=null;video.hidden=true;}
 if($('startScanner'))$('startScanner').disabled=false;
 if($('stopScanner'))$('stopScanner').disabled=true;
}
function showScannedItem(raw){
 let id=String(raw||'').trim();
 try{const parsed=JSON.parse(id);if(parsed&&typeof parsed==='object')id=String(parsed.id||parsed.itemId||'').trim();}catch(e){}
 id=id.replace(/^SCHOOLTRACK[-:]?/i,'').trim();
 const x=items.find(item=>String(item.id).toLowerCase()===id.toLowerCase());
 const box=$('scanResult');
 if(!id){box.textContent='This QR code does not contain a SchoolTrack item ID.';return;}
 if(!x){box.textContent=`QR read successfully. Item ID: ${id}. No matching item was found in the inventory on this device. Connect/sync the shared inventory or check the item ID.`;return;}
 box.innerHTML=`<strong>${escapeHTML(x.name)}</strong><br>Item ID: ${escapeHTML(x.id)}<br>Category: ${escapeHTML(x.category||'—')}<br>Total quantity: ${Number(x.qty)||0}<br><strong>Available: ${Number(x.available)||0}</strong><br>Borrowed: ${Number(x.borrowed)||0}<br>Under repair: ${Number(x.repair)||0}<br>Missing: ${Number(x.missing)||0}<br>Condition: ${escapeHTML(x.condition||'—')}<br>Location: ${escapeHTML(x.location||'—')}`;
 stopQRScanner();$('scanStatus').textContent='QR code read successfully.';
}
$('findScannedItem').onclick=()=>showScannedItem($('manualScanId').value);
$('manualScanId').addEventListener('keydown',e=>{if(e.key==='Enter')showScannedItem(e.target.value)});
$('startScanner').onclick=async()=>{
 const status=$('scanStatus');
 if(!('mediaDevices' in navigator)||!navigator.mediaDevices.getUserMedia){status.textContent='Camera access is unavailable in this browser. Open SchoolTrack using HTTPS in Chrome, or enter the item ID manually.';return;}
 if(!('BarcodeDetector' in window)){status.textContent='This browser does not support built-in QR detection. Try the latest Chrome on Android, or enter the item ID manually.';return;}
 try{
  qrDetector=new BarcodeDetector({formats:['qr_code']});
  qrStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});
  const video=$('qrVideo');video.srcObject=qrStream;video.hidden=false;await video.play();
  $('startScanner').disabled=true;$('stopScanner').disabled=false;status.textContent='Point your camera at a SchoolTrack item QR code.';
  qrTimer=setInterval(async()=>{if(qrBusy||!qrStream||video.readyState<2)return;qrBusy=true;try{const codes=await qrDetector.detect(video);if(codes.length&&codes[0].rawValue)showScannedItem(codes[0].rawValue);}catch(err){status.textContent='Could not read the QR code. Hold the camera steady and try again.';}finally{qrBusy=false;}},350);
 }catch(err){stopQRScanner();status.textContent=err.name==='NotAllowedError'?'Camera permission was denied. Allow camera access in your browser settings.':'Could not start the camera. Use HTTPS and allow camera access.';}
};
$('stopScanner').onclick=()=>{stopQRScanner();$('scanStatus').textContent='Camera stopped.'};
