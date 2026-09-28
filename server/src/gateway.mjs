export function gateway(env,fetchFn=fetch) {
 const merchantAuthentication={name:env.AUTHORIZENET_API_LOGIN_ID,transactionKey:env.AUTHORIZENET_TRANSACTION_KEY};
 return async function call(method,params={}) {
  const res=await fetchFn('https://api.authorize.net/xml/v1/request.api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({[method]:{merchantAuthentication,...params}}),signal:AbortSignal.timeout(25000)});
  if(!res.ok) throw new Error('gateway_unavailable');
  return JSON.parse((await res.text()).replace(/^\uFEFF/,''));
 };
}
export function transactionRequest(order,opaqueData) {
 const amount=n=>(n/100).toFixed(2);
 return {refId:order.invoice,transactionRequest:{transactionType:'authCaptureTransaction',amount:amount(order.total),payment:{opaqueData},
  order:{invoiceNumber:order.invoice,description:'Photography accessories'},
  lineItems:{lineItem:order.items.map(i=>({itemId:i.productId,name:i.name.slice(0,31),description:JSON.stringify(i.variants).slice(0,255),quantity:i.quantity,unitPrice:amount(i.unitAmount),taxable:false}))},
  tax:{amount:'0.00',name:'Tax'},shipping:{amount:amount(order.shipping),name:order.shippingMethod},
  customer:{email:order.email},billTo:order.billing,shipTo:order.shippingAddress,
  transactionSettings:{setting:[{settingName:'duplicateWindow',settingValue:'120'}]}}};
}
