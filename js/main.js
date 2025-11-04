/* Duza’s Barbershop Frontend JS
   - Partials injection (header/footer)
   - Parallax background
   - Firebase Auth + Firestore integration
   - Booking widget price calculation & storage (Firestore)
   - Services cards rendering, mobile nav, gallery
*/
(function(){
  const state = {
    services: null,
    user: null,
  };

  // Partials loader
  async function injectPartials(){
    const headerEl = document.querySelector('[data-include="header"]');
    const footerEl = document.querySelector('[data-include="footer"]');
    if(headerEl){ headerEl.innerHTML = await (await fetch('/partials/header.html')).text(); }
    if(footerEl){ footerEl.innerHTML = await (await fetch('/partials/footer.html')).text(); }
    setupHeaderInteractions();
  }

  function setupHeaderInteractions(){
    const year = document.getElementById('year'); if(year) year.textContent = new Date().getFullYear();
    const toggle = document.querySelector('.nav-toggle');
    const menu = document.getElementById('primary-menu');
    if(toggle && menu){
      const open = ()=>{ document.body.classList.add('nav-open'); toggle.setAttribute('aria-expanded','true'); };
      const close = ()=>{ document.body.classList.remove('nav-open'); toggle.setAttribute('aria-expanded','false'); };
      toggle.addEventListener('click', ()=>{
        const expanded = toggle.getAttribute('aria-expanded') === 'true';
        if(expanded) close(); else open();
      });
      menu.addEventListener('click', (e)=>{ if(e.target.tagName==='A') close(); });
      document.addEventListener('click', (e)=>{ if(!document.body.classList.contains('nav-open')) return; if(!menu.contains(e.target) && e.target !== toggle) close(); });
    }
    // More dropdown toggle
    const more = document.querySelector('.nav-more');
    const moreBtn = document.querySelector('.nav-more-btn');
    if(more && moreBtn){
      moreBtn.addEventListener('click', (e)=>{
        e.stopPropagation();
        const open = more.classList.toggle('open');
        moreBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
      document.addEventListener('click', (e)=>{ if(!more.contains(e.target)) { more.classList.remove('open'); moreBtn.setAttribute('aria-expanded','false'); } });
    }
  }

  function setupParallax(){ /* disabled background movement */ }

  async function loadServices(){
    const res = await fetch('/data/services.json');
    state.services = await res.json();
  }

  // Firebase integration
  let fb; // module
  async function initFirebase(){
    try { fb = await import('/js/firebase.js');
      // auth state
      fb.onAuth((user)=>{ state.user = user; updateAuthUI(); });
      wireAuthForms();
    } catch(e){ console.warn('Firebase init failed', e); }
  }

  async function updateAuthUI(){
    const adminLink = document.querySelector('.nav-admin');
    const loginLink = document.querySelector('.btn-link[href="/login.html"]');
    const regLink = document.querySelector('.btn[href="/register.html"]');
    const logoutBtn = document.getElementById('logout-btn');
    if(state.user){
      if(loginLink) loginLink.style.display = 'none';
      if(regLink) regLink.style.display = 'none';
      if(logoutBtn) { logoutBtn.style.display = 'inline-block'; logoutBtn.onclick = ()=> fb.logout(); }
      // Admin visibility based on email allowlist or Firestore role
      let isAdmin = false;
      const ADMIN_EMAILS = ['admin@duza.local'];
      if(ADMIN_EMAILS.includes(state.user.email)) isAdmin = true;
      else if(fb && typeof fb.getUserProfile === 'function'){
        try { const profile = await fb.getUserProfile(state.user.email); isAdmin = profile && profile.role === 'admin'; } catch {}
      }
      if(adminLink) adminLink.style.display = isAdmin ? 'list-item' : 'none';
    } else {
      if(loginLink) loginLink.style.display = 'inline-block';
      if(regLink) regLink.style.display = 'inline-block';
      if(logoutBtn) logoutBtn.style.display = 'none';
      if(adminLink) adminLink.style.display = 'none';
    }
  }

  function wireAuthForms(){
    // Login page
    const loginForm = document.getElementById('login-form');
    if(loginForm){
      loginForm.addEventListener('submit', async (e)=>{
        e.preventDefault();
        const email = loginForm.querySelector('#email').value;
        const password = loginForm.querySelector('#password').value;
        try { await fb.login(email, password); window.location.href='/services.html#book'; }
        catch(err){ alert(err.message || 'Login failed'); }
      });
      const forgot = document.getElementById('forgot-password');
      if(forgot){
        forgot.addEventListener('click', async (e)=>{
          e.preventDefault();
          const email = loginForm.querySelector('#email').value.trim();
          if(!email){ alert('Enter your email above first.'); return; }
          try { await fb.resetPassword(email); alert('Password reset email sent. Please check your inbox.'); }
          catch(err){ alert(err.message || 'Could not send reset email'); }
        });
      }
    }
    // Register page
    const regForm = document.getElementById('register-form');
    if(regForm){
      regForm.addEventListener('submit', async (e)=>{
        e.preventDefault();
        const fullName = (regForm.querySelector('#fullName')||{}).value || '';
        const phone = (regForm.querySelector('#phone')||{}).value || '';
        const email = regForm.querySelector('#email').value;
        const password = regForm.querySelector('#password').value;
        try { 
          await fb.register(email, password);
          if(typeof fb.updateUserProfile === 'function') await fb.updateUserProfile(email, { fullName, phone });
          window.location.href='/profile.html';
        }
        catch(err){ alert(err.message || 'Registration failed'); }
      });
    }
    // Profile page guard handled via onAuth inside profile.html; avoid early redirects before auth initializes
  }

  // Services cards renderer (added earlier)
  function mapCategoryImage(name){
    const g=(name||'').toLowerCase();
    if(g.includes('short hair')) return 'Images/short_hair.jpg';
    if(g.includes('high-top')) return 'Images/Haircuts/Fade1.jpg';
    if(g.includes('brush taper')) return 'Images/brush_taper_fade.jpg';
    if(g.includes('brush cut')) return 'Images/brush_cut_low_fade.jpg';
    if(g==='brush' || g.includes(' brush')) return 'Images/Haircuts/BrushFade1.jpg';
    if(g.includes('reverse')) return 'Images/reverse_fade_oscarmbo.jpg';
    if(g.includes('taper fade') && g.includes('short')) return 'Images/taper_fade_short_hair.jpg';
    if(g.includes('taper fade') && g.includes('long')) return 'Images/taper_fade_long_hair.jpg';
    if(g.includes('mohawk') && g.includes('short')) return 'Images/mohawk_short_hair.jpg';
    if(g.includes('mohawk') && g.includes('long')) return 'Images/mohawk_long_hair.jpg';
    if(g.includes('chiskop')||g.includes('bold')) return 'Images/chiskop.jpg';
    if(g.includes('kids') && g.includes('short')) return 'Images/short_hair_kids.jpg';
    if(g.includes('kids') && g.includes('medium')) return 'Images/medium_hair_kids.jpg';
    if(g.includes('kids') && g.includes('long')) return 'Images/long_hair_kids.jpg';
    if(g.includes('piercings')) return 'Images/Piercings/NosePiercing1.jpg';
    return 'Images/Haircuts/Fade10.jpg';
  }

  function renderServiceCards(){
    const host = document.getElementById('svc-cards');
    const filtersHost = document.getElementById('svc-filters');
    if(!host || !filtersHost || !state.services) return;

    const groups = state.services.categories;
    const filterDefs = [ { key:'hair',label:'Hair' }, { key:'kids',label:'Kids' }, { key:'piercings',label:'Piercings' } ];
    filtersHost.innerHTML = filterDefs.map((f,i)=>`<button class="pill${i===0?' active':''}" data-filter="${f.key}">${f.label}</button>`).join('');
    const typeOf = (name)=> name.toLowerCase().includes('kid')?'kids':(name.toLowerCase().includes('piercing')?'piercings':'hair');

    function render(filterKey, query){
      host.innerHTML = '';
      groups.forEach(g=>{
        const type = typeOf(g.name); if(filterKey && type!==filterKey) return;
        let items = g.items; if(query) items = items.filter(it => `${it.name} ${it.desc||''}`.toLowerCase().includes(query));
        if(query && items.length===0) return;
        const card = document.createElement('article'); card.className='svc-card';
        const media=document.createElement('div'); media.className='svc-media'; const img=document.createElement('img'); img.src=mapCategoryImage(g.name); img.alt=g.name; img.loading='lazy'; media.appendChild(img);
        const body=document.createElement('div'); body.className='svc-body';
        const title=document.createElement('div'); title.className='svc-title'; title.textContent=g.name; body.appendChild(title);
        const ul=document.createElement('ul'); ul.className='svc-feats'; (items||g.items).slice(0,3).forEach(it=>{ const li=document.createElement('li'); li.textContent=`${it.name} — R${it.price}`; ul.appendChild(li); }); body.appendChild(ul);
        const actions=document.createElement('div'); actions.className='svc-actions'; const btn=document.createElement('button'); btn.className='btn'; btn.textContent='Customize';
        btn.addEventListener('click', ()=>{
          const select=document.getElementById('baseService'); if(!select) return;
          select.innerHTML=''; g.items.forEach(it=>{ const o=document.createElement('option'); o.value=it.name; o.textContent=`${it.name} — R${it.price}`; o.dataset.price=it.price; select.appendChild(o); });
          select.dispatchEvent(new Event('change')); window.scrollTo({ top:0, behavior:'smooth' });
          guideToBooking();
        }); actions.appendChild(btn); body.appendChild(actions);
        card.appendChild(media); card.appendChild(body); host.appendChild(card);
      });
    }

    render('hair','');
    filtersHost.addEventListener('click', (e)=>{ const b=e.target.closest('.pill'); if(!b) return; filtersHost.querySelectorAll('.pill').forEach(p=>p.classList.remove('active')); b.classList.add('active'); render(b.dataset.filter, document.getElementById('services-search').value.trim().toLowerCase()); });
    const search=document.getElementById('services-search'); if(search){ search.addEventListener('input', ()=>{ const active=filtersHost.querySelector('.pill.active'); render(active?active.dataset.filter:'', search.value.trim().toLowerCase()); }); }
  }

  // Booking widget
  function setupBooking(){
    const form = document.querySelector('#booking-form');
    const totalEl = document.querySelector('#booking-total');
    const selectedHost = document.getElementById('addons-selected');
    if(!form || !totalEl) return;

    let base = 0; let addons = 0;
    const recalc = ()=>{ totalEl.textContent = `R${(base + addons).toFixed(2)}`; };

    function updateSelectedTags(){ if(!selectedHost) return; const values = Array.from(form.querySelectorAll('.addon:checked')).map(cb=>cb.value); selectedHost.innerHTML = values.map(v=>`<span class="tag">${v}</span>`).join(''); }

    form.addEventListener('change', (e)=>{
      const target = e.target;
      if(target.name === 'baseService'){
        base = Number(target.selectedOptions[0].dataset.price || 0);
      } else if(target.classList.contains('addon')){
        const chip = target.closest('.chip'); if(chip){ chip.classList.toggle('selected', target.checked); }
        addons = Array.from(form.querySelectorAll('.addon:checked')).reduce((sum, cb)=>sum + Number(cb.dataset.price||0), 0);
        updateSelectedTags(); const det=form.querySelector('details.addons'); if(det) det.open = true;
      }
      recalc();
    });

    form.querySelectorAll('.chip input').forEach(inp=>{ const chip=inp.closest('.chip'); if(chip) chip.classList.toggle('selected', inp.checked); });

    form.addEventListener('submit', async (e)=>{
      e.preventDefault();
      if(!fb || !fb.auth.currentUser){ alert('Please login or register to complete a booking.'); window.location.href='/login.html'; return; }
      const fd = new FormData(form);
      const dateStr = fd.get('date');
      const timeStr = fd.get('time');
      if(!isValidBusinessTime(dateStr, timeStr)){
        alert('Selected date/time is outside business hours or on a closed day. Please choose another.');
        return;
      }
      const booking = Object.fromEntries(fd.entries());
      booking.addons = Array.from(form.querySelectorAll('.addon:checked')).map(cb=>cb.value);
      booking.total = base + addons;
      booking.userEmail = fb.auth.currentUser.email;
      try { await fb.saveBooking(booking); alert('Booking saved. Pay at shop.'); window.print(); form.reset(); base=0; addons=0; updateSelectedTags(); recalc(); }
      catch(err){ alert(err.message || 'Could not save booking'); }
    });

    function isValidBusinessTime(dateStr, timeStr){
      if(!state.services || !state.services.hours) return true;
      try { const date = new Date(dateStr + 'T' + (timeStr||'00:00')); const dayIdx = date.getDay(); const days=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday']; const dayName=days[dayIdx]; const rule = state.services.hours.find(h=>h.day===dayName); if(!rule) return true; if(rule.closed) return false; const t=(timeStr||'00:00'); return t>=rule.open && t<=rule.close; } catch { return false; }
    }

    updateSelectedTags(); recalc();
  }

  // Gallery helpers (unchanged)
  function populateHomeGallery(){ const host=document.getElementById('home-gallery'); if(!host) return; const imgs=['Images/Gallery/GalleryHaircut1.jpg','Images/Gallery/GalleryHaircut2.jpg','Images/Gallery/GalleryHaircut3.jpg','Images/Gallery/GalleryHaircut4.jpg','Images/Gallery/GalleryHaircut5.jpg','Images/Gallery/GalleryHaircut6.jpg','Images/Gallery/GalleryHaircut7.jpg','Images/Gallery/GalleryHaircut8.jpg','Images/Gallery/GalleryHaircut9.jpg','Images/Gallery/GalleryHaircut10.jpg','Images/Gallery/GalleryHaircut11.jpg','Images/Gallery/GalleryHaircut12.jpg']; const seq=imgs.map(src=>`<img src="${src}" alt="Barber gallery item" loading="lazy" />`).join(''); host.innerHTML = seq + seq; }
  function initGalleryPage(){ const grid=document.getElementById('gallery-grid'); if(!grid) return; const images=[{src:'/Images/Gallery/GalleryHaircut1.jpg',tag:'haircuts'},{src:'/Images/Gallery/GalleryHaircut2.jpg',tag:'haircuts'},{src:'/Images/Gallery/GalleryHaircut3.jpg',tag:'haircuts'},{src:'/Images/Gallery/GalleryHaircut4.jpg',tag:'haircuts'},{src:'/Images/Nails/Nails1.jpg',tag:'nails'},{src:'/Images/Nails/Nails2.jpg',tag:'nails'},{src:'/Images/Piercings/NosePiercing1.jpg',tag:'piercings'},{src:'/Images/Piercings/EarPiercing1.jpg',tag:'piercings'}]; function render(tag){ const list=(tag==='all')?images:images.filter(i=>i.tag===tag); grid.innerHTML=list.map(i=>`<article class='card'><img src='${i.src}' alt='${i.tag}' /></article>`).join(''); } render('all'); document.querySelectorAll('[data-filter]').forEach(btn=>{ btn.addEventListener('click', ()=>{ render(btn.dataset.filter); }); }); }

  function setupCourseBooking(){ const form = document.getElementById('course-booking'); const totalEl=document.getElementById('course-total'); if(!form||!totalEl) return; const select=form.querySelector('#course'); const kitRadios=form.querySelectorAll('input[name="kit"]'); function recalc(){ const opt=select.selectedOptions[0]; const withKit=form.querySelector('input[name="kit"]:checked').value==='with'; let price=Number(opt.dataset.price||0); if(!withKit && opt.dataset.nokit) price=Number(opt.dataset.nokit); totalEl.textContent=`R${price.toLocaleString()}.00`; return price; } select.addEventListener('change', recalc); kitRadios.forEach(r=>r.addEventListener('change', recalc)); recalc(); form.addEventListener('submit', async (e)=>{ e.preventDefault(); if(!fb || !fb.auth.currentUser){ alert('Please login to book a course.'); window.location.href='/login.html'; return; } const price=recalc(); const fd=new FormData(form); const data=Object.fromEntries(fd.entries()); data.total=price; data.type='course'; data.userEmail=fb.auth.currentUser.email; try { await fb.saveBooking(data); alert('Course booking saved. Pay at shop.'); window.print(); form.reset(); recalc(); } catch(err){ alert(err.message||'Could not save booking'); } }); }

  function setupImageLightbox(){ let overlay=document.getElementById('img-lightbox'); if(!overlay){ overlay=document.createElement('div'); overlay.id='img-lightbox'; overlay.style.cssText='position:fixed;inset:0;z-index:3000;background:rgba(0,0,0,.9);display:none;align-items:center;justify-content:center;padding:20px;'; overlay.innerHTML='<img alt="Preview" style="max-width:90vw;max-height:90vh;border-radius:10px;border:1px solid #333;box-shadow:0 10px 40px rgba(0,0,0,.6);" />'; document.body.appendChild(overlay); overlay.addEventListener('click', ()=>{ overlay.style.display='none'; }); } document.addEventListener('click', (e)=>{ const img=e.target.closest('.thumb'); if(!img) return; const full=img.getAttribute('src'); overlay.querySelector('img').src=full; overlay.style.display='flex'; }); }

  function setupCourseQuickSelect(){ function apply(course, kit){ const select=document.getElementById('course'); const withKit=(kit||'with')==='with'; if(!select) return; select.value=course; const radio=document.querySelector(`input[name="kit"][value="${withKit?'with':'without'}"]`); if(radio) radio.checked=true; const form=document.getElementById('course-booking'); if(form) form.scrollIntoView({behavior:'smooth'}); select.dispatchEvent(new Event('change')); if(radio) radio.dispatchEvent(new Event('change')); } document.addEventListener('click', (e)=>{ const pill=e.target.closest('.course-pills .pill'); const btn=e.target.closest('.course-card [data-course]'); const el=pill||btn; if(!el) return; e.preventDefault(); apply(el.dataset.course, el.dataset.kit); }); }

  // Visual guide to booking box after selecting a service
  function guideToBooking(){
    const box = document.querySelector('.booking');
    if(!box) return;
    box.classList.add('highlight-glow');
    // Tip message
    let tip = box.querySelector('.booking-tip');
    if(!tip){
      tip = document.createElement('div');
      tip.className = 'booking-tip';
      tip.textContent = 'Your service has been added here.';
      box.insertBefore(tip, box.firstChild);
    }
    tip.classList.add('show');
    // Auto-hide after a moment
    setTimeout(()=>{ tip.classList.remove('show'); box.classList.remove('highlight-glow'); }, 2200);
    // Scroll booking box into view on small screens
    box.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function setupPasswordToggle(){
    const toggleBtn = document.getElementById('toggle-password');
    if(!toggleBtn) return;
    const passwordInput = document.getElementById('password');
    if(!passwordInput) return;
    toggleBtn.addEventListener('click', ()=>{
      const type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
      passwordInput.setAttribute('type', type);
      toggleBtn.textContent = type === 'password' ? '👁️' : '👁️‍🗨️';
    });
  }

  function populateBookingBase(){
    const select = document.getElementById('baseService');
    if(!select || !state.services) return;
    select.innerHTML = '<option value="">Select a service...</option>';
    state.services.categories.forEach(cat=>{
      cat.items.forEach(item=>{
        const opt = document.createElement('option');
        opt.value = item.name;
        opt.textContent = `${item.name} — R${item.price}`;
        opt.dataset.price = item.price;
        select.appendChild(opt);
      });
    });
  }

  document.addEventListener('DOMContentLoaded', async ()=>{
    await injectPartials();
    setupParallax();
    await initFirebase();
    await loadServices();
    renderServiceCards();
    populateBookingBase();
    setupBooking();
    populateHomeGallery();
    initGalleryPage();
    setupCourseBooking();
    setupImageLightbox();
    setupCourseQuickSelect();
    setupPasswordToggle();
  });
})();
