(() => {
  const $ = s => document.querySelector(s);
  let veData = null;
  const sectionNames = [
    ['work','Selected work'],['about','About'],['skills','Skills'],['journey','Journey'],['contact','Contact']
  ];
  const waitForAdmin = () => {
    const app = $('#app-view');
    if (!app) return;
    const observer = new MutationObserver(() => {
      if (!app.classList.contains('hidden')) {
        observer.disconnect();
        mountEditor();
      }
    });
    observer.observe(app, {attributes:true, attributeFilter:['class']});
    if (!app.classList.contains('hidden')) { observer.disconnect(); mountEditor(); }
  };
  async function request(url, opts={}) {
    const r = await fetch(url, {...opts, headers:{...(opts.headers||{}),'Content-Type':opts.body instanceof Blob?'application/octet-stream':'application/json'}});
    const d = await r.json().catch(()=>({}));
    if (!r.ok) throw Error(d.error || `Request gagal (${r.status})`);
    return d;
  }
  function mountEditor() {
    if ($('#visual-editor-tab')) return;
    const side = $('.side');
    const tab = document.createElement('button');
    tab.id='visual-editor-tab'; tab.className='tab visual-tab'; tab.type='button';
    tab.textContent='✦  Visual Website Editor';
    side.insertBefore(tab, $('.side-bottom'));
    const app = $('#app-view');
    const panel = document.createElement('section');
    panel.id='visual-editor-panel'; panel.className='panel visual-panel';
    panel.innerHTML = `
      <div class="ve-intro"><p class="eyebrow">DESIGN STUDIO / LIVE SETTINGS</p><h2>Edit tampilan website kamu.</h2><p>Atur identitas, teks, warna, ukuran hero, dan urutan bagian. Simpan ke cloud untuk menerbitkan perubahan.</p></div>
      <div class="ve-layout">
        <div>
          <div class="ve-card"><h3>Identitas & hero</h3><div class="ve-grid">
            <div class="ve-field full"><label>Foto profil (URL)</label><input id="ve-avatar" placeholder="URL foto profil"></div>
            <div class="ve-field full"><label>Upload foto profil</label><div class="ve-upload"><input id="ve-avatar-file" type="file" accept="image/png,image/jpeg,image/webp,image/gif"></div><p class="ve-help">Foto akan disimpan di Supabase Storage.</p></div>
            <div class="ve-field"><label>Judul baris pertama</label><input id="ve-title" maxlength="45"></div>
            <div class="ve-field"><label>Kata yang disorot</label><input id="ve-emphasis" maxlength="35"></div>
            <div class="ve-field full"><label>Kalimat pendukung</label><input id="ve-subtitle" maxlength="180"></div>
          </div></div>
          <div class="ve-card"><h3>Warna, font & ukuran</h3><div class="ve-grid">
            <div class="ve-field"><label>Warna aksen</label><input id="ve-accent" type="color"></div>
            <div class="ve-field"><label>Warna latar</label><input id="ve-bg" type="color"></div>
            <div class="ve-field"><label>Jenis font</label><select id="ve-font"><option value="Manrope">Manrope</option><option value="Arial">Arial</option><option value="Inter">Inter</option><option value="Georgia">Georgia</option><option value="system-ui">System UI</option></select></div>
            <div class="ve-field"><label>Ukuran judul hero</label><input id="ve-scale" type="range" min="65" max="145" step="5"></div>
          </div><div class="ve-actions"><button class="ve-btn" id="ve-save">Simpan & terbitkan</button><button class="ve-btn secondary" id="ve-refresh">Refresh preview</button><button class="ve-btn secondary" id="ve-reset">Reset pengaturan desain</button></div><p class="ve-help" id="ve-status">Perubahan belum disimpan.</p></div>
          <div class="ve-card"><h3>Urutan & visibilitas bagian</h3><div class="ve-order" id="ve-order"></div><p class="ve-help">Gunakan tombol panah untuk mengubah urutan. Hilangkan centang untuk menyembunyikan bagian.</p></div>
        </div>
        <div class="ve-preview"><div class="ve-preview-head"><span>LIVE WEBSITE PREVIEW</span><button class="ve-btn secondary" id="ve-open">Buka tab baru ↗</button></div><iframe id="ve-frame" title="Preview portfolio"></iframe></div>
      </div>`;
    app.appendChild(panel);
    const activate = () => {
      document.querySelectorAll('.tab').forEach(b=>b.classList.toggle('active',b===tab));
      document.querySelectorAll('.panel').forEach(p=>p.classList.remove('active-panel'));
      panel.classList.add('active-panel'); $('#page-title').textContent='Visual Website Editor';
    };
    tab.addEventListener('click', activate);
    const frame = $('#ve-frame'); frame.src='/';
    $('#ve-open').onclick=()=>window.open('/','_blank','noopener');
    $('#ve-refresh').onclick=()=>{frame.src='/'; $('#ve-status').textContent='Preview diperbarui.';};
    $('#ve-avatar-file').addEventListener('change', async e=>{
      const f=e.target.files[0]; if(!f)return;
      try { $('#ve-status').textContent='Mengunggah foto…'; const url=await upload(f); $('#ve-avatar').value=url; $('#ve-status').textContent='Foto berhasil diunggah. Klik Simpan & terbitkan.'; }
      catch(err){$('#ve-status').textContent=err.message;}
    });
    $('#ve-save').onclick=saveDesign;
    $('#ve-reset').onclick=()=>{if(!confirm('Kembalikan pengaturan desain ke tampilan awal? Konten karya tidak akan dihapus.'))return;veData.design={};fill();$('#ve-status').textContent='Pengaturan awal dimuat. Klik Simpan & terbitkan untuk menerapkan.';};
    loadDesign();
  }
  async function upload(file){
    const r=await fetch('/api/upload',{method:'POST',headers:{'Content-Type':'application/octet-stream','X-File-Type':file.type,'X-File-Name':encodeURIComponent(file.name)},body:file});
    const d=await r.json().catch(()=>({})); if(!r.ok)throw Error(d.error||'Upload gagal'); return d.url;
  }
  async function loadDesign(){
    try{veData=await request('/api/admin');veData.design=veData.design||{};fill();}
    catch(e){$('#ve-status').textContent='Gagal memuat pengaturan: '+e.message;}
  }
  function fill(){
    const d=veData.design||{};
    $('#ve-avatar').value=d.avatarUrl||veData.profile?.avatarUrl||'';
    $('#ve-title').value=d.heroTitle||'Ideas into';
    $('#ve-emphasis').value=d.heroEmphasis||'impact.';
    $('#ve-subtitle').value=d.heroSubtitle||veData.profile?.headline||'';
    $('#ve-accent').value=d.accent||veData.settings?.accent||'#b7f36b';
    $('#ve-bg').value=d.background||'#10120f';
    $('#ve-font').value=d.font||'Manrope';
    $('#ve-scale').value=d.heroScale||100;
    renderOrder();
  }
  function renderOrder(){
    const d=veData.design||{}; const order=d.sectionOrder||sectionNames.map(x=>x[0]); const hidden=d.hiddenSections||[];
    $('#ve-order').innerHTML=order.map((id,i)=>{const name=sectionNames.find(x=>x[0]===id)?.[1]||id;return `<div class="ve-order-row" data-id="${id}"><label><input type="checkbox" ${hidden.includes(id)?'':'checked'} data-visible="${id}"><span>${name}</span></label><button type="button" data-up="${i}" ${i===0?'disabled':''}>↑</button><button type="button" data-down="${i}" ${i===order.length-1?'disabled':''}>↓</button></div>`}).join('');
    $('#ve-order').querySelectorAll('[data-up]').forEach(b=>b.onclick=()=>move(+b.dataset.up,-1));
    $('#ve-order').querySelectorAll('[data-down]').forEach(b=>b.onclick=()=>move(+b.dataset.down,1));
  }
  function move(i,delta){const d=veData.design;const order=d.sectionOrder||sectionNames.map(x=>x[0]);const j=i+delta;if(j<0||j>=order.length)return;[order[i],order[j]]=[order[j],order[i]];d.sectionOrder=order;renderOrder();}
  async function saveDesign(){
    try{
      const d=veData.design||(veData.design={});
      d.avatarUrl=$('#ve-avatar').value.trim();d.heroTitle=$('#ve-title').value.trim();d.heroEmphasis=$('#ve-emphasis').value.trim();d.heroSubtitle=$('#ve-subtitle').value.trim();
      d.accent=$('#ve-accent').value;d.background=$('#ve-bg').value;d.font=$('#ve-font').value;d.heroScale=Number($('#ve-scale').value);
      d.sectionOrder=Array.from($('#ve-order').children).map(x=>x.dataset.id);
      d.hiddenSections=Array.from($('#ve-order').querySelectorAll('[data-visible]:not(:checked)')).map(x=>x.dataset.visible);
      $('#ve-status').textContent='Menyimpan ke Supabase…';
      await request('/api/admin',{method:'PUT',body:JSON.stringify(veData)});
      $('#ve-status').textContent='Tersimpan dan diterbitkan ✓';
      $('#ve-frame').src='/';
    }catch(e){$('#ve-status').textContent='Gagal menyimpan: '+e.message;}
  }
  waitForAdmin();
})();
