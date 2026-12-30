const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const DEFAULT_ORDER=['work','about','skills','journey','contact'];
let currentDesign={};

function editorTargets(){
  const targets=[
    ['brand','.brand-mark'],['hero-title','.hero-copy h1'],['hero-subtitle','#headline'],
    ['hero-visual','.hero-art'],['work-section','#work'],['about-section','#about'],
    ['skills-section','#skills'],['journey-section','#journey'],['contact-section','#contact']
  ];
  return targets.map(([id,selector])=>({id,el:document.querySelector(selector)})).filter(x=>x.el);
}
function applyLayout(layout={}){
  editorTargets().forEach(({id,el})=>{
    const s=layout[id]; if(!s)return;
    el.style.translate=`${Number(s.x)||0}px ${Number(s.y)||0}px`;
    if(s.w)el.style.width=`${Number(s.w)}px`;
    if(s.h)el.style.minHeight=`${Number(s.h)}px`;
  });
}
function applyDesign(v={},p={}){
  currentDesign=v;
  const root=document.documentElement;
  root.style.setProperty('--accent',v.accent||'#b7f36b');
  root.style.setProperty('--bg',v.background||'#10120f');
  root.style.setProperty('--sans',`"${v.font||'Manrope'}",sans-serif`);
  root.style.setProperty('--hero-scale',`${Number(v.heroScale||100)/100}`);
  const headline=$('#headline');
  if(headline)headline.textContent=v.heroSubtitle??p.headline??'';
  const hero=document.querySelector('.hero-copy h1');
  if(hero)hero.innerHTML=`${esc(v.heroTitle||'Ideas into')}<br><em>${esc(v.heroEmphasis||'impact.')}</em>`;
  const avatar=v.avatarUrl||p.avatarUrl||'';
  if(avatar){
    document.querySelectorAll('.brand-mark,.orb-core,.about-stamp').forEach(el=>{
      if(el.dataset.avatarSrc!==avatar){el.innerHTML=`<img class="portfolio-avatar" src="${esc(avatar)}" alt="${esc(p.name||'Profile photo')}">`;el.dataset.avatarSrc=avatar;}
    });
  }else{
    document.querySelectorAll('.brand-mark').forEach(el=>el.textContent='R.');
    document.querySelectorAll('.orb-core').forEach(el=>el.textContent='R');
    document.querySelectorAll('.about-stamp').forEach(el=>{if(el.dataset.avatarSrc){el.textContent='R';delete el.dataset.avatarSrc;}});
  }
  const sectionMap={work:$('#work'),about:$('#about'),skills:$('#skills'),journey:$('#journey'),contact:$('#contact')};
  const main=document.querySelector('main'),order=Array.isArray(v.sectionOrder)?v.sectionOrder:DEFAULT_ORDER;
  if(main){order.forEach(id=>{if(sectionMap[id])main.appendChild(sectionMap[id]);});DEFAULT_ORDER.forEach(id=>{if(sectionMap[id]&&!order.includes(id))main.appendChild(sectionMap[id]);});}
  const hidden=Array.isArray(v.hiddenSections)?v.hiddenSections:[];
  Object.entries(sectionMap).forEach(([id,el])=>{if(el)el.hidden=hidden.includes(id);});
  applyLayout(v.layout||{});
}
function initDragEditor(){
  if(window.__veDragReady)return;window.__veDragReady=true;
  let active=null,startX=0,startY=0,baseX=0,baseY=0,selected=null;
  const style=document.createElement('style');
  style.textContent=`
    .ve-edit-target{outline:1px dashed rgba(183,243,107,.75)!important;outline-offset:4px;cursor:grab!important}
    .ve-edit-target.ve-selected{outline:2px solid #b7f36b!important;outline-offset:5px;z-index:9999}
    .ve-edit-handle{position:absolute;right:-9px;bottom:-9px;width:17px;height:17px;border:2px solid #10120f;background:#b7f36b;border-radius:4px;cursor:nwse-resize;z-index:10000}
    body.ve-editing{cursor:default}
  `;
  document.head.appendChild(style);
  const send=(type,extra={})=>parent.postMessage({type,...extra},location.origin);
  function select(el){
    document.querySelectorAll('.ve-edit-target.ve-selected').forEach(x=>x.classList.remove('ve-selected'));
    selected=el;el.classList.add('ve-selected');
    send('portfolio-element-selected',{id:el.dataset.veId,label:el.dataset.veLabel||el.dataset.veId});
  }
  function handleDown(e){
    const handle=e.target.closest('.ve-edit-handle');
    const target=e.target.closest('[data-ve-id]');
    if(handle&&target){
      e.preventDefault();e.stopPropagation();active={el:target,mode:'resize',w:target.getBoundingClientRect().width,h:target.getBoundingClientRect().height};
      startX=e.clientX;startY=e.clientY;return;
    }
    if(!target||e.target.closest('a,button,input,textarea,select'))return;
    e.preventDefault();select(target);
    const rect=target.getBoundingClientRect();
    const existing=currentDesign.layout?.[target.dataset.veId]||{};
    active={el:target,mode:'move',x:Number(existing.x)||0,y:Number(existing.y)||0};
    startX=e.clientX;startY=e.clientY;
  }
  function handleMove(e){
    if(!active)return;
    const dx=e.clientX-startX,dy=e.clientY-startY;
    if(active.mode==='move'){
      const x=active.x+dx,y=active.y+dy;
      active.el.style.translate=`${x}px ${y}px`;
      active.el.dataset.veX=x;active.el.dataset.veY=y;
    }else{
      const w=Math.max(80,active.w+dx),h=Math.max(40,active.h+dy);
      active.el.style.width=`${w}px`;active.el.style.minHeight=`${h}px`;
      active.el.dataset.veW=w;active.el.dataset.veH=h;
    }
  }
  function handleUp(){
    if(!active)return;
    const el=active.el,id=el.dataset.veId;
    const layout={x:Number(el.dataset.veX)||0,y:Number(el.dataset.veY)||0};
    if(el.dataset.veW)layout.w=Number(el.dataset.veW);
    if(el.dataset.veH)layout.h=Number(el.dataset.veH);
    send('portfolio-layout-change',{id,layout});
    active=null;
  }
  document.addEventListener('pointerdown',handleDown,true);
  document.addEventListener('pointermove',handleMove,true);
  document.addEventListener('pointerup',handleUp,true);
  window.addEventListener('message',e=>{
    if(e.origin!==location.origin||e.data?.type!=='portfolio-editor-mode')return;
    const enabled=!!e.data.enabled;document.body.classList.toggle('ve-editing',enabled);
    editorTargets().forEach(({id,el})=>{
      el.dataset.veId=id;el.dataset.veLabel=({brand:'Logo', 'hero-title':'Judul utama','hero-subtitle':'Subjudul','hero-visual':'Visual hero','work-section':'Bagian karya','about-section':'Bagian tentang','skills-section':'Bagian skill','journey-section':'Bagian perjalanan','contact-section':'Bagian kontak'})[id]||id;
      el.classList.toggle('ve-edit-target',enabled);
      el.querySelectorAll('.ve-edit-handle').forEach(h=>h.remove());
      if(enabled){const h=document.createElement('span');h.className='ve-edit-handle';h.setAttribute('aria-label','Ubah ukuran');el.style.position=el.style.position||'relative';el.appendChild(h);}
    });
    if(!enabled){document.querySelectorAll('.ve-edit-target').forEach(el=>el.classList.remove('ve-edit-target','ve-selected'));selected=null;}
  });
}
async function load(){
 try{
  const r=await fetch('/api/public',{cache:'no-store'});if(!r.ok)throw Error('Portfolio belum tersedia');
  const d=await r.json(),p=d.profile||{},v=d.design||{};
  document.title=`${p.name||'Portfolio'} — Portfolio`;
  $('#person-name').textContent=p.name||'';$('#about-text').textContent=p.about||'';
  $('#profile-facts').innerHTML=[p.role,p.location].filter(Boolean).map(x=>`<span class="fact">${esc(x)}</span>`).join('');
  $('#cv-action').innerHTML=p.cvUrl?`<a class="text-link" href="${esc(p.cvUrl)}" target="_blank" rel="noopener">View résumé / CV ↗</a>`:'';
  applyDesign(v,p);
  const projects=d.projects||[];
  $('#projects').innerHTML=projects.length?projects.map((x,i)=>`<article class="project-card"><div class="project-image">${x.image?`<img src="${esc(x.image)}" alt="${esc(x.title)}" loading="lazy">`:''}<span class="image-index">PROJECT / ${String(i+1).padStart(2,'0')}</span></div><div class="project-body"><div class="project-top"><span>${esc(x.category||'SELECTED PROJECT')}</span><span>${esc(x.year||'')}</span></div><h3>${esc(x.title)}</h3><p>${esc(x.description)}</p><div class="project-foot"><div class="tags">${(x.tags||[]).map(t=>`<span class="tag">${esc(t)}</span>`).join('')}</div>${x.url?`<a class="project-link" href="${esc(x.url)}" target="_blank" rel="noopener">↗</a>`:''}</div></div></article>`).join(''):'<div class="empty">Selected work is being curated. New projects will appear here.</div>';
  $('#skills-list').innerHTML=(d.skills||[]).map(s=>`<div class="skill-group"><h3>${esc(s.name)}</h3><p>${esc(s.items||'')}</p></div>`).join('')||'<div class="empty">Skills will be added soon.</div>';
  $('#journey-list').innerHTML=(d.experiences||[]).map(e=>`<div class="journey-item"><div class="journey-date">${esc(e.date||'')}</div><h3>${esc(e.title)}</h3><p>${esc(e.description||'')}</p></div>`).join('')||'<div class="empty">Learning journey will be updated here.</div>';
  $('#certificates').innerHTML=(d.certificates||[]).map(c=>`<a class="cert-item" href="${esc(c.file||'#')}" target="_blank" rel="noopener"><b>${esc(c.name)}</b><span>${esc(c.issuer||'VIEW ↗')}</span></a>`).join('')||'<div class="empty">Certificates will appear here.</div>';
  if(p.email){$('#email-link').href=`mailto:${encodeURIComponent(p.email)}`;$('#email-link').textContent=p.email;}
  $('#social-links').innerHTML=[['LinkedIn',p.linkedin],['GitHub',p.github],['Website',p.website]].filter(x=>x[1]).map(x=>`<a href="${esc(x[1])}" target="_blank" rel="noopener">${esc(x[0])} ↗</a>`).join('');
  window.__portfolioProfile=p;window.__portfolioDesign=v;initDragEditor();
 }catch(e){if($('#projects'))$('#projects').innerHTML='<div class="empty">Portfolio belum dikonfigurasi atau data sedang tidak tersedia.</div>';console.error(e);}
}
window.addEventListener('message',event=>{
 if(event.origin!==location.origin)return;
 const m=event.data;if(!m)return;
 if(m.type==='portfolio-preview'&&m.design){applyDesign(m.design,window.__portfolioProfile||{});}
});
if(!document.querySelector('link[href="/style-visual-editor-addition.css"]')){const css=document.createElement('link');css.rel='stylesheet';css.href='/style-visual-editor-addition.css';document.head.appendChild(css);}
if($('#year'))$('#year').textContent=new Date().getFullYear();
$('.menu-btn')?.addEventListener('click',()=>document.querySelector('.topbar')?.classList.toggle('menu-open'));
load();
