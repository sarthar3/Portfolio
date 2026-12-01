/* -------------------------------------------------------------
   MAIN SINGLE-PAGE INTERACTIVE SCRIPTS (Tharun R Portfolio)
   Controls navigation scroll-spy, mobile drawer, project filters,
   contact form, viewport animations & theme toggle
   ------------------------------------------------------------- */

document.addEventListener('DOMContentLoaded', () => {
  // 1. Mobile Hamburger Toggle
  const hamburger = document.getElementById('hamburger');
  const mobileNavOverlay = document.getElementById('mobileNavOverlay');

  const closeMobileMenu = () => {
    if (!hamburger || !mobileNavOverlay) return;
    hamburger.classList.remove('open');
    mobileNavOverlay.classList.remove('open');
    document.body.style.overflow = '';
  };

  if (hamburger && mobileNavOverlay) {
    hamburger.addEventListener('click', () => {
      hamburger.classList.toggle('open');
      mobileNavOverlay.classList.toggle('open');
      document.body.style.overflow = mobileNavOverlay.classList.contains('open') ? 'hidden' : '';
    });

    mobileNavOverlay.querySelectorAll('nav a').forEach(link => {
      link.addEventListener('click', closeMobileMenu);
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && mobileNavOverlay.classList.contains('open')) {
        closeMobileMenu();
      }
    });
  }

  // 2. Top Nav Scroll Styling & Scroll-Spy Active Link Highlighting
  const topNav = document.getElementById('topNav');
  const sections = Array.from(document.querySelectorAll('section.scroll-section[id]'));
  const navLinks = Array.from(document.querySelectorAll('.top-nav-link, .mobile-nav a'));

  const setActiveLink = (sectionId) => {
    navLinks.forEach(link => {
      const target = link.getAttribute('href');
      if (target === `#${sectionId}`) {
        link.classList.add('active');
      } else {
        link.classList.remove('active');
      }
    });
  };

  const updateScrollState = () => {
    if (topNav) {
      topNav.classList.toggle('scrolled', window.scrollY > 20);
    }

    if (sections.length === 0) return;

    // If user scrolled to the very bottom, activate the last section (Contact)
    const nearBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 40;
    if (nearBottom) {
      setActiveLink(sections[sections.length - 1].id);
      return;
    }

    const offset = 140;
    let activeId = sections[0].id;
    for (const sec of sections) {
      const rect = sec.getBoundingClientRect();
      if (rect.top <= offset) {
        activeId = sec.id;
      }
    }
    setActiveLink(activeId);
  };

  window.addEventListener('scroll', updateScrollState, { passive: true });
  updateScrollState();

  // Smooth instant highlight on nav click
  navLinks.forEach(link => {
    link.addEventListener('click', () => {
      const href = link.getAttribute('href') || '';
      if (href.startsWith('#')) {
        setActiveLink(href.slice(1));
      }
    });
  });

  // 3. Fade Animations on Viewport Entry
  const animElements = document.querySelectorAll('.animate-fade-up, .animate-fade-left, .animate-fade-right');

  const scrollObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.style.animationPlayState = 'running';
        scrollObserver.unobserve(entry.target);
      }
    });
  }, {
    threshold: 0.05,
    rootMargin: '0px 0px -20px 0px'
  });

  animElements.forEach(el => {
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight) {
      el.style.animationPlayState = 'running';
    } else {
      el.style.animationPlayState = 'paused';
      scrollObserver.observe(el);
    }
  });

  // 4. Project Filter & Compact Collapse Logic
  const filterBtns = document.querySelectorAll('.filter-btn');
  const projectCards = Array.from(document.querySelectorAll('.project-card'));
  const toggleProjectsBtn = document.getElementById('toggleProjectsBtn');
  const INITIAL_VISIBLE_PROJECTS = 6;
  let projectsExpanded = false;

  const applyProjectView = (filter) => {
    const isAll = filter === 'all';
    projectCards.forEach((card, index) => {
      const tags = card.dataset.tags || '';
      const matches = isAll || tags.includes(filter);
      const collapsed = isAll && !projectsExpanded && index >= INITIAL_VISIBLE_PROJECTS;

      card.classList.toggle('project-collapsed', collapsed);
      card.style.display = matches && !collapsed ? '' : 'none';
      if (matches && !collapsed) {
        card.style.animationPlayState = 'running';
      }
    });

    if (toggleProjectsBtn) {
      if (isAll && projectCards.length > INITIAL_VISIBLE_PROJECTS) {
        toggleProjectsBtn.style.display = '';
        const remaining = projectCards.length - INITIAL_VISIBLE_PROJECTS;
        toggleProjectsBtn.textContent = projectsExpanded
          ? 'Show Fewer Projects ↑'
          : `Show All ${projectCards.length} Projects (${remaining} More) ↓`;
      } else {
        toggleProjectsBtn.style.display = 'none';
      }
    }
  };

  if (projectCards.length > 0) {
    applyProjectView('all');

    filterBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        filterBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        applyProjectView(btn.dataset.filter || 'all');
      });
    });

    if (toggleProjectsBtn) {
      toggleProjectsBtn.addEventListener('click', () => {
        projectsExpanded = !projectsExpanded;
        applyProjectView('all');
      });
    }
  }

  // 5. Contact Form Mailto Handler
  const contactForm = document.getElementById('contactForm');
  if (contactForm) {
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('contact-name').value;
      const email = document.getElementById('contact-email-input').value;
      const subject = document.getElementById('contact-subject').value || 'Portfolio Contact';
      const message = document.getElementById('contact-message').value;
      const body = `Hi Tharun,\n\nMy name is ${name} (${email}).\n\n${message}`;
      window.location.href = `mailto:sarveshtharun3388@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    });
  }

  // 6. Theme Toggle Logic
  const themeToggle = document.getElementById('themeToggle');
  const themeToggleMobile = document.getElementById('themeToggleMobile');

  const isDark = localStorage.getItem('theme') === 'dark';
  if (isDark) {
    document.body.classList.add('dark-mode');
    document.documentElement.classList.add('dark-mode');
  } else {
    document.body.classList.remove('dark-mode');
    document.documentElement.classList.remove('dark-mode');
  }

  const toggleTheme = () => {
    const wasDark = document.body.classList.contains('dark-mode');
    if (wasDark) {
      document.body.classList.remove('dark-mode');
      document.documentElement.classList.remove('dark-mode');
      localStorage.setItem('theme', 'light');
    } else {
      document.body.classList.add('dark-mode');
      document.documentElement.classList.add('dark-mode');
      localStorage.setItem('theme', 'dark');
    }
  };

  if (themeToggle) themeToggle.addEventListener('click', toggleTheme);
  if (themeToggleMobile) themeToggleMobile.addEventListener('click', toggleTheme);
});
