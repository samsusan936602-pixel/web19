import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { quote } from '../src/domain.mjs';
const products=JSON.parse(readFileSync(new URL('../../data/products.json',import.meta.url),'utf8'));
test('every catalogue product and declared variant can be priced without a sold-out restriction',()=>{
 assert.ok(products.length>0);
 for(const p of products){
  const variants=Object.fromEntries((p.variants||[]).map(v=>[v.name,v.options[0]]));
  const cases=[variants];for(const v of p.variants||[])for(const option of v.options)cases.push({...variants,[v.name]:option});
  for(const options of cases){const result=quote(products,{items:[{productId:p.id,quantity:1,variants:options}]});assert.equal(result.subtotal,Math.round(p.price*100));assert.equal(result.tax,0);}
  assert.ok((p.images||[]).every(path=>existsSync(new URL('../../'+path,import.meta.url))),`missing product image: ${p.id}`);
 }
});
