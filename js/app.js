/* ============================================
   LensVault — App Entry Point
   ============================================ */

// Global config
window.LENSVAULT_CONFIG = {
  apiBaseUrl: '/api',
  useMock: true,
};

// Toast notification
function showToast(message, type = 'success') {
  const container = document.querySelector('.toast-container');
  if (!container) {
    const c = document.createElement('div');
    c.className = 'toast-container';
    document.body.appendChild(c);
  }
  const container2 = document.querySelector('.toast-container');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;

  const icon = type === 'success'
    ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 6L9 17l-5-5"/></svg>'
    : '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M15 9l-6 6M9 9l6 6"/></svg>';

  toast.innerHTML = `${icon}<span>${message}</span>`;
  container2.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('removing');
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}
window.showToast = showToast;

// Page transition
function initPageTransition() {
  document.body.classList.add('page-transition');

  document.querySelectorAll('a[href]').forEach(link => {
    const href = link.getAttribute('href');
    if (!href || href.startsWith('#') || href.startsWith('http') || href.startsWith('mailto:') || href.startsWith('tel:')) return;
    if (link.target === '_blank') return;

    link.addEventListener('click', (e) => {
      e.preventDefault();
      document.body.style.opacity = '0';
      document.body.style.transition = 'opacity 0.2s';
      setTimeout(() => {
        window.location.href = href;
      }, 200);
    });
  });
}

// Update cart badge on load
function updateCartBadge() {
  const count = Storage.getCartCount();
  document.querySelectorAll('.cart-badge').forEach(badge => {
    badge.textContent = count;
    badge.style.display = count > 0 ? 'flex' : 'none';
  });
}

// Init on DOM ready
document.addEventListener('DOMContentLoaded', () => {
  initPageTransition();
  updateCartBadge();

  // Re-init reveal observer for dynamically loaded content
  setTimeout(() => {
    if (AnimationUtil.revealObserver) {
      document.querySelectorAll('.reveal:not(.revealed)').forEach(el => {
        AnimationUtil.revealObserver.observe(el);
      });
    }
  }, 500);
});
