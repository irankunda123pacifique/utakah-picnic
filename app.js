// Comprehensive Portfolio Data Source featuring local user images
const galleryData = [
  { id: 1, category: 'tables', title: 'Sunset Candlelight Picnic Setting', tag: 'Table Setting', img: 'SaveClip.App_681070861_18321655057264913_5078417580691169709_n.jpg' },
  { id: 2, category: 'floral', title: 'Bohemian Garden Floral Decor', tag: 'Floral Styling', img: 'SaveClip.App_681774402_18321655048264913_1100819700525904591_n.jpg' },
  { id: 3, category: 'cinema', title: 'Cosy Evening Garden Cinema Setup', tag: 'Garden Cinema', img: 'SaveClip.App_683420047_18321655039264913_7969217272899394961_n.jpg' },
  { id: 4, category: 'tables', title: 'Luxury Intimate Celebration Setup', tag: 'Table Setting', img: 'SaveClip.App_684999732_18321655084264913_480222557042428883_n.jpg' },
  { id: 5, category: 'floral', title: 'Elegant Floral Birthday Arch', tag: 'Floral Styling', img: 'SaveClip.App_650039724_17938809207174885_1033418786220352694_n.jpg' },
  { id: 6, category: 'cinema', title: 'Romantic Outdoor Film Night Lounge', tag: 'Garden Cinema', img: 'SaveClip.App_652678572_17964969255049674_4365298592662604547_n.jpg' },
  { id: 7, category: 'tables', title: 'Custom Candlelight Dining Setup', tag: 'Table Setting', img: 'SaveClip.App_655573242_18081283250373992_5678729420767959907_n.jpg' },
  { id: 8, category: 'floral', title: 'Chic Garden Reception Styling', tag: 'Floral Styling', img: 'SaveClip.App_660449604_18221257936315039_1273563735380399893_n.jpg' },
  { id: 9, category: 'tables', title: 'Bespoke Candlelit Table Setting', tag: 'Table Setting', img: 'hero.png' },
  { id: 10, category: 'floral', title: 'Blush Pink & Terra Cotta Arch', tag: 'Floral Styling', img: 'gallery2.png' },
  { id: 11, category: 'cinema', title: 'Garden Movie Night Lounge', tag: 'Garden Cinema', img: 'gallery1.png' },
  { id: 12, category: 'tables', title: 'Boho Low Wooden Picnic Dining', tag: 'Table Setting', img: 'SaveClip.App_681070861_18321655057264913_5078417580691169709_n.jpg' }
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
    hero_desc: 'Dutegura ameza asukuye yo ku rwego rwo hejuru, ibirori bya pikiniki z’urukundo, indabyo zishyashya, n’amasaha yo kurebera film mu busitani i Kigali.',
    btn_book_wa: 'Saba Serivisi Kuri WhatsApp (+250 798 644 524)',
    btn_explore: 'Reba Amafoto Yacu',
    stat_events: 'Ibirori Byateguwe',
    stat_reviews: 'Ubuhamya Bw’Abakiriya',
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
    hero_badge: 'Expériences En Plein Air De Luxe',
    hero_heading: 'Sublimez Vos Moments Spéciaux Avec',
    hero_desc: 'Nous concevons des décorations de table sur mesure, des pique-niques romantiques aux bougies, des arrangements floraux et du cinéma dans le jardin à Kigali.',
    btn_book_wa: 'Réserver via WhatsApp (+250 798 644 524)',
    btn_explore: 'Explorer Le Portfolio',
    stat_events: 'Événements Organisés',
    stat_reviews: 'Avis Clients',
    stat_location: '& Dans Tout Le Pays',
    caption_sunset: 'Configuration Romantique Au Coucher Du Soleil',
    service_sub: 'Ce Que Nous Faisons',
    service_title: 'Expériences Événementielles Sur Mesure',
    service_lead: 'Choisissez parmi nos forfaits sur mesure pour rendre vos événements inoubliables.'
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

let visibleCount = 10;
let currentFilter = 'all';

document.addEventListener('DOMContentLoaded', () => {
  // 1. Visitor Tracking Counter Logic
  let currentHits = parseInt(localStorage.getItem('utakah_visitor_count') || '1024');
  currentHits += 1;
  localStorage.setItem('utakah_visitor_count', currentHits.toString());
  
  const visitorCountEl = document.getElementById('visitorCount');
  if (visitorCountEl) {
    visitorCountEl.textContent = currentHits.toLocaleString();
  }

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
  }

  if (mobileToggle) {
    mobileToggle.addEventListener('click', () => {
      navLinks.classList.toggle('active');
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
  });
  // 5. Render Gallery Function (Merging static + Admin custom uploaded images)
  const galleryGrid = document.getElementById('galleryGrid');
  const seeMoreBtn = document.getElementById('seeMoreBtn');
  const gallerySection = document.getElementById('gallery');

  function renderGallery() {
    if (!galleryGrid) return;
    galleryGrid.innerHTML = '';

    const customUploaded = JSON.parse(localStorage.getItem('utakah_custom_gallery') || '[]');
    const deletedStaticIds = JSON.parse(localStorage.getItem('utakah_deleted_static') || '[]');
    
    const activeStatic = galleryData.filter(item => !deletedStaticIds.includes(item.id));
    const fullDataset = [...customUploaded, ...activeStatic];

    const filtered = currentFilter === 'all' 
      ? fullDataset 
      : fullDataset.filter(item => item.category === currentFilter);

    const itemsToShow = filtered.slice(0, visibleCount);

    itemsToShow.forEach(item => {
      const card = document.createElement('div');
      card.className = 'gallery-card';
      card.setAttribute('data-category', item.category);
      card.innerHTML = `
        <img src="${item.img}" alt="${item.title}" loading="lazy">
        <div class="gallery-card-overlay">
          <span class="gallery-card-tag">${item.tag}</span>
          <h3 class="gallery-card-title">${item.title}</h3>
        </div>
      `;

      card.addEventListener('click', () => {
        openLightbox(item.img, item.title);
      });

      galleryGrid.appendChild(card);
    });

    if (seeMoreBtn) {
      if (visibleCount >= filtered.length) {
        seeMoreBtn.style.display = 'none';
      } else {
        seeMoreBtn.style.display = 'inline-flex';
      }
    }
  }

  // 6. Service Cards Render
  const servicesGrid = document.getElementById('servicesGrid');

  function renderServices() {
    if (!servicesGrid) return;

    let savedServices = JSON.parse(localStorage.getItem('utakah_services') || 'null');
    if (!Array.isArray(savedServices) || savedServices.length === 0) {
      savedServices = defaultServices;
      localStorage.setItem('utakah_services', JSON.stringify(savedServices));
    }

    servicesGrid.innerHTML = savedServices.map((service) => `
      <div class="service-card-modern">
        <div class="service-img-box">
          <img src="${service.image}" alt="${service.title}">
        </div>
        <div class="service-body">
          <div class="service-icon-pill"><i class="fa-solid ${service.icon || 'fa-star'}"></i></div>
          <h3>${service.title}</h3>
          <p>${service.description}</p>
          <a href="https://wa.me/250798644524" target="_blank" class="service-link">Inquire Setup <i class="fa-solid fa-chevron-right"></i></a>
        </div>
      </div>
    `).join('');
  }

  // 7. Category Filter Buttons
  const catBtns = document.querySelectorAll('.cat-btn');
  catBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      catBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentFilter = btn.getAttribute('data-filter');
      visibleCount = 10;
      renderGallery();
    });
  });

  // 8. "See More" Button Event
  if (seeMoreBtn) {
    seeMoreBtn.addEventListener('click', () => {
      visibleCount += 10;
      renderGallery();
    });
  }

  // Initial Render
  renderServices();
  renderGallery();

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
