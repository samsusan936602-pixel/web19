// No card data, no charge requests, no customer records. Session identifiers remain in memory.
import { readFileSync } from 'node:fs';
import { createHmac } from 'node:crypto';
const base=process.env.SITE_URL,products=JSON.parse(readFileSync(new URL('../../data/products.json',import.meta.url),'utf8'));
const config=await fetch(base+'/api/payments/config');if(config.status!==200)throw new Error('config_failed');
const cookie=config.headers.get('set-cookie')?.split(';')[0];if(!cookie)throw new Error('cookie_failed');
let passed=0;
for(let offset=0;offset<products.length;offset+=4){
 await Promise.all(products.slice(offset,offset+4).map(async p=>{
  const r=await fetch(base+'/api/payments/quote',{method:'POST',headers:{Origin:base,Cookie:cookie,'Content-Type':'application/json'},body:JSON.stringify({items:[{productId:p.id,quantity:1,price:0.01,variants:Object.fromEntries((p.variants||[]).map(v=>[v.name,v.options[0]]))}]})});
  const q=await r.json();if(r.status!==200||q.subtotal!==Math.round(p.price*100)||q.tax!==0||q.currency!=='USD')throw new Error('catalogue_quote_failed');passed++;
 }));
}
console.log(JSON.stringify({productsPriced:passed,totalProducts:products.length,tax:0,currency:'USD'}));
for(const [path,method,expected] of [['/checkout','GET',200],['/api/health','GET',200],['/api/stripe/webhook','POST',404],['/api/payments/webhook','POST',401]]){
 const r=await fetch(base+path,{method});console.log(JSON.stringify({path,status:r.status,expected}));if(r.status!==expected)process.exitCode=1;
}
const body=JSON.stringify({eventType:'integration.signature.probe'});
const signature='sha512='+createHmac('sha512',process.env.AUTHORIZENET_WEBHOOK_SIGNATURE_KEY).update(body).digest('hex');
const r=await fetch(base+'/api/payments/webhook',{method:'POST',headers:{'X-ANET-Signature':signature,'Content-Type':'application/json'},body});
console.log(JSON.stringify({signedProbe:r.status,expected:200}));if(r.status!==200)process.exitCode=1;
