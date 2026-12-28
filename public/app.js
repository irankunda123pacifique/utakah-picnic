// Comprehensive Portfolio Data Source featuring local user images
const galleryData = [
  { id: 1, category: 'tables', title: 'Sunset Candlelight Picnic Setting', tag: 'Table Setting', img: 'SaveClip.App_681070861_18321655057264913_5078417580691169709_n.jpg' },
  { id: 5, category: 'floral', title: 'Elegant Floral Birthday Arch', tag: 'Floral Styling', img: 'SaveClip.App_650039724_17938809207174885_1033418786220352694_n.jpg' },
  { id: 2, category: 'tables', title: 'Elegant Low Dining Table for Two', tag: 'Table Setting', img: 'SaveClip.App_684999732_18321655084264913_480222557042428883_n.jpg' },
  { id: 4, category: 'floral', title: 'Romantic Red Rose & Candle Setup', tag: 'Floral Styling', img: 'SaveClip.App_681774402_18321655048264913_1100819700525904591_n.jpg' },
  { id: 3, category: 'tables', title: 'Intimate Boho Table Arrangement', tag: 'Table Setting', img: 'SaveClip.App_655573242_18081283250373992_5678729420767959907_n.jpg' },
  { id: 6, category: 'floral', title: 'Lush Garden Floral Backdrop', tag: 'Floral Styling', img: 'SaveClip.App_660449604_18221257936315039_1273563735380399893_n.jpg' },
  { id: 7, category: 'cinema', title: 'Private Outdoor Garden Cinema', tag: 'Garden Cinema', img: 'SaveClip.App_683420047_18321655039264913_7969217272899394961_n.jpg' },
  { id: 8, category: 'cinema', title: 'Twilight Projector & Blanket Setup', tag: 'Garden Cinema', img: 'SaveClip.App_652678572_17964969255049674_4365298592662604547_n.jpg' },
  { id: 9, category: 'tables', title: 'Luxury Anniversary Dinner Table', tag: 'Table Setting', img: 'hero.png' },
  { id: 10, category: 'floral', title: 'Blush Pink & Terra Cotta Arch', tag: 'Floral Styling', img: 'gallery2.png' },
  { id: 11, category: 'cinema', title: 'Garden Movie Night Lounge', tag: 'Garden Cinema', img: 'gallery1.png' }
];

// Multilingual Dictionaries (English, Kinyarwanda, French)
const translations = {
  en: {
    nav_offerings: 'Offerings',
    nav_portfolio: 'Portfolio',
    nav_contacts: 'Contact Hub',
    btn_chat: 'Chat with Manager',
    hero_badge: 'Premium Outdoor Experiences',
    hero_heading: 'Elevate Your Special Moments With',
    hero_desc: 'We design bespoke luxury table settings, romantic candlelit picnics, fresh floral arrangements, and private garden cinema experiences across Kigali.',
    btn_book_wa: 'Book via WhatsApp (+250 798 644 524)',
    btn_explore: 'Explore Portfolio',
    stat_events: 'Curated Events',
    stat_reviews: 'Client Reviews',
    stat_location: '& Nationwide',
    caption_sunset: 'Sunset Candlelight Setup',
    service_sub: 'What We Do',
    service_title: 'Crafted Event Experiences',
    service_lead: 'Choose from our tailored event packages to make your anniversary, proposal, or party unforgettable.'
  },
  kn: {
    nav_offerings: 'Ibyo Dukora',
    nav_portfolio: 'Amafoto Yacu',
    nav_contacts: 'Tuvugishe',
    btn_chat: 'Vugana na Manager',
    hero_badge: 'Uburambe Mu Birori Byo Hanze',
    hero_heading: 'Himbaza Ibihe Byihariye Hamwe Na',
    hero_desc: 'Dutegura ameza asukuye yo ku rwego rwo hejuru, ibirori bya pikiniki zâ€™urukundo, indabyo zishyashya, nâ€™amasaha yo kurebera film mu busitani i Kigali.',
    btn_book_wa: 'Saba Serivisi Kuri WhatsApp (+250 798 644 524)',
    btn_explore: 'Reba Amafoto Yacu',
    stat_events: 'Ibirori Byateguwe',
    stat_reviews: 'Ubuhamya Bwâ€™Abakiriya',
    stat_location: 'Mu Rwanda Hose',
    caption_sunset: 'Bespoke Candlelight Setup',
    service_sub: 'Serivisi Zacu',
    service_title: 'Uburambe Bwateguwe Neza',
    service_lead: 'Hitamo muri serivisi zacu zateguwe neza kugira ngo ugire ibirori bitazibagirana.'
  },
  fr: {
    nav_offerings: 'Offres',
    nav_portfolio: 'Portfolio',
    nav_contacts: 'Contact',
    btn_chat: 'Parler au Manager',
    hero_badge: 'ExpÃ©riences En Plein Air De Luxe',
    hero_heading: 'Sublimez Vos Moments SpÃ©ciaux Avec',
    hero_desc: 'Nous concevons des dÃ©corations de table sur mesure, des pique-niques romantiques aux bougies, des arrangements floraux et du cinÃ©ma dans le jardin Ã  Kigali.',
    btn_book_wa: 'RÃ©server via WhatsApp (+250 798 644 524)',
    btn_explore: 'Explorer Le Portfolio',
    stat_events: 'Ã‰vÃ©nements OrganisÃ©s',
    stat_reviews: 'Avis Clients',
    stat_location: '& Dans Tout Le Pays',
    caption_sunset: 'Configuration Romantique Au Coucher Du Soleil',
    service_sub: 'Ce Que Nous Faisons',
    service_title: 'ExpÃ©riences Ã‰vÃ©nementielles Sur Mesure',
    service_lead: 'Choisissez parmi nos forfaits sur mesure pour rendre vos Ã©vÃ©nements inoubliables.'
  }
};

