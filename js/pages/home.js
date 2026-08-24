/* ============================================
   LensVault — Home Page Logic
   ============================================ */

async function loadHomeProducts() {
  var products = window.LensVaultProducts || [];
  if (products.length === 0) { await new Promise(function(r) { setTimeout(r, 500); }); return loadHomeProducts(); }

  var featured = [];
  ['camera-organization', 'photo-studio', 'travel-photography'].forEach(function(cat) {
    var catProducts = products.filter(function(p) { return p.category === cat; }).slice(0, 3);
    featured.push.apply(featured, catProducts);
  });

  var featuredContainer = document.getElementById('featuredProducts');
  if (featuredContainer) { featuredContainer.innerHTML = featured.slice(0, 8).map(function(p) { return renderProductCard(p); }).join(''); }

  if (AnimationUtil.revealObserver) { document.querySelectorAll('.reveal:not(.revealed)').forEach(function(el) { AnimationUtil.revealObserver.observe(el); }); }

  var statNumbers = document.querySelectorAll('.stat-number[data-count]');
  statNumbers.forEach(function(el) { var target = parseInt(el.getAttribute('data-count')); AnimationUtil.animateCounter(el, target, 2000); });
}

document.addEventListener('DOMContentLoaded', function() { if (document.getElementById('featuredProducts')) { loadHomeProducts(); } });
