import { createHmac, timingSafeEqual } from 'node:crypto';
export class InputError extends Error {}
export const states='AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY'.split(' ');
export function quote(products, body) {
 if(!Array.isArray(body?.items)||!body.items.length||body.items.length>100) throw new InputError('Your cart is empty or too large.');
 const seen=new Set();
 const items=body.items.map(i=>{
  const p=products.find(p=>p.id===i?.productId);
  if(!p) throw new InputError('A product is unavailable. Please refresh your cart.');
  if(!Number.isInteger(i.quantity)||i.quantity<1||i.quantity>100) throw new InputError('Choose a quantity between 1 and 100.');
  const v=i.variants||{}; const variants={};
  if(typeof v!=='object'||Array.isArray(v)) throw new InputError('Please select valid product options.');
  for(const d of p.variants||[]) { if(!d.options.includes(v[d.name])) throw new InputError(`Please select ${d.name} for ${p.name}.`); variants[d.name]=v[d.name]; }
  if(Object.keys(v).some(k=>!(p.variants||[]).some(d=>d.name===k))) throw new InputError('Please select valid product options.');
  const id=p.id+JSON.stringify(variants); if(seen.has(id)) throw new InputError('Combine duplicate cart items before checkout.'); seen.add(id);
  return {productId:p.id,name:p.name,quantity:i.quantity,unitAmount:Math.round(p.price*100),variants};
 });
 const subtotal=items.reduce((s,i)=>s+i.quantity*i.unitAmount,0);
 if(!Number.isSafeInteger(subtotal)||subtotal<=0||subtotal>1000000) throw new InputError('Please contact support for this order.');
 const method=body.shipping||'standard';
 const shipping={standard:subtotal>7500?0:699,express:1499,overnight:2999}[method];
 if(shipping===undefined) throw new InputError('Select a shipping option.');
 const coupon=String(body.coupon||'').trim().toUpperCase();
 if(coupon&&coupon!=='VAULT10') throw new InputError('This coupon is not valid.');
 const discount=coupon?Math.round(subtotal*.1):0;
 return {items,subtotal,discount,shipping,shippingMethod:method,tax:0,total:subtotal-discount+shipping,currency:'USD'};
}
export function address(value,shipping=false) {
 const a={};
 for(const k of ['firstName','lastName','address','city','state','zip','country']) {a[k]=typeof value?.[k]==='string'?value[k].trim():''; if(!a[k]||a[k].length>60) throw new InputError(`Please complete the ${shipping?'shipping':'billing'} ${k} field.`);}
 a.country=a.country.toUpperCase(); a.state=a.state.toUpperCase();
 if(!/^[A-Z]{2}$/.test(a.country)) throw new InputError('Use a two-letter country code.');
 if(shipping&&a.country!=='US') throw new InputError('Shipping is available only within the United States.');
 if(a.country==='US') {
  if(!states.includes(a.state)) throw new InputError('US state must use a valid two-letter abbreviation.');
  if(!/^\d{5}(-\d{4})?$/.test(a.zip)||a.zip.startsWith('000')) throw new InputError('Enter a valid US ZIP code.');
 }
 return a;
}
export function verifySignature(body,header,key) {
 if(!/^[a-f\d]{128}$/i.test(key||'')||!/^sha512=[a-f\d]{128}$/i.test(header||'')) return false;
 // The key has hex characters, but the live gateway ping signs with those literal text bytes.
 const expected=createHmac('sha512',key).update(body).digest();
 return timingSafeEqual(expected,Buffer.from(header.slice(7),'hex'));
}
export function confirmedStatus(order,tx) {
 if(tx.order?.invoiceNumber!==order.invoice||Math.round(Number(tx.authAmount)*100)!==order.total||(tx.currencyCode&&tx.currencyCode!=='USD')) return 'reviewRequired';
 if(['FDSPendingReview','FDSAuthorizedPendingReview'].includes(tx.transactionStatus))return 'heldForReview';
 const allowed=['capturedPendingSettlement','settledSuccessfully','authorizedPendingCapture','heldForReview','underReview','voided','declined','fraud','expired','generalError','failedReview'];
 return allowed.includes(tx.transactionStatus)?tx.transactionStatus:'reviewRequired';
}
export const messages={
 created:'Ready for secure payment.',processing:'Your payment is being verified. Please do not submit another payment.',unknown:'Your payment is being verified. Please do not submit another payment.',
 approved:'Payment approved. Your order confirmation is being verified.',
 declined:'Your bank did not approve the payment. Try another card or contact your bank.',
 error:'We could not process the payment. Check your card details and try again.',
 heldForReview:'Your payment is being reviewed. Please do not submit another payment.',underReview:'Your payment is being reviewed. Please do not submit another payment.',
 capturedPendingSettlement:'Payment approved. Your order is confirmed and awaiting settlement.',settledSuccessfully:'Your payment has settled. Your order is confirmed.',
 authorizedPendingCapture:'Your payment is authorized and awaiting capture. Please do not submit another payment.',
 voided:'This payment has been voided.',refunded:'Your payment has been refunded.',partiallyRefunded:'A partial refund has been recorded.',
 refundPendingSettlement:'Your refund has been submitted and is awaiting settlement.',
 reviewRequired:'Your payment needs verification. Please contact support before trying again.',expired:'This checkout has expired. Start checkout again.',failedReview:'Your payment was not approved after review.',fraud:'Your payment was not approved after review.'
};
