/* ============================================
   LensVault — Cart Page Logic
   ============================================ */

function renderCartPage() {
  var cart = Storage.getCart();
  var container = document.getElementById('cartListContainer');
  if (!container) return;
  if (cart.items.length === 0) {
    container.innerHTML = '<div data-style-key="744b0af3d964"><h2>Your cart is empty</h2><p data-style-key="81570d704007">Discover premium accessories for your photography gear.</p><a href="shop.html" class="btn btn-primary">Browse Products</a></div>';
    var sb = document.getElementById('cartSummaryBox'); if (sb) sb.style.display = 'none'; return;
  }
  container.innerHTML = '<div class="cart-list-header"><span>Product</span><span>Price</span><span>Quantity</span><span>Total</span><span></span></div>' +
    cart.items.map(function(item) {
      return '<div class="cart-list-item"><div class="cart-list-product"><img src="' + item.image + '" alt="' + item.name + '"><div><div data-style-key="68753a2886d5">' + item.name + '</div></div></div>' +
        '<span data-style-key="461f867d8184">' + FormatUtil.price(item.price) + '</span>' +
        '<div class="quantity-selector"><button data-handler-click="updateCartPageQty(\'' + item.id + '\', ' + (item.quantity - 1) + ')">-</button><input type="number" value="' + item.quantity + '" min="1" data-handler-change="updateCartPageQty(\'' + item.id + '\', this.value)" data-style-key="2e85a784c8b7"><button data-handler-click="updateCartPageQty(\'' + item.id + '\', ' + (item.quantity + 1) + ')">+</button></div>' +
        '<span data-style-key="34d7b577cd96">' + FormatUtil.price(item.price * item.quantity) + '</span>' +
        '<button class="cart-item-remove" data-handler-click="removeCartPageItem(\'' + item.id + '\')" data-style-key="94fd51ba92ab">Remove</button></div>';
    }).join('');
  document.getElementById('cartSummaryBox').style.display = '';
  updateCartSummary();
}

function updateCartPageQty(itemId, qty) { qty = Math.min(100, Math.max(1, parseInt(qty, 10) || 1)); Storage.updateCartItem(itemId, qty); renderCartPage(); updateCartBadge(); }
function removeCartPageItem(itemId) { Storage.removeFromCart(itemId); renderCartPage(); updateCartBadge(); showToast('Item removed from cart'); }

function updateCartSummary() {
  var totals = Storage.getCartTotal();
  var cart = Storage.getCart();
  document.getElementById('summarySubtotal').textContent = FormatUtil.price(totals.subtotal);
  document.getElementById('summaryShipping').textContent = totals.shipping === 0 ? 'Free' : FormatUtil.price(totals.shipping);
  document.getElementById('summaryTax').textContent = FormatUtil.price(0);
  if (cart.coupon) { document.getElementById('summaryDiscount').textContent = '-' + FormatUtil.price(totals.discount); document.getElementById('discountRow').style.display = 'flex'; }
  document.getElementById('summaryTotal').textContent = FormatUtil.price(totals.total + totals.shipping);
}

function applyCoupon() {
  var code = document.getElementById('couponCode').value.trim();
  if (!code) return;
  if (code.toUpperCase() === 'VAULT10') { Storage.applyCoupon({ code: code, discount: 0.10, type: 'percentage' }); showToast('Coupon applied: 10% off'); updateCartSummary(); }
  else { showToast('Invalid coupon code', 'error'); }
}

document.addEventListener('DOMContentLoaded', function() { if (document.getElementById('cartListContainer')) { renderCartPage(); } });
