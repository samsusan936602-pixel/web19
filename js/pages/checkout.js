/* DANNY ARVEX — Stripe Embedded Checkout */

function escapeHtml(value) {
  return String(value || '').replace(/[&<>"']/g, function(character) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character];
  });
}

function renderOrderSummary(cart) {
  var container = document.getElementById('checkoutItems');
  var subtotal = cart.items.reduce(function(total, item) { return total + (item.price * item.quantity); }, 0);
  var shipping = subtotal > 75 ? 0 : 6.99;

  container.innerHTML = cart.items.map(function(item) {
    return '<div class="order-summary-item"><img src="' + escapeHtml(item.image) + '" alt="' + escapeHtml(item.name) + '"><div class="order-summary-item-info"><div class="order-summary-item-name">' + escapeHtml(item.name) + '</div><div class="order-summary-item-qty">Qty: ' + item.quantity + '</div></div><div class="order-summary-item-price">' + FormatUtil.price(item.price * item.quantity) + '</div></div>';
  }).join('');
  document.getElementById('checkoutSubtotal').textContent = FormatUtil.price(subtotal);
  document.getElementById('checkoutShipping').textContent = shipping === 0 ? 'Free' : FormatUtil.price(shipping);
}

function showCheckoutError(message) {
  var error = document.getElementById('checkoutError');
  error.textContent = message;
  error.hidden = false;
}

async function readJson(response) {
  var body = await response.json();
  if (!response.ok) throw new Error(body.message || 'Unable to start secure checkout.');
  return body;
}

async function mountEmbeddedCheckout(cart) {
  try {
    var sessionResponse = await fetch('/api/checkout/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: cart.items.map(function(item) {
          return { productId: item.productId, quantity: item.quantity, variants: item.variants || {} };
        })
      })
    });
    var session = await readJson(sessionResponse);
    var publicConfig = await readJson(await fetch('/api/public-config'));
    if (!window.Stripe) throw new Error('Secure payment could not be loaded. Please refresh the page.');

    var stripe = Stripe(publicConfig.stripePublishableKey);
    var checkout = await stripe.initEmbeddedCheckout({ clientSecret: session.clientSecret });
    checkout.mount('#stripe-checkout');
  } catch (error) {
    showCheckoutError(error.message || 'Unable to start secure checkout.');
  }
}

function renderCheckout() {
  var cart = Storage.getCart();
  var empty = document.getElementById('checkoutEmpty');
  var layout = document.getElementById('checkoutLayout');
  if (!cart.items.length) {
    empty.hidden = false;
    layout.hidden = true;
    return;
  }

  renderOrderSummary(cart);
  mountEmbeddedCheckout(cart);
}

document.addEventListener('DOMContentLoaded', function() {
  if (document.getElementById('checkoutLayout')) renderCheckout();
});
