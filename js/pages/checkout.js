/* Secure guest checkout. Card fields are sent only to the tokenization library. */
(async function () {
  'use strict';
  const el=id=>document.getElementById(id), money=cents=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(cents/100);
  const cart=Storage.getCart(); let config,orderId=null,busy=false,locked=false,quoteValue,pollTimer;
  const states='AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY'.split(' ');
  function error(message){el('checkoutError').textContent=message;el('checkoutError').hidden=false;}
  function fields(prefix,container,usOnly){
    for(const [key,label,auto] of [['firstName','First name','given-name'],['lastName','Last name','family-name'],['address','Street address','street-address'],['city','City','address-level2'],['state','State / province','address-level1'],['zip','ZIP / postal code','postal-code'],['country','Country (two-letter code)','country']]){
      const wrap=document.createElement('label');wrap.textContent=label;const input=document.createElement('input');input.id=prefix+key;input.autocomplete=(usOnly?'shipping ':'billing ')+auto;input.maxLength=key==='country'?2:60;input.required=!usOnly;input.value=key==='country'?'US':'';
      if(key==='country'&&usOnly)input.readOnly=true; if(key==='state')input.placeholder='US example: CO';if(key==='zip')input.placeholder='US example: 80202';wrap.append(input);el(container).append(wrap);
    }
  }
  fields('bill','billingFields',false);fields('ship','shippingFields',true);
  function shippingVisibility(){const foreign=el('billcountry').value.toUpperCase()!=='US';if(foreign)el('sameAddress').checked=false;el('sameAddress').disabled=foreign;el('shippingSection').hidden=el('sameAddress').checked;el('shippingFields').querySelectorAll('input').forEach(input=>input.required=!el('sameAddress').checked);}
  el('billcountry').addEventListener('input',shippingVisibility);el('sameAddress').addEventListener('change',shippingVisibility);
  function getAddress(prefix){const a={};for(const key of ['firstName','lastName','address','city','state','zip','country'])a[key]=el(prefix+key).value.trim();a.country=a.country.toUpperCase();a.state=a.state.toUpperCase();
    if(a.country==='US'&&!states.includes(a.state))throw new Error('US state must use a valid two-letter abbreviation.');
    if(a.country==='US'&&(!/^\d{5}(-\d{4})?$/.test(a.zip)||a.zip.startsWith('000')))throw new Error('Enter a valid US ZIP code.');return a;
  }
  function cartBody(){return {items:cart.items.map(({productId,quantity,variants})=>({productId,quantity,variants:variants||{}})),shipping:el('shippingMethod').value,coupon:cart.coupon?.code||''};}
  async function api(path,body){const response=await fetch(path,{method:body?'POST':'GET',credentials:'same-origin',headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined,cache:'no-store'});const data=await response.json();if(!response.ok){if(data.id){orderId=data.id;saveReference();locked=true;}throw new Error(data.message||'Secure payment is unavailable. Please try again later.');}return data;}
  function saveReference(){try{sessionStorage.setItem('danny_order_reference',orderId);}catch{}}
  function forgetReference(){try{sessionStorage.removeItem('danny_order_reference');}catch{}orderId=null;}
  function render(q){quoteValue=q;el('checkoutItems').replaceChildren();for(const item of q.items){const div=document.createElement('div');div.className='checkout-item';div.textContent=item.quantity+' × '+item.name+' — '+money(item.quantity*item.unitAmount);const options=document.createElement('small');options.textContent=Object.entries(item.variants).map(([k,v])=>k+': '+v).join(' · ');div.append(options);el('checkoutItems').append(div);}for(const [id,key] of [['checkoutSubtotal','subtotal'],['checkoutDiscount','discount'],['checkoutShipping','shipping'],['checkoutTotal','total']])el(id).textContent=(key==='discount'&&q[key]?'-':'')+money(q[key]);el('payButton').textContent='Pay '+money(q.total);}
  async function refreshQuote(){el('payButton').disabled=true;try{render(await api('/api/payments/quote',cartBody()));el('checkoutError').hidden=true;el('payButton').disabled=busy||locked;}catch(e){error(e.message);}}
  function showStatus(data,showDialog=true){el('paymentStatus').textContent=data.message;el('paymentDialogText').textContent=data.message+(data.id?' Order reference: '+data.id:'');
    const retry=['declined','error','expired','failedReview','fraud'].includes(data.status);locked=!retry;el('retryPayment').hidden=!retry;el('payButton').disabled=busy||locked;
    if(data.confirmed){Storage.clearCart();clearTimeout(pollTimer);}
    if(showDialog&&!el('paymentDialog').open)el('paymentDialog').showModal();
    if(['processing','approved','unknown','heldForReview','underReview'].includes(data.status)){clearTimeout(pollTimer);pollTimer=setTimeout(poll,5000);}
  }
  async function poll(){if(!orderId)return;try{showStatus(await api('/api/payments/orders/'+orderId),false);}catch{el('paymentStatus').textContent='Payment verification is temporarily unavailable. Please contact support before trying again.';}}
  el('closeDialog').addEventListener('click',()=>el('paymentDialog').close());
  el('retryPayment').addEventListener('click',()=>{forgetReference();locked=false;el('paymentDialog').close();el('paymentStatus').textContent='';el('payButton').disabled=false;});
  el('shippingMethod').addEventListener('change',refreshQuote);
  function tokenize(){return new Promise((resolve,reject)=>{
    const cardNumber=el('cardNumber').value.replace(/[\s-]/g,''),expiry=/^(\d{2})\s*\/\s*(\d{2}|\d{4})$/.exec(el('cardExpiry').value.trim()),cardCode=el('cardCode').value;
    if(!/^\d{13,19}$/.test(cardNumber)||!expiry||Number(expiry[1])<1||Number(expiry[1])>12||!/^\d{3,4}$/.test(cardCode))return reject(new Error('Check your card number, expiration date and security code.'));
    const timer=setTimeout(()=>reject(new Error('Secure card verification timed out. Please try again.')),25000);
    try{window.Accept.dispatchData({authData:{apiLoginID:config.apiLoginId,clientKey:config.clientKey},cardData:{cardNumber,month:expiry[1],year:expiry[2].length===2?'20'+expiry[2]:expiry[2],cardCode}},response=>{clearTimeout(timer);for(const id of ['cardNumber','cardExpiry','cardCode'])el(id).value='';if(response.messages?.resultCode!=='Ok'||!response.opaqueData)return reject(new Error('We could not verify your card details. Please check them and try again.'));resolve({dataDescriptor:response.opaqueData.dataDescriptor,dataValue:response.opaqueData.dataValue});});}catch{clearTimeout(timer);reject(new Error('Secure card verification is unavailable. Please try again later.'));}
  });}
  el('paymentForm').addEventListener('submit',async event=>{
    event.preventDefault();if(busy||locked)return;busy=true;el('payButton').disabled=true;el('checkoutError').hidden=true;let sent=false;
    try{
      const billing=getAddress('bill'),shippingAddress=el('sameAddress').checked?billing:getAddress('ship');if(shippingAddress.country!=='US')throw new Error('Please enter a separate United States shipping address.');
      const order=await api('/api/payments/orders',{...cartBody(),email:el('email').value.trim(),billing,shippingAddress});orderId=order.id;saveReference();render(order);
      const opaqueData=await tokenize();if(Date.now()>order.expiresAt)throw new Error('This checkout has expired. Start checkout again.');
      sent=true;locked=true;el('paymentStatus').textContent='Processing your payment. Please do not submit again.';
      const result=await api('/api/payments/orders/'+orderId+'/pay',{opaqueData});showStatus(result);
    }catch(e){
      if(sent){locked=true;showStatus({status:'unknown',id:orderId,message:'Your payment is being verified. Please do not submit another payment.'});}
      else {error(e.message);if(!locked)forgetReference();}
    }finally{busy=false;el('payButton').disabled=locked;}
  });
  try{
    config=await api('/api/payments/config');
    let saved;try{saved=sessionStorage.getItem('danny_order_reference');}catch{}
    if(saved){try{const previous=await api('/api/payments/orders/'+saved);if(previous.confirmed&&cart.items.length){forgetReference();}else if(previous.status!=='created'&&!['declined','error','expired'].includes(previous.status)){orderId=saved;locked=true;render(previous);showStatus(previous,false);return;}else forgetReference();}catch{error('An earlier payment needs verification. Please contact support before trying again.');locked=true;return;}}
    if(!cart.items.length){el('checkoutEmpty').hidden=false;el('checkoutLayout').hidden=true;return;}
    const catalogue=await (await fetch('/data/products.json',{cache:'no-store'})).json();
    for(const item of cart.items){const product=catalogue.find(p=>p.id===item.productId);if(product){item.variants=Object.assign(Object.fromEntries((product.variants||[]).map(v=>[v.name,v.options[0]])),item.variants||{});}}
    if(!window.Accept)throw new Error('Secure payment could not load. Please refresh this page.');
    await refreshQuote();
  }catch(e){error(e.message);el('payButton').disabled=true;el('payButton').textContent='Secure payment unavailable';}
}());
