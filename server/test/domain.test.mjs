import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { quote, address, verifySignature, confirmedStatus } from '../src/domain.mjs';
const products=[{id:'P1',name:'Camera bag',price:25,variants:[{name:'Color',options:['Black']}]}];
test('trusted catalogue overrides browser price; tax is zero; free shipping is strictly above 75',()=>{
 const q=quote(products,{items:[{productId:'P1',quantity:3,price:0.01,variants:{Color:'Black'}}],shipping:'standard'});
 assert.equal(q.subtotal,7500); assert.equal(q.tax,0); assert.equal(q.shipping,699); assert.equal(q.total,8199);
 assert.equal(quote(products,{items:[{productId:'P1',quantity:4,variants:{Color:'Black'}}]}).shipping,0);
});
test('rejects missing variants, forged products and fractional quantities',()=>{
 for(const items of [[{productId:'P1',quantity:1}],[{productId:'fake',quantity:1}],[{productId:'P1',quantity:1.5}]]) assert.throws(()=>quote(products,{items}));
});
test('server validates coupon code instead of trusting client discount',()=>{
 assert.equal(quote(products,{items:[{productId:'P1',quantity:1,variants:{Color:'Black'}}],coupon:'VAULT10'}).discount,250);
});
const us={firstName:'Test',lastName:'Buyer',address:'1 Example Road',city:'Denver',state:'CO',zip:'80202',country:'US'};
test('address errors distinguish state, ZIP and US shipping restriction',()=>{
 assert.throws(()=>address({...us,state:'Colorado'},true),/two-letter/);
 assert.throws(()=>address({...us,zip:'abc'},true),/ZIP/);
 assert.throws(()=>address({...us,country:'CA'},true),/United States/);
 assert.equal(address(us,true).country,'US');
});
test('webhook validates exact bytes using gateway-observed Signature Key text encoding',()=>{
 const key='ab'.repeat(64),body=Buffer.from('{"notificationId":"test"}');
 const sig='sha512='+createHmac('sha512',key).update(body).digest('hex');
 assert.equal(verifySignature(body,sig,key),true); assert.equal(verifySignature(Buffer.from('{}'),sig,key),false);
 assert.equal(verifySignature(body,'sha512=bad',key),false);
});
test('confirmation requires invoice, amount, currency and real transaction status',()=>{
 const order={invoice:'DA123',total:8199};
 const tx={order:{invoiceNumber:'DA123'},authAmount:'81.99',currencyCode:'USD',transactionStatus:'capturedPendingSettlement',responseCode:1};
 assert.equal(confirmedStatus(order,tx),'capturedPendingSettlement');
 assert.equal(confirmedStatus(order,{...tx,authAmount:'1.00'}),'reviewRequired');
 assert.equal(confirmedStatus(order,{...tx,currencyCode:'EUR'}),'reviewRequired');
 assert.equal(confirmedStatus(order,{...tx,transactionStatus:'authorizedPendingCapture'}),'authorizedPendingCapture');
 assert.equal(confirmedStatus(order,{...tx,transactionStatus:'FDSPendingReview'}),'heldForReview');
});
