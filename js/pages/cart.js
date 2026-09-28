/* ============================================
   LensVault — Cart Page Logic
   ============================================ */

function renderCartPage() {
  var cart = Storage.getCart();
  var container = document.getElementById('cartListContainer');
  if (!container) return;
  if (cart.items.length === 0) {
    container.innerHTML = '<div style="text-align:center;padding:var(--space-4xl);"><h2>Your cart is empty</h2><p style="margin:var(--space-md) 0 var(--space-lg);">Discover premium accessories for your photography gear.</p><a href="shop.html" class="btn btn-primary">Browse Products</a></div>';
    var sb = document.getElementById('cartSummaryBox'); if (sb) sb.style.display = 'none'; return;
  }
  container.innerHTML = '<div class="cart-list-header"><span>Product</span><span>Price</span><span>Quantity</span><span>Total</span><span></span></div>' +
    cart.items.map(function(item) {
      return '<div class="cart-list-item"><div class="cart-list-product"><img src="' + item.image + '" alt="' + item.name + '"><div><div style="font-weight:500;color:var(--text-primary);">' + item.name + '</div></div></div>' +
        '<span style="font-family:var(--font-mono);color:var(--text-secondary);">' + FormatUtil.price(item.price) + '</span>' +
        '<div class="quantity-selector"><button onclick="updateCartPageQty(\'' + item.id + '\', ' + (item.quantity - 1) + ')">-</button><input type="number" value="' + item.quantity + '" min="1" onchange="updateCartPageQty(\'' + item.id + '\', this.value)" style="width:50px;text-align:center;border:none;background:transparent;font-family:var(--font-mono);"><button onclick="updateCartPageQty(\'' + item.id + '\', ' + (item.quantity + 1) + ')">+</button></div>' +
        '<span style="font-family:var(--font-mono);color:var(--accent);font-weight:600;">' + FormatUtil.price(item.price * item.quantity) + '</span>' +
        '<button class="cart-item-remove" onclick="removeCartPageItem(\'' + item.id + '\')" style="font-size:var(--fs-small);">Remove</button></div>';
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
