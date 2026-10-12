import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
function fixture(){
 const data=new Map(),nodes=new Map();
 const document={getElementById(id){if(!nodes.has(id))nodes.set(id,{innerHTML:'',textContent:'',style:{}});return nodes.get(id);},querySelectorAll(){return [];},addEventListener(){}};
 const context=vm.createContext({document,localStorage:{getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)},FormatUtil:{price:v=>'$'+v.toFixed(2)},updateCartBadge(){},showToast(){}});
 for(const file of ['js/utils/storage.js','js/pages/cart.js','js/components/header.js'])vm.runInContext(readFileSync(new URL('../'+file,import.meta.url),'utf8'),context);
 const run=source=>vm.runInContext(source,context);
 return {run,nodes,document,context};
}
test('empty cart can be repopulated and show its summary again',()=>{
 const {run,document}=fixture();run('renderCartPage(); Storage.addToCart({id:"P",name:"Item",price:10}); renderCartPage()');
 assert.notEqual(document.getElementById('cartSummaryBox').style.display,'none');
 assert.match(document.getElementById('cartListContainer').innerHTML,/Item/);
});
test('clearing quantity input cannot store null quantity or NaN totals',()=>{
 const {run}=fixture();run('Storage.addToCart({id:"P",name:"Item",price:10}); updateCartPageQty(Storage.getCart().items[0].id, "")');
 assert.equal(run('Storage.getCart().items[0].quantity'),1);
});
test('removing through drawer also updates the cart page empty state',()=>{
 const {run,document}=fixture();run('Storage.addToCart({id:"P",name:"Item",price:10}); renderCartPage(); removeDrawerItem(Storage.getCart().items[0].id)');
 assert.match(document.getElementById('cartListContainer').innerHTML,/Your cart is empty/);
});

test('loading the current catalogue refreshes saved cart prices without changing selections',async()=>{
 const {run,document,context}=fixture();
 run('Storage.addToCart({id:"P",name:"Item",price:52.99},2,{Color:"Black"}); Storage.applyCoupon({code:"VAULT10",type:"percentage",discount:0.1}); renderCartPage()');
 const itemId=run('Storage.getCart().items[0].id');
 context.window={};
 context.fetch=async()=>({ok:true,json:async()=>[{id:'P',price:74.99}]});
 vm.runInContext(readFileSync(new URL('../js/api/mock.js',import.meta.url),'utf8'),context);
 await new Promise(setImmediate);
 assert.equal(run('Storage.getCart().items[0].price'),74.99);
 assert.equal(run('Storage.getCart().items[0].id'),itemId);
 assert.equal(run('Storage.getCart().items[0].quantity'),2);
 assert.equal(run('Storage.getCart().items[0].variants.Color'),'Black');
 assert.equal(run('Storage.getCart().coupon.code'),'VAULT10');
 assert.equal(document.getElementById('summarySubtotal').textContent,'$149.98');
 assert.match(document.getElementById('cartListContainer').innerHTML,/\$74\.99/);
 assert.match(document.getElementById('cartDrawerBody').innerHTML,/\$74\.99/);
});
