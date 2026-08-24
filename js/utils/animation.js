/* ============================================
   LensVault — Animation Utilities
   ============================================ */

const AnimationUtil = {
  // Intersection Observer for reveal animations
  revealObserver: null,

  initReveal() {
    if (this.revealObserver) return;

    this.revealObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('revealed');
          this.revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });

    // Observe all reveal elements
    document.querySelectorAll('.reveal').forEach(el => {
      this.revealObserver.observe(el);
    });
  },

  // Counter animation
  animateCounter(element, target, duration = 2000) {
    const start = 0;
    const startTime = performance.now();

    const update = (currentTime) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const easeOut = 1 - Math.pow(1 - progress, 3);
      const current = Math.floor(start + (target - start) * easeOut);
      element.textContent = current.toLocaleString();

      if (progress < 1) {
        requestAnimationFrame(update);
      } else {
        element.textContent = target.toLocaleString();
      }
    };

    requestAnimationFrame(update);
  },

  // Magnetic button effect
  initMagneticButtons() {
    document.querySelectorAll('.magnetic-btn').forEach(btn => {
      btn.addEventListener('mousemove', (e) => {
        const rect = btn.getBoundingClientRect();
        const x = e.clientX - rect.left - rect.width / 2;
        const y = e.clientY - rect.top - rect.height / 2;
        btn.style.transform = `translate(${x * 0.2}px, ${y * 0.2}px)`;
      });
      btn.addEventListener('mouseleave', () => {
        btn.style.transform = '';
      });
    });
  },

  // Scroll progress bar
  initScrollProgress() {
    const progressBar = document.querySelector('.scroll-progress');
    if (!progressBar) return;

    const update = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const progress = (scrollTop / docHeight) * 100;
      progressBar.style.width = `${progress}%`;
    };

    window.addEventListener('scroll', update, { passive: true });
    update();
  },

  // Header scroll effect
  initHeaderScroll() {
    const header = document.querySelector('.site-header');
    if (!header) return;

    let lastScroll = 0;
    window.addEventListener('scroll', () => {
      const currentScroll = window.scrollY;
      if (currentScroll > 50) {
        header.classList.add('scrolled');
      } else {
        header.classList.remove('scrolled');
      }
      lastScroll = currentScroll;
    }, { passive: true });
  },

  // Parallax effect
  initParallax() {
    document.querySelectorAll('.parallax-element').forEach(el => {
      const speed = parseFloat(el.dataset.parallaxSpeed) || 0.5;
      window.addEventListener('scroll', () => {
        const scrolled = window.scrollY;
        const offset = scrolled * speed;
        el.style.transform = `translateY(${offset}px)`;
      }, { passive: true });
    });
  },

  // Hero text animation
  animateHeroText() {
    const heroTitle = document.querySelector('.hero-title');
    if (!heroTitle) return;

    const words = heroTitle.innerHTML.split(' ');
    heroTitle.innerHTML = words.map((word, i) => {
      return `<span class="hero-text-word" style="animation-delay: ${i * 0.1}s">${word}</span>`;
    }).join(' ');
  },

  // Init all
  initAll() {
    this.initReveal();
    this.initMagneticButtons();
    this.initScrollProgress();
    this.initHeaderScroll();
    this.initParallax();
    this.animateHeroText();
  },
};

// Auto-init on DOM ready
document.addEventListener('DOMContentLoaded', () => {
  AnimationUtil.initAll();
});
