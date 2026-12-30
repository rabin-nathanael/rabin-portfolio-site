const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function load(){
 try{
  const r=await fetch('/api/public',{cache:'no-store'});if(!r.ok)throw Error('Portfolio belum tersedia');
  const d=await r.json(),p=d.profile||{},v=d.design||{};
  document.title=`${p.name||'Portfolio'} — Portfolio`;
  $('#headline').textContent=v.heroSubtitle||p.headline||'';
  $('#person-name').textContent=p.name||'';
  $('#about-text').textContent=p.about||'';
  const facts=[p.role,p.location].filter(Boolean);
  $('#profile-facts').innerHTML=facts.map(x=>`<span class="fact">${esc(x)}</span>`).join('');
  $('#cv-action').innerHTML=p.cvUrl?`<a class="text-link" href="${esc(p.cvUrl)}" target="_blank" rel="noopener">View résumé / CV ↗</a>`:'';
  const avatar=v.avatarUrl||p.avatarUrl||'';
  if(avatar){
    document.querySelectorAll('.brand-mark,.orb-core,.about-stamp').forEach(el=>{
      el.innerHTML=`<img class="portfolio-avatar" src="${esc(avatar)}" alt="${esc(p.name||'Profile photo')}">`;
    });
  } else {
    document.querySelectorAll('.brand-mark').forEach(el=>el.textContent='R.');
    document.querySelectorAll('.orb-core').forEach(el=>el.textContent='R');
  }
  const hero=document.querySelector('.hero-copy h1');
  if(hero){hero.innerHTML=`${esc(v.heroTitle||'Ideas into')}<br><em>${esc(v.heroEmphasis||'impact.')}</em>`;}
  const projects=d.projects||[];
  $('#projects').innerHTML=projects.length?projects.map((x,i)=>`<article class="project-card"><div class="project-image">${x.image?`<img src="${esc(x.image)}" alt="${esc(x.title)}" loading="lazy">`:''}<span class="image-index">PROJECT / ${String(i+1).padStart(2,'0')}</span></div><div class="project-body"><div class="project-top"><span>${esc(x.category||'SELECTED PROJECT')}</span><span>${esc(x.year||'')}</span></div><h3>${esc(x.title)}</h3><p>${esc(x.description)}</p><div class="project-foot"><div class="tags">${(x.tags||[]).map(t=>`<span class="tag">${esc(t)}</span>`).join('')}</div>${x.url?`<a class="project-link" href="${esc(x.url)}" target="_blank" rel="noopener">↗</a>`:''}</div></div></article>`).join(''):'<div class="empty">Selected work is being curated. New projects will appear here.</div>';
  const skills=d.skills||[];
  $('#skills-list').innerHTML=skills.length?skills.map(s=>`<div class="skill-group"><h3>${esc(s.name)}</h3><p>${esc(s.items||'')}</p></div>`).join(''):'<div class="empty">Skills will be added soon.</div>';
  $('#journey-list').innerHTML=(d.experiences||[]).map(e=>`<div class="journey-item"><div class="journey-date">${esc(e.date||'')}</div><h3>${esc(e.title)}</h3><p>${esc(e.description||'')}</p></div>`).join('')||'<div class="empty">Learning journey will be updated here.</div>';
  $('#certificates').innerHTML=(d.certificates||[]).map(c=>`<a class="cert-item" href="${esc(c.file||'#')}" target="_blank" rel="noopener"><b>${esc(c.name)}</b><span>${esc(c.issuer||'VIEW ↗')}</span></a>`).join('')||'<div class="empty">Certificates will appear here.</div>';
  if(p.email){$('#email-link').href=`mailto:${encodeURIComponent(p.email)}`;$('#email-link').textContent=p.email}
  const links=[['LinkedIn',p.linkedin],['GitHub',p.github],['Website',p.website]].filter(x=>x[1]);
  $('#social-links').innerHTML=links.map(x=>`<a href="${esc(x[1])}" target="_blank" rel="noopener">${esc(x[0])} ↗</a>`).join('');
  const root=document.documentElement;
  root.style.setProperty('--accent',v.accent||d.settings?.accent||'#b7f36b');
  root.style.setProperty('--bg',v.background||'#10120f');
  root.style.setProperty('--sans',`"${v.font||'Manrope'}",sans-serif`);
  root.style.setProperty('--hero-scale',`${Number(v.heroScale||100)/100}`);
  const sectionMap={work:document.querySelector('#work'),about:document.querySelector('#about'),skills:document.querySelector('#skills'),journey:document.querySelector('#journey'),contact:document.querySelector('#contact')};
  const order=v.sectionOrder||['work','about','skills','journey','contact'];
  const hidden=v.hiddenSections||[];
  const main=document.querySelector('main');
  order.forEach(id=>{const el=sectionMap[id];if(el)main.appendChild(el);});
  Object.entries(sectionMap).forEach(([id,el])=>{if(el)el.hidden=hidden.includes(id);});
 }catch(e){$('#projects').innerHTML='<div class="empty">Portfolio belum dikonfigurasi atau data sedang tidak tersedia. Pemilik website perlu menyelesaikan pengaturan hosting dan database.</div>';}
}
if(!document.querySelector('link[href="style-visual-editor-addition.css"]')){const css=document.createElement('link');css.rel='stylesheet';css.href='/style-visual-editor-addition.css';document.head.appendChild(css);}
$('#year').textContent=new Date().getFullYear();
$('.menu-btn').addEventListener('click',()=>document.querySelector('.topbar').classList.toggle('menu-open'));
load();
