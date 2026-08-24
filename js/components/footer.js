/* ============================================
   LensVault — Footer Component
   Real payment brand SVG icons from simpleicons.org
   ============================================ */

function renderFooter() {
  var footerHTML = '<footer class="site-footer"><div class="container"><div class="footer-grid">' +
    '<div class="footer-brand"><h3>Lens<span style="color:var(--accent);">Vault</span></h3><p>Premium accessories for creators. Organize your gear, elevate your studio, and travel with confidence.</p>' +
    '<address class="footer-business"><strong>DANNY ARVEX LLC</strong><span>11001 W 120th Ave, Suite 400<br>Broomfield, CO 80021</span><a href="mailto:support@dannyarvex.com">support@dannyarvex.com</a></address>' +
    '</div>' +
    '<div class="footer-col"><h4>Shop</h4><ul><li><a href="shop.html?category=camera-organization">Camera Organization</a></li><li><a href="shop.html?category=photo-studio">Photo Studio</a></li><li><a href="shop.html?category=travel-photography">Travel Photography</a></li><li><a href="shop.html">All Products</a></li></ul></div>' +
    '<div class="footer-col"><h4>Company</h4><ul><li><a href="about.html">About Us</a></li><li><a href="contact.html">Contact</a></li><li><a href="returns.html">Returns</a></li><li><a href="privacy.html">Privacy Policy</a></li><li><a href="terms.html">Terms of Service</a></li></ul></div>' +
    '<div class="footer-col"><h4>Support</h4><ul><li><a href="contact.html">Help Center</a></li><li><a href="returns.html">Shipping &amp; Returns</a></li><li><a href="contact.html">Track Order</a></li><li><a href="contact.html">FAQ</a></li></ul></div>' +
    '</div><div class="footer-bottom"><p>&copy; 2026 DANNY ARVEX LLC. All rights reserved.</p>' +
    '<div class="payment-icons" role="list" aria-label="Accepted payment methods">' +
    '<span class="payment-icon" role="listitem"><img class="payment-logo payment-logo--visa" src="images/icons/payment/visa.svg" alt="Visa"></span>' +
    '<span class="payment-icon" role="listitem"><img class="payment-logo payment-logo--mastercard" src="images/icons/payment/mastercard.svg" alt="Mastercard"></span>' +
    '<span class="payment-icon" role="listitem"><img class="payment-logo payment-logo--amex" src="images/icons/payment/amex.svg" alt="American Express"></span>' +
    '<span class="payment-icon" role="listitem"><img class="payment-logo payment-logo--discover" src="images/icons/payment/discover.svg" alt="Discover"></span>' +
    '<span class="payment-icon" role="listitem"><img class="payment-logo payment-logo--paypal" src="images/icons/payment/paypal.svg" alt="PayPal"></span>' +
    '<span class="payment-icon" role="listitem"><img class="payment-logo payment-logo--applepay" src="images/icons/payment/applepay.svg" alt="Apple Pay"></span>' +
    '<span class="payment-icon" role="listitem"><img class="payment-logo payment-logo--googlepay" src="images/icons/payment/googlepay.svg" alt="Google Pay"></span>' +
    '<span class="payment-icon" role="listitem"><img class="payment-logo payment-logo--shoppay" src="images/icons/payment/shoppay.svg" alt="Shop Pay"></span>' +
    '</div></div></div></footer>';

  document.body.insertAdjacentHTML('beforeend', footerHTML);
}
