(() => {
 const $=s=>document.querySelector(s);let veData=null;let selectedLabel='Belum ada elemen dipilih';
 const sections=[['work','Selected work'],['about','About'],['skills','Skills'],['journey','Journey'],['contact','Contact']],defaults=sections.map(x=>x[0]);
 const req=async(url,opts={})=>{const headers={...(opts.headers||{})};if(opts.body)headers['Content-Type']='application/json';const r=await fetch(url,{...opts,headers});const d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.error||`Request gagal (${r.status})`);return d;};
 function wait(){const a=$('#app-view');if(!a)return;const o=new MutationObserver(()=>{if(!a.classList.contains('hidden')){o.disconnect();mount();}});o.observe(a,{attributes:true,attributeFilter:['class']});if(!a.classList.contains('hidden')){o.disconnect();mount();}}
 function mount(){
  if($('#visual-editor-tab'))return;const side=$('.side'),app=$('#app-view');if(!side||!app)return;
  const tab=document.createElement('button');tab.id='visual-editor-tab';tab.className='tab visual-tab';tab.type='button';tab.textContent='✦  Visual Website Editor';side.insertBefore(tab,$('.side-bottom'));
  const panel=document.createElement('section');panel.id='visual-editor-panel';panel.className='panel visual-panel';
  panel.innerHTML=`<div class="ve-intro"><p class="eyebrow">DESIGN STUDIO / VISUAL CANVAS</p><h2>Atur tampilan website.</h2><p>Aktifkan mode tata letak, lalu geser elemen di preview. Tarik sudut kanan bawah elemen untuk mengubah ukuran.</p></div>
  <div class="ve-layout"><div>
   <div class="ve-card"><h3>Mode tata letak</h3><div class="ve-actions"><button class="ve-btn" id="ve-layout-toggle" type="button">Aktifkan drag & drop</button><button class="ve-btn secondary" id="ve-layout-reset" type="button">Reset posisi</button></div><p class="ve-help" id="ve-selected">Belum ada elemen dipilih.</p><p class="ve-help">Elemen yang bisa dipindahkan: logo, judul, subjudul, visual hero, dan bagian utama website.</p></div>
   <div class="ve-card"><h3>Identitas & hero</h3><div class="ve-grid">
    <div class="ve-field full"><label>Foto profil (URL)</label><input id="ve-avatar"></div><div class="ve-field full"><label>Upload foto profil</label><input id="ve-avatar-file" type="file" accept="image/png,image/jpeg,image/webp"></div>
    <div class="ve-field"><label>Judul baris pertama</label><input id="ve-title"></div><div class="ve-field"><label>Kata yang disorot</label><input id="ve-emphasis"></div><div class="ve-field full"><label>Kalimat pendukung</label><input id="ve-subtitle"></div>
   </div></div>
   <div class="ve-card"><h3>Warna, font & ukuran</h3><div class="ve-grid">
    <div class="ve-field"><label>Warna aksen</label><input id="ve-accent" type="color"></div><div class="ve-field"><label>Warna latar</label><input id="ve-bg" type="color"></div>
    <div class="ve-field"><label>Jenis font</label><select id="ve-font"><option>Manrope</option><option>Arial</option><option>Inter</option><option>Georgia</option><option>system-ui</option></select></div>
    <div class="ve-field"><label>Ukuran judul hero</label><input id="ve-scale" type="range" min="65" max="145" step="5"><output id="ve-scale-value">100%</output></div>
   </div><div class="ve-actions"><button class="ve-btn" id="ve-save" type="button">Simpan & terbitkan</button><button class="ve-btn secondary" id="ve-refresh" type="button">Refresh preview</button></div><p class="ve-help" id="ve-status">Memuat…</p></div>
   <div class="ve-card"><h3>Urutan & visibilitas bagian</h3><div id="ve-order" class="ve-order"></div></div>
  </div><div class="ve-preview"><div class="ve-preview-head"><span>LIVE VISUAL CANVAS</span><button class="ve-btn secondary" id="ve-open" type="button">Buka tab ↗</button></div><iframe id="ve-frame" title="Visual website canvas"></iframe></div></div>`;
  app.appendChild(panel);const frame=$('#ve-frame');frame.src='/';
  const activate=()=>{document.querySelectorAll('.tab').forEach(x=>x.classList.toggle('active',x===tab));document.querySelectorAll('.panel').forEach(x=>x.classList.remove('active-panel'));panel.classList.add('active-panel');if($('#page-title'))$('#page-title').textContent='Visual Website Editor';};
  tab.onclick=activate;$('#ve-open').onclick=()=>window.open('/','_blank','noopener');
  $('#ve-layout-toggle').onclick=()=>{layoutMode=!layoutMode;sendMode();$('#ve-layout-toggle').textContent=layoutMode?'Matikan mode tata letak':'Aktifkan drag & drop';};
  $('#ve-layout-reset').onclick=()=>{if(!confirm('Reset semua posisi dan ukuran elemen?'))return;veData.design.layout={};preview();$('#ve-status').textContent='Posisi direset. Klik Simpan & terbitkan.';};
  $('#ve-refresh').onclick=()=>{frame.src='/';frame.onload=()=>{preview();sendMode();};};
  $('#ve-save').onclick=save;$('#ve-scale').oninput=()=>{$('#ve-scale-value').textContent=$('#ve-scale').value+'%';preview();};
  ['ve-avatar','ve-title','ve-emphasis','ve-subtitle','ve-accent','ve-bg','ve-font'].forEach(id=>$('#'+id).addEventListener('input',preview));
  $('#ve-avatar-file').onchange=async e=>{const f=e.target.files?.[0];if(!f)return;try{$('#ve-status').textContent='Mengunggah foto…';const r=await fetch('/api/upload',{method:'POST',headers:{'Content-Type':'application/octet-stream','X-File-Type':f.type,'X-File-Name':encodeURIComponent(f.name)},body:f});const d=await r.json();if(!r.ok)throw Error(d.error||'Upload gagal');$('#ve-avatar').value=d.url;preview();$('#ve-status').textContent='Foto terunggah. Simpan untuk menerbitkan.';}catch(err){$('#ve-status').textContent=err.message;}};
  window.addEventListener('message',e=>{if(e.origin!==location.origin)return;if(e.data?.type==='portfolio-layout-change'){veData.design.layout=veData.design.layout||{};veData.design.layout[e.data.id]=e.data.layout;$('#ve-status').textContent='Posisi elemen berubah. Klik Simpan & terbitkan.';}if(e.data?.type==='portfolio-element-selected'){selectedLabel=e.data.label;$('#ve-selected').textContent='Dipilih: '+selectedLabel;}});
  let layoutMode=false;window.__veSetMode=()=>{frame.contentWindow?.postMessage({type:'portfolio-editor-mode',enabled:layoutMode},location.origin);};
  function sendMode(){window.__veSetMode();}
  frame.onload=()=>{preview();sendMode();};
  load();
  async function load(){try{veData=await req('/api/admin');veData.design=veData.design||{};fill();preview();$('#ve-status').textContent='Pengaturan berhasil dimuat.';}catch(err){$('#ve-status').textContent='Gagal memuat: '+err.message;}}
  function collect(){const d=veData.design||(veData.design={});d.avatarUrl=$('#ve-avatar').value.trim();d.heroTitle=$('#ve-title').value.trim();d.heroEmphasis=$('#ve-emphasis').value.trim();d.heroSubtitle=$('#ve-subtitle').value.trim();d.accent=$('#ve-accent').value;d.background=$('#ve-bg').value;d.font=$('#ve-font').value;d.heroScale=Number($('#ve-scale').value);d.sectionOrder=Array.from($('#ve-order').children).map(x=>x.dataset.id);d.hiddenSections=Array.from($('#ve-order').querySelectorAll('[data-visible]:not(:checked)')).map(x=>x.dataset.visible);return d;}
  function fill(){const d=veData.design;$('#ve-avatar').value=d.avatarUrl||veData.profile?.avatarUrl||'';$('#ve-title').value=d.heroTitle??'Ideas into';$('#ve-emphasis').value=d.heroEmphasis??'impact.';$('#ve-subtitle').value=d.heroSubtitle??veData.profile?.headline??'';$('#ve-accent').value=d.accent||veData.settings?.accent||'#b7f36b';$('#ve-bg').value=d.background||'#10120f';$('#ve-font').value=d.font||'Manrope';$('#ve-scale').value=d.heroScale||100;$('#ve-scale-value').textContent=$('#ve-scale').value+'%';renderOrder();}
  function renderOrder(){const d=veData.design,order=d.sectionOrder||defaults,hidden=d.hiddenSections||[];$('#ve-order').innerHTML=order.map((id,i)=>`<div class="ve-order-row" data-id="${id}"><label><input type="checkbox" data-visible="${id}" ${hidden.includes(id)?'':'checked'}><span>${sections.find(x=>x[0]===id)?.[1]||id}</span></label><button type="button" data-up="${i}" ${!i?'disabled':''}>↑</button><button type="button" data-down="${i}" ${i===order.length-1?'disabled':''}>↓</button></div>`).join('');$('#ve-order').querySelectorAll('[data-visible]').forEach(x=>x.onchange=preview);$('#ve-order').querySelectorAll('[data-up]').forEach(b=>b.onclick=()=>move(+b.dataset.up,-1));$('#ve-order').querySelectorAll('[data-down]').forEach(b=>b.onclick=()=>move(+b.dataset.down,1));}
  function move(i,delta){const d=collect(),j=i+delta;if(j<0||j>=d.sectionOrder.length)return;[d.sectionOrder[i],d.sectionOrder[j]]=[d.sectionOrder[j],d.sectionOrder[i]];renderOrder();preview();}
  function preview(){if(!veData)return;const d=collect();frame.contentWindow?.postMessage({type:'portfolio-preview',design:d},location.origin);$('#ve-status').textContent='Preview diperbarui. Belum disimpan.';}
  async function save(){try{collect();$('#ve-save').disabled=true;$('#ve-status').textContent='Menyimpan ke Supabase…';await req('/api/admin',{method:'PUT',body:JSON.stringify(veData)});$('#ve-status').textContent='Tersimpan di Supabase ✓';}catch(err){$('#ve-status').textContent='Gagal menyimpan: '+err.message;}finally{$('#ve-save').disabled=false;}}
 }
 wait();
})();