const defaultServices = [
  {
    id: 'service-1',
    title: 'Bespoke Table Setting',
    description: 'Immaculate ceramic dinnerware, custom silk linens, crystal glassware, and warm candle arrangements for intimate gatherings.',
    image: 'SaveClip.App_684999732_18321655084264913_480222557042428883_n.jpg',
    icon: 'fa-utensils'
  },
  {
    id: 'service-2',
    title: 'Fresh Floral Styling',
    description: 'Hand-picked fresh floral arches, table centerpieces, and botanicals customized to complement outdoor scenery.',
    image: 'SaveClip.App_650039724_17938809207174885_1033418786220352694_n.jpg',
    icon: 'fa-spa'
  },
  {
    id: 'service-3',
    title: 'Garden Cinema Nights',
    description: 'HD outdoor projection, cozy floor cushions, rugs, ambient lighting, and fire-pit atmosphere under the stars.',
    image: 'SaveClip.App_652678572_17964969255049674_4365298592662604547_n.jpg',
    icon: 'fa-film'
  }
];

let visibleCount = 8;
let currentFilter = 'all';

// Swap known local photo assets for their smaller WebP versions. Remote
// Firestore/Storage URLs are left untouched.
const LOCAL_WEBP = {
  'chatgpt.png': 'chatgpt.webp',
  'gallery1.png': 'gallery1.webp',
  'gallery2.png': 'gallery2.webp',
  'hero.png': 'hero.webp',
  'main-hero-image.jpg': 'main-hero-image.webp',
  'mainimage.jpg': 'mainimage.webp',
  'SaveClip.App_650039724_17938809207174885_1033418786220352694_n.jpg': 'SaveClip.App_650039724_17938809207174885_1033418786220352694_n.webp',
  'SaveClip.App_652678572_17964969255049674_4365298592662604547_n.jpg': 'SaveClip.App_652678572_17964969255049674_4365298592662604547_n.webp',
  'SaveClip.App_655573242_18081283250373992_5678729420767959907_n.jpg': 'SaveClip.App_655573242_18081283250373992_5678729420767959907_n.webp',
  'SaveClip.App_660449604_18221257936315039_1273563735380399893_n.jpg': 'SaveClip.App_660449604_18221257936315039_1273563735380399893_n.webp',
  'SaveClip.App_681070861_18321655057264913_5078417580691169709_n.jpg': 'SaveClip.App_681070861_18321655057264913_5078417580691169709_n.webp',
  'SaveClip.App_681774402_18321655048264913_1100819700525904591_n.jpg': 'SaveClip.App_681774402_18321655048264913_1100819700525904591_n.webp',
  'SaveClip.App_683420047_18321655039264913_7969217272899394961_n.jpg': 'SaveClip.App_683420047_18321655039264913_7969217272899394961_n.webp',
  'SaveClip.App_684999732_18321655084264913_480222557042428883_n.jpg': 'SaveClip.App_684999732_18321655084264913_480222557042428883_n.webp'
};
function fastImage(src) {
  const s = String(src || '');
  const parts = s.match(/^([^?#]*)([?#].*)?$/);
  if (!parts) return s;
  const base = parts[1];
  const tail = parts[2] || '';
  const file = base.split('/').pop();
  const replacement = LOCAL_WEBP[file];
  if (!replacement) return s;
  const isLocal = !/^[a-z]+:\/\//i.test(s) || /^https?:\/\/(utakah-picnic\.web\.app|localhost|127\.0\.0\.1)(:\d+)?\//i.test(s);
  if (!isLocal) return s;
  return base.slice(0, base.length - file.length) + replacement + tail;
}

  // Reservation gate: send users to dashboard; dashboard shows login if needed and opens reservation modal.
  const reservationUrl = '/account.html?openReserve=1';
  function isSignedIn() { try { return !!(window.auth && window.auth.currentUser); } catch (_) { return false; } }
  function openAuthGate(nextUrl) {
    const next = nextUrl || reservationUrl;
    const modal = document.getElementById('authGateModal');
    const login = document.getElementById('authGateLogin');
    const signup = document.getElementById('authGateSignup');
    const enc = encodeURIComponent(next);
    if (login) login.href = '/account.html?next=' + enc;
    if (signup) signup.href = '/account.html?next=' + enc + '&mode=signup';
    try { sessionStorage.setItem('utakah_res_redirect', '1'); } catch (_) {}
    if (modal) { modal.style.display = 'flex'; modal.setAttribute('aria-hidden', 'false'); }
    else { window.location.href = '/account.html?next=' + enc; }
  }
  function closeAuthGate() { const modal = document.getElementById('authGateModal'); if (modal) { modal.style.display = 'none'; modal.setAttribute('aria-hidden', 'true'); } }
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-auth-close]')) { e.preventDefault(); closeAuthGate(); }
    const a = e.target.closest('a[href]');
    if (!a) return;
    const href = a.getAttribute('href') || '';
    if (href.indexOf('reservation.html') === -1) return;
    if (isSignedIn()) return; // allow; reservation page also enforces
    e.preventDefault();
    e.stopPropagation();
    openAuthGate(href.indexOf('http') === 0 ? href : reservationUrl);
  }, true);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeAuthGate(); });


