function fixedShippingRate(name, amount) {
  return {
    shipping_rate_data: {
      type: 'fixed_amount',
      display_name: name,
      fixed_amount: { amount, currency: 'usd' }
    }
  };
}

export function shippingOptions(subtotal) {
  return [
    fixedShippingRate('Standard shipping', subtotal > 7500 ? 0 : 699),
    fixedShippingRate('Express shipping', 1499),
    fixedShippingRate('Overnight shipping', 2999)
  ];
}
