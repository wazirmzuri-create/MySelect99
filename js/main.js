/* ============================================================
   MYSELECT — SHARED SITE SCRIPT
   ============================================================ */

/* ---- 1. Load shared header & footer partials ---- */
async function loadPartial(url, targetId){
  const target = document.getElementById(targetId);
  if(!target) return;
  try{
    const res = await fetch(url);
    const html = await res.text();
    target.innerHTML = html;
  }catch(e){
    console.error('Could not load partial', url, e);
  }
}

async function initLayout(){
  await Promise.all([
    loadPartial('partials/header.html', 'site-header'),
    loadPartial('partials/footer.html', 'site-footer')
  ]);
  markActiveNav();
  wireHamburger();
  wireHeroShrink();
  wireLangSwitch();
  wireHeroSlider();

  // Apply whatever language was saved from a previous visit (defaults to English)
  // to BOTH the freshly-loaded header/footer partials and this page's own content.
  let savedLang = 'en';
  try{ savedLang = localStorage.getItem('ms-lang') || 'en'; }catch(e){}
  applyI18n(savedLang);
  wireAboutVideo();
}

/* ---- Apply translations to every element tagged with data-i18n ---- */
function applyI18n(lang){
  const dict = (window.I18N && window.I18N[lang]) || {};
  document.querySelectorAll('[data-i18n]').forEach(el=>{
    const key = el.getAttribute('data-i18n');
    if(dict[key] !== undefined){ el.textContent = dict[key]; }
  });
  document.documentElement.setAttribute('lang', lang);
  document.documentElement.setAttribute('dir', (lang === 'ar' || lang === 'ku') ? 'rtl' : 'ltr');
}

/* ---- Home hero background slider (rotates every 30s) ---- */
function wireHeroSlider(){
  const slider = document.getElementById('hero-slider');
  if(!slider) return;
  const slides = slider.querySelectorAll('img');
  if(slides.length < 2) return;
  let current = 0;
  setInterval(()=>{
    slides[current].classList.remove('active');
    current = (current + 1) % slides.length;
    slides[current].classList.add('active');
  }, 30000);
}

/* ---- Language switcher (UI only — swap in real translations when ready) ---- */
const LANG_LABELS = { en:'EN', ku:'KU', ar:'AR' };

function wireLangSwitch(){
  const toggleBtn = document.getElementById('lang-toggle');
  const panelEl   = document.getElementById('lang-panel');
  if(!toggleBtn || !panelEl) return;

  let current = 'en';
  try{ current = localStorage.getItem('ms-lang') || 'en'; }catch(e){}

  function setActiveLabel(lang){
    current = lang;
    document.querySelectorAll('.lang-current').forEach(el=> el.textContent = LANG_LABELS[lang] || 'EN');
    panelEl.querySelectorAll('button[data-lang]').forEach(btn=>{
      btn.classList.toggle('active', btn.getAttribute('data-lang') === lang);
    });
    // Kurdish (Sorani) and Arabic are both right-to-left scripts.
    document.documentElement.setAttribute('lang', lang);
    document.documentElement.setAttribute('dir', (lang === 'ar' || lang === 'ku') ? 'rtl' : 'ltr');
  }

  toggleBtn.addEventListener('click', (e)=>{
    e.stopPropagation();
    panelEl.classList.toggle('open');
  });

  panelEl.querySelectorAll('button[data-lang]').forEach(optBtn=>{
    optBtn.addEventListener('click', ()=>{
      const lang = optBtn.getAttribute('data-lang');
      setActiveLabel(lang);
      try{ localStorage.setItem('ms-lang', lang); }catch(e){}
      panelEl.classList.remove('open');
      applyI18n(lang); // actually swap all page text into the chosen language
    });
  });

  document.addEventListener('click', ()=> panelEl.classList.remove('open'));
  setActiveLabel(current);
}

function markActiveNav(){
  const page = document.body.getAttribute('data-page');
  if(!page) return;
  document.querySelectorAll('[data-nav]').forEach(link=>{
    if(link.getAttribute('data-nav') === page){
      link.classList.add('active');
    }
  });
}

function wireHamburger(){
  const hamburger  = document.getElementById('hamburger');
  const mobileMenu = document.getElementById('mobile-menu');
  if(!hamburger || !mobileMenu) return;

  function openMenu(){
    mobileMenu.classList.add('visible');
    requestAnimationFrame(()=>mobileMenu.classList.add('open'));
    hamburger.classList.add('open');
    document.body.classList.add('no-scroll');
  }
  function closeMenu(){
    mobileMenu.classList.remove('open');
    hamburger.classList.remove('open');
    document.body.classList.remove('no-scroll');
    setTimeout(()=>mobileMenu.classList.remove('visible'),350);
  }
  hamburger.addEventListener('click', ()=> mobileMenu.classList.contains('open') ? closeMenu() : openMenu());
  mobileMenu.querySelectorAll('a').forEach(l=>l.addEventListener('click', closeMenu));
}

function wireHeroShrink(){
  const header = document.querySelector('header.site-header');
  if(!header) return;
  window.addEventListener('scroll', ()=>{
    if(window.scrollY > 40){ header.classList.add('scrolled'); }
    else{ header.classList.remove('scrolled'); }
  });
}

/* ---- About Us video playback ---- */
function wireAboutVideo(){
  const video = document.querySelector('.about-video');
  if(!video) return;

  // Keep the video playing when the page is restored from browser cache,
  // when the tab becomes visible again, or after navigation back to About Us.
  video.muted = true;
  video.setAttribute('muted','');
  video.setAttribute('playsinline','');

  const resume = ()=>{
    if(document.visibilityState !== 'hidden' && video.paused){
      const playPromise = video.play();
      if(playPromise && typeof playPromise.catch === 'function'){
        playPromise.catch(()=>{});
      }
    }
  };

  video.addEventListener('loadedmetadata', resume, {once:true});
  video.addEventListener('canplay', resume, {once:true});
  document.addEventListener('visibilitychange', resume);
  window.addEventListener('pageshow', resume);
  window.addEventListener('focus', resume);
  resume();
}

/* ---- 2. Page transitions ---- */
/* The old full-screen "CONNECTING..." loader overlay has been removed.
   Pages now render immediately with no splash/transition screen — clicking a
   link takes you straight to the destination page. */

function isInternalNavigable(a){
  if(!a) return false;
  const href = a.getAttribute('href');
  if(!href) return false;
  if(href.startsWith('#')) return false;
  if(a.target === '_blank') return false;
  if(href.startsWith('mailto:') || href.startsWith('tel:') || href.startsWith('https://wa.me')) return false;
  if(href.startsWith('http') && !href.includes(window.location.hostname)) return false;
  return true;
}

window.addEventListener('load', ()=>{
  document.body.classList.add('page-enter');
});
window.addEventListener('pageshow', (e)=>{
  if(e.persisted){
    document.body.classList.add('page-enter');
  }
});

/* ---- boot ---- */
document.addEventListener('DOMContentLoaded', initLayout);
