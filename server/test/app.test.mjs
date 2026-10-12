import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { createServer } from 'node:http';
import { createApp } from '../src/app.mjs';
const addr={firstName:'Test',lastName:'Buyer',address:'1 Example Road',city:'Denver',state:'CO',zip:'80202',country:'US'};
async function fixture(t,call) {
 const env={SITE_URL:'https://dannyarvex.com',PAYMENT_DB_PATH:':memory:',AUTHORIZENET_WEBHOOK_SIGNATURE_KEY:'ab'.repeat(64),AUTHORIZENET_API_LOGIN_ID:'public-login',AUTHORIZENET_PUBLIC_CLIENT_KEY:'public-key'};
 const app=createApp({env,products:[{id:'P1',name:'Item',price:10,variants:[]}],call,eventLog:()=>{}});
 const server=createServer(app.handler); await new Promise(r=>server.listen(0,'127.0.0.1',r));
 t.after(()=>{server.closeAllConnections();server.close();app.close();});
 const base=`http://127.0.0.1:${server.address().port}`;
 const config=await fetch(base+'/api/payments/config'); const cookie=config.headers.get('set-cookie').split(';')[0];
 const request=(path,body)=>fetch(base+path,{method:body?'POST':'GET',headers:{Cookie:cookie,Origin:env.SITE_URL,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});
 const order=await (await request('/api/payments/orders',{items:[{productId:'P1',quantity:1}],email:'buyer@example.com',billing:addr,shippingAddress:addr})).json();
 return {app,base,request,order,env};
}
test('concurrent payment submissions charge once and details confirm capture',async t=>{
 let charges=0,invoice;
 const f=await fixture(t,async(method,p)=>{
  if(method==='createTransactionRequest'){charges++;invoice=p.refId;await new Promise(r=>setTimeout(r,30));return {transactionResponse:{responseCode:'1',transId:'123'}};}
  return {transaction:{transId:'123',order:{invoiceNumber:invoice},authAmount:'16.99',currencyCode:'USD',transactionStatus:'capturedPendingSettlement'}};
 });
 const body={opaqueData:{dataDescriptor:'COMMON.ACCEPT.INAPP.PAYMENT',dataValue:'test-nonce'}};
 await Promise.all([f.request(`/api/payments/orders/${f.order.id}/pay`,body),f.request(`/api/payments/orders/${f.order.id}/pay`,body)]);
 assert.equal(charges,1); const status=await (await f.request(`/api/payments/orders/${f.order.id}`)).json();assert.equal(status.status,'capturedPendingSettlement');
 assert.equal((await fetch(f.base+`/api/payments/orders/${f.order.id}`)).status,404);
});
test('unknown network result is locked against duplicate retries',async t=>{
 let charges=0;const f=await fixture(t,async()=>{charges++;throw new Error('timeout');});
 const b={opaqueData:{dataDescriptor:'COMMON.ACCEPT.INAPP.PAYMENT',dataValue:'nonce'}};
 await f.request(`/api/payments/orders/${f.order.id}/pay`,b);await f.request(`/api/payments/orders/${f.order.id}/pay`,b);
 assert.equal(charges,1);assert.equal((await (await f.request(`/api/payments/orders/${f.order.id}`)).json()).status,'unknown');
});
test('unsigned callback rejected, signed callback persisted and acknowledged, old route absent',async t=>{
 const f=await fixture(t,async()=>({}));const body=JSON.stringify({notificationId:'n1',eventType:'net.authorize.payment.authcapture.created',payload:{id:'123'}});
 assert.equal((await fetch(f.base+'/api/payments/webhook',{method:'POST',body})).status,401);
 const signature='sha512='+createHmac('sha512',f.env.AUTHORIZENET_WEBHOOK_SIGNATURE_KEY).update(body).digest('hex');
 assert.equal((await fetch(f.base+'/api/payments/webhook',{method:'POST',headers:{'X-ANET-Signature':signature},body})).status,200);
 assert.equal((await fetch(f.base+'/api/stripe/webhook',{method:'POST'})).status,404);
});
test('server refuses PAN fields and foreign Origin without calling gateway',async t=>{
 let charges=0;const f=await fixture(t,async()=>{charges++;return {};});
 assert.equal((await f.request(`/api/payments/orders/${f.order.id}/pay`,{cardNumber:'not-a-card'})).status,400);
 assert.equal((await fetch(f.base+'/api/payments/orders',{method:'POST',headers:{Origin:'https://evil.example'},body:'{}'})).status,403);
 assert.equal(charges,0);
});

test('public checkout bootstrap does not grant another guest access to an existing order',async t=>{
 let gatewayCalls=0;
 const f=await fixture(t,async()=>{gatewayCalls++;return {};});
 const bootstrap=await fetch(f.base+'/api/payments/config');
 assert.equal(bootstrap.status,200);
 assert.deepEqual(Object.keys(await bootstrap.json()).sort(),['apiLoginId','clientKey']);
 assert.equal(bootstrap.headers.get('cache-control'),'no-store');
 assert.equal(bootstrap.headers.get('access-control-allow-origin'),null);
 const issuedCookie=bootstrap.headers.get('set-cookie');
 assert.match(issuedCookie,/; Secure;/);
 assert.match(issuedCookie,/; HttpOnly;/);
 assert.match(issuedCookie,/; SameSite=Strict;/);
 const secondGuest=issuedCookie.split(';')[0];
 const orderPath='/api/payments/orders/'+f.order.id;
 assert.equal((await fetch(f.base+orderPath)).status,404);
 assert.equal((await fetch(f.base+orderPath,{headers:{Cookie:secondGuest}})).status,404);
 assert.equal((await fetch(f.base+orderPath+'/pay',{method:'POST',headers:{Cookie:secondGuest,Origin:f.env.SITE_URL,'Content-Type':'application/json'},body:JSON.stringify({opaqueData:{dataDescriptor:'COMMON.ACCEPT.INAPP.PAYMENT',dataValue:'isolated-test-only'}})})).status,404);
 assert.equal((await f.request(orderPath)).status,200);
 assert.equal(gatewayCalls,0);
});
test('declined, error and review responses never confirm an order',async t=>{
 for(const [code,expected] of [['2','declined'],['3','error'],['4','heldForReview']]) {
  await t.test(expected,async t=>{
   const f=await fixture(t,async method=>method==='createTransactionRequest'?{transactionResponse:{responseCode:code,transId:'0'}}:{});
   const r=await (await f.request(`/api/payments/orders/${f.order.id}/pay`,{opaqueData:{dataDescriptor:'COMMON.ACCEPT.INAPP.PAYMENT',dataValue:'nonce'}})).json();
   assert.equal(r.status,expected);assert.equal(r.confirmed,false);assert.doesNotMatch(r.message,/Authorize|ZEN|E000/);
  });
 }
});
test('verified refund callback distinguishes submitted refund from settled refund',async t=>{
 let invoice,refundStatus='refundPendingSettlement';
 const f=await fixture(t,async(method,p)=>{
  if(method==='createTransactionRequest'){invoice=p.refId;return {transactionResponse:{responseCode:'1',transId:'123'}};}
  if(p.transId==='456')return {transaction:{transId:'456',refTransId:'123',authAmount:'16.99',currencyCode:'USD',transactionStatus:refundStatus}};
  return {transaction:{transId:'123',order:{invoiceNumber:invoice},authAmount:'16.99',currencyCode:'USD',transactionStatus:'capturedPendingSettlement'}};
 });
 await f.request(`/api/payments/orders/${f.order.id}/pay`,{opaqueData:{dataDescriptor:'COMMON.ACCEPT.INAPP.PAYMENT',dataValue:'nonce'}});
 for(const [id,expected] of [['refund1','refundPendingSettlement'],['refund2','refunded']]){
  const body=JSON.stringify({notificationId:id,eventType:'net.authorize.payment.refund.created',payload:{id:'456'}});
  const signature='sha512='+createHmac('sha512',f.env.AUTHORIZENET_WEBHOOK_SIGNATURE_KEY).update(body).digest('hex');
  assert.equal((await fetch(f.base+'/api/payments/webhook',{method:'POST',headers:{'X-ANET-Signature':signature},body})).status,200);
  await f.app.tick();assert.equal((await (await f.request(`/api/payments/orders/${f.order.id}`)).json()).status,expected);
  refundStatus='refundSettledSuccessfully';
 }
});