document.addEventListener('DOMContentLoaded', () => {
  // Visitor counter removed by request. Clean up legacy storage key.
  try { localStorage.removeItem('utakah_visitor_count'); } catch (_) {}

  // Clear previously saved hero images once so the updated defaults are shown.
  if (localStorage.getItem('utakah_hero_image_defaults_v2') !== 'true') {
    localStorage.removeItem('utakah_hero_main_img');
    localStorage.removeItem('utakah_hero_sub_img');
    localStorage.setItem('utakah_hero_image_defaults_v2', 'true');
  }

  // Dynamic Contact Numbers & Default Theme Override from Admin
  const savedContacts = JSON.parse(localStorage.getItem('utakah_contacts') || '{"phone1":"078 881 7660","phone2":"078 464 4524","phone3":"079 199 9529"}');
  
  const waNum1 = document.getElementById('waNum1');
  const waNum2 = document.getElementById('waNum2');
  const waNum3 = document.getElementById('waNum3');
  const waLink1 = document.getElementById('waLink1');
  const waLink2 = document.getElementById('waLink2');
  const waLink3 = document.getElementById('waLink3');

  if (waNum1) waNum1.textContent = savedContacts.phone1;
  if (waNum2) waNum2.textContent = savedContacts.phone2;
  if (waNum3) waNum3.textContent = savedContacts.phone3;

  function toWhatsAppNumber(phone) {
    const digits = (phone || '').replace(/\D/g, '');
    return digits.startsWith('0') ? `250${digits.slice(1)}` : digits;
  }

  if (waLink1 && savedContacts.phone1) waLink1.href = `https://wa.me/${toWhatsAppNumber(savedContacts.phone1)}`;
  if (waLink2 && savedContacts.phone2) waLink2.href = `https://wa.me/${toWhatsAppNumber(savedContacts.phone2)}`;
  if (waLink3 && savedContacts.phone3) waLink3.href = `https://wa.me/${toWhatsAppNumber(savedContacts.phone3)}`;

  document.querySelectorAll('a[href*="wa.me/"]').forEach(link => {
    link.href = `https://wa.me/${toWhatsAppNumber(savedContacts.phone1)}`;
  });



  // 3. Multi-Language Switcher Logic (English, Kinyarwanda, French)
  const langSelect = document.getElementById('langSelect');
  const savedLang = localStorage.getItem('utakah_lang') || 'en';

  function applyLanguage(lang) {
    const dict = translations[lang] || translations.en;
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      if (dict[key]) {
        el.textContent = dict[key];
      }
    });
  }

  if (langSelect) {
    langSelect.value = savedLang;
    applyLanguage(savedLang);

    langSelect.addEventListener('change', (e) => {
      const selected = e.target.value;
      localStorage.setItem('utakah_lang', selected);
      applyLanguage(selected);
    });
  }

  // 4. Header scroll effect
  const navbar = document.getElementById('navbar');
  window.addEventListener('scroll', () => {
    if (window.scrollY > 50) {
      navbar.classList.add('scrolled');
    } else {
      navbar.classList.remove('scrolled');
    }
  });

  // Mobile menu toggle
  const mobileToggle = document.getElementById('mobileToggle');
  const navLinks = document.getElementById('navLinks');
  const navCloseBtn = document.getElementById('navCloseBtn');

  function closeNav() {
    navLinks.classList.remove('active');
    if (mobileToggle) mobileToggle.setAttribute('aria-expanded', 'false');
    var nav = document.getElementById('navbar');
    if (nav) nav.classList.remove('search-open');
    var searchToggle = document.getElementById('hpSearchToggle');
    if (searchToggle) searchToggle.setAttribute('aria-expanded', 'false');
  }

  if (mobileToggle) {
    mobileToggle.addEventListener('click', () => {
      const open = navLinks.classList.toggle('active');
      mobileToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  if (navCloseBtn) {
    navCloseBtn.addEventListener('click', closeNav);
  }

  // Auto-close nav when any link is tapped
  document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', closeNav);
  });

  // Close nav when clicking anywhere outside the navbar
  document.addEventListener('click', (e) => {
    if (
      navLinks.classList.contains('active') &&
      !navLinks.contains(e.target) &&
      !mobileToggle.contains(e.target)
    ) {
      closeNav();
    }
    var navEl = document.getElementById('navbar');
    if (navEl && navEl.classList.contains('search-open') && !e.target.closest('.hp-nav-search') && !e.target.closest('#hpSearchToggle')) {
      navEl.classList.remove('search-open');
      var searchToggle = document.getElementById('hpSearchToggle');
      if (searchToggle) searchToggle.setAttribute('aria-expanded', 'false');
    }
  });
  // 5. Render Gallery Function (Firestore when available, local fallbacks for legacy data)
  const galleryGrid = document.getElementById('galleryGrid');
  const seeMoreBtn = document.getElementById('seeMoreBtn');
  const gallerySection = document.getElementById('gallery');
  let galleryDataset = galleryData.slice();

  function normalizeGalleryItem(item, source) {
    return {
      id: item.id || item._id || (source + '-' + Math.random().toString(36).slice(2)),
      category: item.category || 'tables',
      title: item.title || item.name || 'Sorella Picnics Gallery',
      tag: item.tag || item.categoryLabel || (item.category ? String(item.category) : 'Gallery'),
      img: item.img || item.imageUrl || item.image || '',
    };
  }

  async function loadGalleryFromFirestore() {
    if (!window.db) return null;
    try {
      const snap = await window.db.collection('gallery').where('active', '==', true).limit(60).get();
      const rows = snap.docs.map(d => normalizeGalleryItem(Object.assign({ id: d.id }, d.data()), 'fs')).filter(x => x.img);
      return rows.length ? rows : null;
    } catch (e) {
      console.warn('[Sorella Picnics Gallery]', e);
      return null;
    }
  }

  function renderGallery() {
    if (!galleryGrid) return;
    galleryGrid.innerHTML = '';

    const customUploaded = JSON.parse(localStorage.getItem('utakah_custom_gallery') || '[]').map(x => normalizeGalleryItem(x, 'local'));
    const deletedStaticIds = JSON.parse(localStorage.getItem('utakah_deleted_static') || '[]');
    const activeStatic = galleryData.filter(item => !deletedStaticIds.includes(item.id)).map(x => normalizeGalleryItem(x, 'static'));
    const fullDataset = galleryDataset.length ? galleryDataset : [...customUploaded, ...activeStatic];

    const filtered = currentFilter === 'all'
      ? fullDataset
      : fullDataset.filter(item => item.category === currentFilter);

    const itemsToShow = filtered.slice(0, visibleCount);

    itemsToShow.forEach(item => {
      const card = document.createElement('div');
      card.className = 'gallery-card';
      card.setAttribute('data-category', item.category || 'all');
      const img = document.createElement('img');
      img.src = fastImage(item.img);
      img.alt = item.title || 'Sorella Picnics Gallery image';
      img.loading = 'lazy';
      img.decoding = 'async';
      const overlay = document.createElement('div');
      overlay.className = 'gallery-card-overlay';
      overlay.innerHTML = `<span class="gallery-card-tag"></span><h3 class="gallery-card-title"></h3><p class="gallery-card-desc" style="margin:6px 0 10px;color:rgba(255,255,255,.88);font-size:.9rem;line-height:1.35"></p><div class="gallery-card-actions"><a class="gallery-book-btn" href="#"><i class="fa-solid fa-calendar-check"></i> Reserve this style</a></div>`;
      overlay.querySelector('.gallery-card-tag').textContent = item.tag || item.category || '';
      overlay.querySelector('.gallery-card-title').textContent = item.title || '';
      var _svc = item.serviceName || item.title || item.tag || 'Custom Event';
      var _desc = item.description || ((item.category==='floral'||/floral|flower/i.test(_svc)) ? 'Beautiful for proposals, showers, and elegant event styling.' : (/cinema|movie/i.test(_svc) ? 'Great for cozy date nights and outdoor celebrations.' : (/table|dinner/i.test(_svc) ? 'Perfect for dinners, anniversaries, and elegant gatherings.' : 'Tap to reserve this style and customize it for your event.')));
      overlay.querySelector('.gallery-card-desc').textContent = _desc;
      const bookBtn = overlay.querySelector('.gallery-book-btn');
      if (bookBtn) {
        bookBtn.href = '/account.html?openReserve=1&service=' + encodeURIComponent(_svc);
        bookBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          try { sessionStorage.setItem('utakah_res_redirect','1'); } catch(_){}
        });
      }

      card.appendChild(img);
      card.appendChild(overlay);
      card.addEventListener('click', () => openLightbox(fastImage(item.img), item.title));
      galleryGrid.appendChild(card);
    });

    if (seeMoreBtn) {
      seeMoreBtn.style.display = visibleCount >= filtered.length ? 'none' : 'inline-flex';
    }
  }

  // 6. Service Cards Render (no public prices)
  const servicesGrid = document.getElementById('servicesGrid');
  let servicesDataset = defaultServices.slice();

  async function loadServicesFromFirestore() {
    if (!window.db) return null;
    try {
      const snap = await window.db.collection('services').where('active', '==', true).limit(30).get();
      const rows = snap.docs
        .map(d => Object.assign({ id: d.id }, d.data()))
        .filter(s => s && (s.name || s.title))
        .filter(s => (s.image || s.imageUrl) && String(s.description || '').trim().length > 15);
      return rows.length ? rows : null;
    } catch (e) {
      console.warn('[Sorella Picnics services]', e);
      return null;
    }
  }

  // Customer service selection and WhatsApp reservation request
  const SORELLA_MANAGER_WHATSAPP = '250787565758';
  const selectedReservationServices = new Map();
  let reservationPanel = document.getElementById('sorellaReservationPanel');
  if (!reservationPanel && servicesGrid) {
    reservationPanel = document.createElement('section');
    reservationPanel.id = 'sorellaReservationPanel';
    reservationPanel.className = 'sorella-reservation-panel';
    reservationPanel.setAttribute('aria-label', 'Your selected services');
    reservationPanel.innerHTML = `
      <div class="sorella-reservation-head">
        <span class="sorella-reservation-eyebrow">YOUR EXPERIENCE</span>
        <h3>Plan your Sorella moment</h3>
        <p>Select the experiences you love. We’ll send your choices and their photo links directly to our manager on WhatsApp.</p>
      </div>
      <div class="sorella-selected-services" id="sorellaSelectedServices"><p class="sorella-empty-selection">No services selected yet. Choose a service above to begin.</p></div>
      <form id="sorellaReservationForm" class="sorella-reservation-form">
        <label>Your name<input name="customerName" type="text" autocomplete="name" placeholder="Enter your name" required maxlength="80"></label>
        <label>Preferred date<input name="preferredDate" type="date" required></label>
        <label>Tell us about your occasion<textarea name="customerMessage" rows="3" maxlength="700" placeholder="E.g. a romantic proposal for two, preferred location, or any special requests"></textarea></label>
        <button type="submit" class="sorella-send-request"><i class="fa-brands fa-whatsapp" aria-hidden="true"></i> Send selection to manager</button>
        <small>Your WhatsApp app will open with your request ready to send. Your reservation is not confirmed until the manager replies.</small>
        <p class="sorella-reservation-feedback" id="sorellaReservationFeedback" aria-live="polite"></p>
      </form>`;
    servicesGrid.insertAdjacentElement('afterend', reservationPanel);
  }

  function updateSorellaReservationPanel() {
    if (!reservationPanel) return;
    const list = reservationPanel.querySelector('#sorellaSelectedServices');
    const count = selectedReservationServices.size;
    if (!count) {
      list.innerHTML = '<p class="sorella-empty-selection">No services selected yet. Choose a service above to begin.</p>';
    } else {
      list.innerHTML = Array.from(selectedReservationServices.values()).map((item, index) =>
        '<div class="sorella-selected-item"><img src="' + String(item.image).replace(/&/g, '&amp;').replace(/"/g, '&quot;') + '" alt=""><span><strong>' + String(item.title).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;') + '</strong><small>Selected experience</small></span><button type="button" data-remove-service="' + encodeURIComponent(item.title) + '" aria-label="Remove ' + String(item.title).replace(/"/g,'&quot;') + '">Remove</button></div>'
      ).join('');
    }
    reservationPanel.querySelectorAll('[data-remove-service]').forEach(button => {
      button.addEventListener('click', function() {
        selectedReservationServices.delete(decodeURIComponent(this.getAttribute('data-remove-service')));
        renderServices();
        updateSorellaReservationPanel();
      });
    });
    reservationPanel.classList.toggle('has-selection', count > 0);
  }

  let serviceSearchQuery = '';
  function filteredServices() {
    var q = String(serviceSearchQuery || '').toLowerCase().trim();
    var list = Array.isArray(servicesDataset) ? servicesDataset.slice() : [];
    if (!q) return list;
    return list.filter(function(service) {
      var hay = [service.name, service.title, service.description, service.category, service.type, service.serviceName]
        .filter(Boolean).join(' ').toLowerCase();
      return hay.indexOf(q) !== -1;
    });
  }
  function renderServices() {
    if (!servicesGrid) return;
    var rows = filteredServices();
    servicesGrid.innerHTML = '';
    var status = document.getElementById('serviceSearchStatus');
    if (status) status.textContent = serviceSearchQuery ? ('Showing ' + rows.length + ' service' + (rows.length === 1 ? '' : 's') + ' for "' + serviceSearchQuery + '"') : '';
    if (!rows.length) {
      servicesGrid.innerHTML = '<div style="grid-column:1/-1;background:#fff;border:1px solid rgba(30,58,47,.12);border-radius:16px;padding:18px;text-align:center;color:#6b6258">No services match your search. Try "picnic", "floral", "cinema", or "table".</div>';
      return;
    }
    rows.forEach((service, index) => {
      const title = service.name || service.title || 'Service';
      const desc = service.description || '';
      const theme = String(title).toLowerCase();
      const fallbackIndex = /floral|flower|rose|arch|spa/.test(theme) ? 1
        : /cinema|movie|film|screen/.test(theme) ? 2
        : index % defaultServices.length;
      const fallback = defaultServices[fallbackIndex];
      const img = fastImage(service.image || service.imageUrl || fallback.image);
      const icon = (service.icon && service.icon !== 'fa-star') ? service.icon
        : (/floral|flower|rose|arch|spa/.test(theme) ? 'fa-spa'
          : /cinema|movie|film|screen/.test(theme) ? 'fa-film'
          : /table|dinner|utensil|picnic|dining/.test(theme) ? 'fa-utensils'
          : ['fa-utensils', 'fa-spa', 'fa-film'][index % 3]);
      const card = document.createElement('div');
      card.className = 'service-card-modern';
      card.innerHTML = `
        <div class="service-img-box"><img loading="lazy" decoding="async" alt=""></div>
        <div class="service-body">
          <div class="service-icon-pill"><i class="fa-solid"></i></div>
          <h3></h3>
          <p class="service-desc"></p>
          <a class="service-link">Reserve this experience <i class="fa-solid fa-chevron-right"></i></a>
        </div>`;
      const cardImg = card.querySelector('img');
      cardImg.src = img;
      cardImg.alt = title;
      cardImg.addEventListener('error', function handleImageError() {
        this.removeEventListener('error', handleImageError);
        this.src = fallback.image;
      });
      card.querySelector('.service-icon-pill i').className = 'fa-solid ' + icon;
      card.querySelector('h3').textContent = title;
      card.querySelector('.service-desc').textContent = desc;
      var sLink = card.querySelector('.service-link');
      if (sLink) {
        const chosenImage = img;
        const isSelected = selectedReservationServices.has(title);
        sLink.href = '#sorellaReservationPanel';
        sLink.innerHTML = isSelected ? 'Selected <i class="fa-solid fa-check" aria-hidden="true"></i>' : 'Select this experience <i class="fa-solid fa-plus" aria-hidden="true"></i>';
        sLink.classList.toggle('is-selected', isSelected);
        sLink.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
        sLink.addEventListener('click', function(event) {
          event.preventDefault();
          if (selectedReservationServices.has(title)) selectedReservationServices.delete(title);
          else selectedReservationServices.set(title, { title: title, image: chosenImage });
          renderServices();
          updateSorellaReservationPanel();
          if (selectedReservationServices.size && reservationPanel) reservationPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        });
      }
      servicesGrid.appendChild(card);
    });
  }
  var serviceSearchInputs = Array.prototype.slice.call(document.querySelectorAll('[data-service-search]'));
  serviceSearchInputs.forEach(function(input){ input.addEventListener('input', function(){ serviceSearchQuery = this.value || ''; serviceSearchInputs.forEach(function(other){ if(other !== input && other.value !== serviceSearchQuery) other.value = serviceSearchQuery; }); renderServices(); }); });

  var navServiceSearch = document.getElementById('navServiceSearch');
  var navSearchScrolled = false;
  if (navServiceSearch) {
    navServiceSearch.addEventListener('focus', function(){ navSearchScrolled = false; });
    navServiceSearch.addEventListener('input', function(){
      if (this.value.trim() && !navSearchScrolled) {
        navSearchScrolled = true;
        var experiences = document.getElementById('experiences');
        if (experiences) experiences.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  }

  var hpSearchToggle = document.getElementById('hpSearchToggle');
  if (hpSearchToggle) {
    hpSearchToggle.addEventListener('click', function(){
      var nav = document.getElementById('navbar');
      if (!nav) return;
      var open = nav.classList.toggle('search-open');
      this.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open && navServiceSearch) setTimeout(function(){ navServiceSearch.focus(); }, 60);
    });
    document.addEventListener('keydown', function(e){
      if (e.key === 'Escape') {
        var nav = document.getElementById('navbar');
        if (nav) nav.classList.remove('search-open');
        hpSearchToggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  // 7. Category Filter Buttons
  const catBtns = document.querySelectorAll('.cat-btn');
  catBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      catBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentFilter = btn.getAttribute('data-filter');
      visibleCount = 8;
      renderGallery();
    });
  });

  // 8. "See More" Button Event
  if (seeMoreBtn) {
    seeMoreBtn.addEventListener('click', () => {
      visibleCount += 8;
      renderGallery();
    });
  }

  // Search deep link from other pages: /?q=…#experiences
  try {
    var initialQuery = new URLSearchParams(location.search).get('q');
    if (initialQuery) {
      serviceSearchQuery = initialQuery;
      serviceSearchInputs.forEach(function (input) { input.value = initialQuery; });
      renderServices();
      if (location.hash === '#experiences') {
        var experiencesSection = document.getElementById('experiences');
        if (experiencesSection) setTimeout(function () { experiencesSection.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 120);
      }
    }
  } catch (_) {}

  // Initial Render + async Firestore enhancement (safe fallbacks)
  renderServices();
  renderGallery();
  Promise.resolve().then(async () => {
    const [svc, gal] = await Promise.all([loadServicesFromFirestore(), loadGalleryFromFirestore()]);
    if (svc) { servicesDataset = svc.map(s => ({...s, title: s.name || s.title, image: s.imageUrl || s.image, icon: s.icon || 'fa-star'})); renderServices(); }
    if (gal) { galleryDataset = gal; renderGallery(); }
  }).catch(() => {});

  // Send the selected service names and their image links to the Sorella manager.
  const sorellaReservationForm = document.getElementById('sorellaReservationForm');
  if (sorellaReservationForm) {
    sorellaReservationForm.addEventListener('submit', function(event) {
      event.preventDefault();
      const feedback = document.getElementById('sorellaReservationFeedback');
      if (!selectedReservationServices.size) {
        if (feedback) feedback.textContent = 'Please select at least one service above.';
        return;
      }
      const formData = new FormData(sorellaReservationForm);
      const customerName = String(formData.get('customerName') || '').trim();
      const preferredDate = String(formData.get('preferredDate') || '').trim();
      const customerMessage = String(formData.get('customerMessage') || '').trim();
      if (!customerName || !preferredDate) return;
      const chosen = Array.from(selectedReservationServices.values());
      const lines = [
        'Hello Sorella Picnics Manager,',
        '',
        'I would like to request a reservation.',
        'Name: ' + customerName,
        'Preferred date: ' + preferredDate,
        '',
        'Selected services:'
      ];
      chosen.forEach(function(item, index) {
        lines.push((index + 1) + '. ' + item.title);
        lines.push('Photo: ' + item.image);
      });
      if (customerMessage) lines.push('', 'Occasion / special requests: ' + customerMessage);
      lines.push('', 'Please let me know availability and the next steps. Thank you.');
      lines.push('', 'This is a reservation request, not a confirmed booking.');
      const whatsappUrl = 'https://wa.me/' + SORELLA_MANAGER_WHATSAPP + '?text=' + encodeURIComponent(lines.join('\n'));
      window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
      if (feedback) feedback.textContent = 'WhatsApp opened with your reservation request. Review it and tap Send to contact the manager.';
    });
  }
  updateSorellaReservationPanel();

  // Lightbox functionality
  const lightboxModal = document.getElementById('lightboxModal');
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxClose = document.getElementById('lightboxClose');

  function openLightbox(imgSrc, title) {
    if (!lightboxModal || !lightboxImg) return;
    lightboxImg.src = imgSrc;
    lightboxImg.alt = title;
    lightboxModal.classList.add('active');
  }

  if (lightboxClose) {
    lightboxClose.addEventListener('click', () => {
      lightboxModal.classList.remove('active');
    });
  }
});
