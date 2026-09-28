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
 return {run,nodes,document};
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
