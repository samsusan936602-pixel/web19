function escapeHtml(value) {
  return String(value || '').replace(/[&<>"']/g, character => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[character]));
}

function usd(amount) {
  return `$${((amount || 0) / 100).toFixed(2)}`;
}

function formatOrderHtml(session) {
  const items = session.line_items.data
    .map(item => `<li>${item.quantity} × ${escapeHtml(item.description)}: ${usd(item.amount_total)}</li>`)
    .join('');
  const address = session.shipping_details?.address || session.customer_details?.address || {};
  const destination = [
    session.shipping_details?.name,
    address.line1,
    address.line2,
    `${address.city || ''} ${address.state || ''} ${address.postal_code || ''}`.trim()
  ].filter(Boolean).map(escapeHtml).join('<br>');

  return `<h1>Paid order ${escapeHtml(session.id)}</h1><p>Customer: ${escapeHtml(session.customer_details?.email)}</p><p>Ship to:<br>${destination}</p><ul>${items}</ul><p>Shipping: ${usd(session.shipping_cost?.amount_total)}<br>Tax: ${usd(session.total_details?.amount_tax)}<br>Total: ${usd(session.amount_total)} ${escapeHtml(session.currency?.toUpperCase())}</p>`;
}

export function createNotifier({ apiKey, supportEmail, fetchFn = fetch }) {
  return {
    async sendPaidOrder(session) {
      const response = await fetchFn('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: { 'api-key': apiKey, 'content-type': 'application/json' },
        body: JSON.stringify({
          sender: { email: 'support@dannyarvex.com', name: 'DANNY ARVEX Orders' },
          to: [{ email: supportEmail }],
          subject: `Paid order ${session.id}`,
          htmlContent: formatOrderHtml(session)
        })
      });

      if (!response.ok) {
        throw new Error(`Brevo notification failed: ${response.status}`);
      }
    }
  };
}
