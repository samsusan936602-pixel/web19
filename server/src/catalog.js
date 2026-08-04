export class CheckoutValidationError extends Error {}

export function createCatalogue(products) {
  const byId = new Map(products.map(product => [product.id, product]));

  return {
    priceCart(items) {
      if (!Array.isArray(items) || items.length === 0) {
        throw new CheckoutValidationError('Cart is empty');
      }

      return items.map(({ productId, quantity, variants = {} }) => {
        const product = byId.get(productId);
        if (!product) {
          throw new CheckoutValidationError(`Unknown product: ${productId}`);
        }
        if (!Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
          throw new CheckoutValidationError('Invalid quantity');
        }

        const definitions = new Map((product.variants || []).map(definition => [definition.name, definition.options]));
        for (const [name, value] of Object.entries(variants)) {
          if (!definitions.has(name) || !definitions.get(name).includes(value)) {
            throw new CheckoutValidationError(`Invalid value for ${name}`);
          }
        }
        for (const name of definitions.keys()) {
          if (!variants[name]) {
            throw new CheckoutValidationError(`Missing variant: ${name}`);
          }
        }

        return {
          productId: product.id,
          name: product.name,
          quantity,
          unitAmount: Math.round(product.price * 100),
          variants
        };
      });
    }
  };
}
