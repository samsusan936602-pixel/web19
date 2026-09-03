/* LensVault — checkout placeholder while a new payment gateway is selected. */

function escapeHtml(value) {
  return String(value || '').replace(/[&<>"']/g, function(character) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character];
  });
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

  var subtotal = cart.items.reduce(function(total, item) { return total + (item.price * item.quantity); }, 0);
  var shipping = subtotal > 75 ? 0 : 6.99;
  document.getElementById('checkoutItems').innerHTML = cart.items.map(function(item) {
    return '<div class="order-summary-item"><img src="' + escapeHtml(item.image) + '" alt="' + escapeHtml(item.name) + '"><div class="order-summary-item-info"><div class="order-summary-item-name">' + escapeHtml(item.name) + '</div><div class="order-summary-item-qty">Qty: ' + item.quantity + '</div></div><div class="order-summary-item-price">' + FormatUtil.price(item.price * item.quantity) + '</div></div>';
  }).join('');
  document.getElementById('checkoutSubtotal').textContent = FormatUtil.price(subtotal);
  document.getElementById('checkoutShipping').textContent = shipping === 0 ? 'Free' : FormatUtil.price(shipping);
  document.getElementById('checkoutTotal').textContent = FormatUtil.price(subtotal + shipping);
}

document.addEventListener('DOMContentLoaded', function() {
  if (document.getElementById('checkoutLayout')) renderCheckout();
});
