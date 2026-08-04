/* DANNY ARVEX — Stripe return status */

function renderOrderResult(status) {
  var title = document.getElementById('orderTitle');
  var message = document.getElementById('orderMessage');
  var lines = document.getElementById('orderLines');

  if (status.paymentStatus === 'paid') {
    title.textContent = 'Thank you — your payment is confirmed';
    message.textContent = 'Your order has been sent to our fulfillment team.';
    lines.textContent = status.lineItems.map(function(item) { return item.quantity + ' × ' + item.description; }).join(' · ');
  } else if (status.paymentStatus === 'unpaid') {
    title.textContent = 'Your payment is still processing';
    message.textContent = 'We will email you when Stripe confirms your payment.';
  } else {
    title.textContent = 'We could not confirm this order';
    message.textContent = 'Please return to checkout or contact support@dannyarvex.com.';
  }
}

(async function() {
  var sessionId = new URLSearchParams(window.location.search).get('session_id');
  if (!sessionId) {
    renderOrderResult({ paymentStatus: 'unavailable' });
    return;
  }

  try {
    var response = await fetch('/api/checkout/session-status?session_id=' + encodeURIComponent(sessionId));
    var status = await response.json();
    if (!response.ok) throw new Error(status.message);
    if (status.paymentStatus === 'paid') Storage.clearCart();
    renderOrderResult(status);
  } catch (_error) {
    renderOrderResult({ paymentStatus: 'unavailable' });
  }
}());
