import { DatabaseSync } from 'node:sqlite';
import { randomBytes, createHash } from 'node:crypto';
import { appendFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { InputError, quote, address, verifySignature, confirmedStatus, messages } from './domain.mjs';
import { transactionRequest } from './gateway.mjs';
const digest=s=>createHash('sha256').update(s).digest('hex');
const eventTypes=new Set(['authcapture.created','void.created','refund.created','fraud.held','fraud.approved','fraud.declined'].map(s=>'net.authorize.payment.'+s));
const paid=new Set(['capturedPendingSettlement','settledSuccessfully']);
export function createApp({env,products,call,eventLog}) {
 const allowedOrigins=new Set([env.SITE_URL,...(env.CHECKOUT_ORIGINS||'').split(',').filter(Boolean)]);
 if(env.PAYMENT_DB_PATH!==':memory:') mkdirSync(dirname(env.PAYMENT_DB_PATH),{recursive:true,mode:0o700});
 const db=new DatabaseSync(env.PAYMENT_DB_PATH);
 db.exec(`PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL;
 CREATE TABLE IF NOT EXISTS orders(id TEXT PRIMARY KEY,owner TEXT NOT NULL,data TEXT NOT NULL,status TEXT NOT NULL,tx TEXT,created INTEGER NOT NULL,updated INTEGER NOT NULL);
 CREATE UNIQUE INDEX IF NOT EXISTS order_tx ON orders(tx) WHERE tx IS NOT NULL;
 CREATE TABLE IF NOT EXISTS nonces(hash TEXT PRIMARY KEY);
 CREATE TABLE IF NOT EXISTS refunds(tx TEXT PRIMARY KEY,orderid TEXT NOT NULL,amount INTEGER NOT NULL,status TEXT NOT NULL,updated INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS events(id TEXT PRIMARY KEY,type TEXT NOT NULL,tx TEXT NOT NULL,done INTEGER DEFAULT 0,attempts INTEGER DEFAULT 0,next INTEGER DEFAULT 0);
 CREATE TABLE IF NOT EXISTS mail(id TEXT PRIMARY KEY,body TEXT NOT NULL,sent INTEGER DEFAULT 0,attempts INTEGER DEFAULT 0,next INTEGER DEFAULT 0);`);
 // An interrupted in-flight request must never be blindly charged again.
 db.prepare("UPDATE orders SET status='unknown' WHERE status='processing'").run();
 const get=id=>db.prepare('SELECT * FROM orders WHERE id=?').get(id);
 const log=eventLog|| (entry=>appendFileSync(env.PAYMENT_EVENT_LOG_PATH,JSON.stringify(entry)+'\n',{mode:0o600}));
 function setStatus(row,status,tx=row.tx,eventType='transaction.verified',responseCode=null) {
  if(!row) return;
  db.prepare('UPDATE orders SET status=?,tx=?,updated=? WHERE id=?').run(status,tx||null,Date.now(),row.id);
  if(row.status===status&&row.tx===tx) return;
  const order=JSON.parse(row.data);
  log({receivedAt:new Date().toISOString(),eventType,transactionId:tx||null,merchantReference:row.id,responseCode,amount:(order.total/100).toFixed(2),status});
  if(paid.has(status)||['refunded','partiallyRefunded','refundPendingSettlement','heldForReview','voided','failedReview','fraud'].includes(status)) {
   // Business order details are stored privately; event logs never include addresses/card data.
   const body=`Order ${row.id}\nStatus: ${status}\nTransaction: ${tx||''}\nUSD ${(order.total/100).toFixed(2)}\nShipping: ${(order.shipping/100).toFixed(2)}\nTax: 0.00\n${order.items.map(i=>`${i.quantity} x ${i.productId} ${i.name} ${JSON.stringify(i.variants)}`).join('\n')}\nCustomer: ${order.email}\nShip to: ${Object.values(order.shippingAddress).join(', ')}`;
   db.prepare('INSERT OR IGNORE INTO mail(id,body) VALUES(?,?)').run(row.id+':'+status,body);
  }
 }
 const payload=row=>{const o=JSON.parse(row.data);return {id:row.id,status:row.status,message:messages[row.status]||messages.reviewRequired,confirmed:paid.has(row.status),expiresAt:row.created+15*60*1000,items:o.items,subtotal:o.subtotal,discount:o.discount,shipping:o.shipping,tax:0,total:o.total,currency:'USD'};};
 async function details(id) {const r=await call('getTransactionDetailsRequest',{transId:id}); if(!r.transaction) throw new Error('details_unavailable');return r.transaction;}
 async function reconcile(row,tx) {const d=await details(tx);if(db.prepare('SELECT 1 FROM refunds WHERE orderid=?').get(row.id))return;setStatus(row,confirmedStatus(JSON.parse(row.data),d),tx,'transaction.verified',d.responseCode||null);}
 function recordRefund(row,d,tx) {
  const o=JSON.parse(row.data),amount=Math.round(Number(d.settleAmount??d.authAmount)*100);
  if(!Number.isSafeInteger(amount)||amount<=0||amount>o.total||(d.currencyCode&&d.currencyCode!=='USD'))throw new Error('refund_mismatch');
  db.prepare('INSERT INTO refunds(tx,orderid,amount,status,updated) VALUES(?,?,?,?,?) ON CONFLICT(tx) DO UPDATE SET status=excluded.status,updated=excluded.updated').run(tx,row.id,amount,d.transactionStatus,Date.now());
  const completed=db.prepare("SELECT COALESCE(SUM(amount),0) AS total FROM refunds WHERE orderid=? AND status='refundSettledSuccessfully'").get(row.id).total;
  const pending=db.prepare("SELECT 1 FROM refunds WHERE orderid=? AND status='refundPendingSettlement'").get(row.id);
  setStatus(row,pending?'refundPendingSettlement':completed>=o.total?'refunded':completed>0?'partiallyRefunded':'reviewRequired',row.tx,'net.authorize.payment.refund.created',d.responseCode||null);
 }
 let busy=false;
 async function tick() {
  if(busy)return;busy=true;
  try {
   for(const e of db.prepare('SELECT * FROM events WHERE done=0 AND next<=? LIMIT 20').all(Date.now())) {
    try {
     const d=await details(e.tx);let row;
     if(e.type.endsWith('refund.created')) {
      row=db.prepare('SELECT * FROM orders WHERE tx=?').get(String(d.refTransId||''));
      if(row)recordRefund(row,d,e.tx);
     }else{
      row=db.prepare('SELECT * FROM orders WHERE tx=?').get(e.tx)||get(d.order?.invoiceNumber||'');
      if(row&&!db.prepare('SELECT 1 FROM refunds WHERE orderid=?').get(row.id)) setStatus(row,confirmedStatus(JSON.parse(row.data),d),e.tx,e.type,d.responseCode||null);
     }
     // Only site-owned transactions are recorded; account-wide notifications may belong to other stores.
     db.prepare('UPDATE events SET done=1 WHERE id=?').run(e.id);
    }catch{db.prepare('UPDATE events SET attempts=attempts+1,next=? WHERE id=?').run(Date.now()+Math.min(3600000,30000*2**Math.min(e.attempts,7)),e.id);}
   }
   for(const refund of db.prepare("SELECT * FROM refunds WHERE status='refundPendingSettlement' AND updated<? LIMIT 5").all(Date.now()-300000)) {
    try{recordRefund(get(refund.orderid),await details(refund.tx),refund.tx);}catch{}
   }
   for(const row of db.prepare("SELECT * FROM orders WHERE tx IS NOT NULL AND status IN ('approved','unknown','heldForReview','underReview','capturedPendingSettlement') AND updated<? LIMIT 5").all(Date.now()-300000)) {
    try{await reconcile(row,row.tx);db.prepare('UPDATE orders SET updated=? WHERE id=?').run(Date.now(),row.id);}catch{}
   }
   if(env.BREVO_API_KEY)for(const m of db.prepare('SELECT * FROM mail WHERE sent=0 AND next<=? LIMIT 5').all(Date.now())) {
    try{
     const res=await fetch('https://api.brevo.com/v3/smtp/email',{method:'POST',headers:{'api-key':env.BREVO_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({sender:{email:'support@dannyarvex.com',name:'DANNY ARVEX Orders'},to:[{email:env.ORDER_NOTIFICATION_EMAIL}],subject:'Order update '+m.id.split(':')[0],textContent:m.body}),signal:AbortSignal.timeout(15000)});
     if(!res.ok)throw new Error('mail_unavailable');db.prepare('UPDATE mail SET sent=1 WHERE id=?').run(m.id);
    }catch{db.prepare('UPDATE mail SET attempts=attempts+1,next=? WHERE id=?').run(Date.now()+Math.min(3600000,60000*2**Math.min(m.attempts,6)),m.id);}
   }
  }finally{busy=false;}
 }
 const limits=new Map();
 async function handler(req,res) {
  res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
  const send=(code,data)=>{res.writeHead(code,{'Content-Type':'application/json'});res.end(JSON.stringify(data));};
  try {
   const path=new URL(req.url,'http://localhost').pathname;
   if(path==='/api/health'&&req.method==='GET')return send(200,{ok:true});
   if(!path.startsWith('/api/payments/')) return send(404,{message:'Not found'});
   if(path!=='/api/payments/webhook'){
    if(req.method==='POST'&&!allowedOrigins.has(req.headers.origin))return send(403,{message:'Request not allowed.'});
    const ip=req.headers['x-real-ip']||req.socket.remoteAddress;const now=Date.now();const entry=limits.get(ip)||{at:now,count:0};
    if(now-entry.at>60000){entry.at=now;entry.count=0;}entry.count++;limits.set(ip,entry);
    if(limits.size>10000)for(const [key,v] of limits)if(now-v.at>60000)limits.delete(key);
    if(entry.count>90)return send(429,{message:'Please wait a moment and try again.'});
   }
   const cookie=/(?:^|;\s*)__Host-order_session=([a-f0-9]{64})(?:;|$)/.exec(req.headers.cookie||'')?.[1];
   if(path==='/api/payments/config'&&req.method==='GET') {
    if(!cookie)res.setHeader('Set-Cookie',`__Host-order_session=${randomBytes(32).toString('hex')}; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=86400`);
    return send(200,{apiLoginId:env.AUTHORIZENET_API_LOGIN_ID,clientKey:env.AUTHORIZENET_PUBLIC_CLIENT_KEY});
   }
   let raw=Buffer.alloc(0);if(req.method==='POST')for await(const chunk of req){raw=Buffer.concat([raw,chunk]);if(raw.length>65536)return send(413,{message:'Request too large.'});}
   if(path==='/api/payments/webhook'&&req.method==='POST') {
    if(!verifySignature(raw,req.headers['x-anet-signature'],env.AUTHORIZENET_WEBHOOK_SIGNATURE_KEY))return send(401,{message:'Invalid signature'});
    let e;try{e=JSON.parse(raw);}catch{return send(400,{message:'Invalid notification'});}
    if(!eventTypes.has(e.eventType))return send(200,{received:true});
    if(typeof e.notificationId!=='string'||e.notificationId.length>100||!/^\d{1,30}$/.test(String(e.payload?.id||'')))return send(400,{message:'Invalid notification'});
    db.prepare('INSERT OR IGNORE INTO events(id,type,tx) VALUES(?,?,?)').run(e.notificationId,e.eventType,String(e.payload.id));
    return send(200,{received:true});
   }
   if(!cookie)return send(404,{message:'Start checkout again.'});
   const owner=digest(cookie);
   let body={};if(req.method==='POST'){try{body=JSON.parse(raw);}catch{throw new InputError('Invalid request.');}if(!body||typeof body!=='object'||Array.isArray(body))throw new InputError('Invalid request.');}
   if(path==='/api/payments/quote'&&req.method==='POST') return send(200,quote(products,body));
   if(path==='/api/payments/orders'&&req.method==='POST') {
    const priced=quote(products,body),billing=address(body.billing),shippingAddress=address(body.shippingAddress,true);
    const email=typeof body.email==='string'?body.email.trim():'';if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254)throw new InputError('Enter a valid email address.');
    const pending=db.prepare("SELECT * FROM orders WHERE owner=? AND status IN ('processing','unknown','approved','heldForReview','underReview','reviewRequired','authorizedPendingCapture') ORDER BY created DESC LIMIT 1").get(owner);
    if(pending)return send(409,{...payload(pending),message:'Your previous payment needs verification. Please do not submit another payment.'});
    const id='DA'+randomBytes(9).toString('hex'),created=Date.now();
    db.prepare('INSERT INTO orders(id,owner,data,status,created,updated) VALUES(?,?,?,?,?,?)').run(id,owner,JSON.stringify({...priced,invoice:id,email,billing,shippingAddress}),'created',created,created);
    return send(201,payload(get(id)));
   }
   const match=/^\/api\/payments\/orders\/(DA[a-f0-9]{18})(\/pay)?$/.exec(path);
   if(!match)return send(404,{message:'Not found'});
   const row=get(match[1]);if(!row||row.owner!==owner)return send(404,{message:'Order not found.'});
   if(!match[2]&&req.method==='GET')return send(200,payload(row));
   if(!match[2]||req.method!=='POST')return send(405,{message:'Method not allowed.'});
   if(row.status!=='created')return send(200,payload(row));
   const other=db.prepare("SELECT id FROM orders WHERE owner=? AND id<>? AND status IN ('processing','unknown','approved','heldForReview','underReview','reviewRequired','authorizedPendingCapture') LIMIT 1").get(owner,row.id);
   if(other)return send(409,{message:'Your previous payment needs verification. Please do not submit another payment.'});
   if(Date.now()>row.created+15*60000){setStatus(row,'expired');return send(409,payload(get(row.id)));}
   if(Object.keys(body).some(k=>k!=='opaqueData')||!body.opaqueData||Object.keys(body.opaqueData).some(k=>!['dataDescriptor','dataValue'].includes(k)))throw new InputError('Submit payment using the secure payment form.');
   const {dataDescriptor,dataValue}=body.opaqueData;
   if(dataDescriptor!=='COMMON.ACCEPT.INAPP.PAYMENT'||typeof dataValue!=='string'||!dataValue||dataValue.length>4096)throw new InputError('Start secure payment again.');
   if(!db.prepare('INSERT OR IGNORE INTO nonces(hash) VALUES(?)').run(digest(dataValue)).changes)throw new InputError('Start secure payment again.');
   if(!db.prepare("UPDATE orders SET status='processing',updated=? WHERE id=? AND status='created'").run(Date.now(),row.id).changes)return send(200,payload(get(row.id)));
   let result;
   try{result=await call('createTransactionRequest',transactionRequest(JSON.parse(row.data),{dataDescriptor,dataValue}));}
   catch{setStatus(get(row.id),'unknown');return send(202,payload(get(row.id)));}
   const t=result.transactionResponse,code=String(t?.responseCode||'');const tx=/^[1-9]\d*$/.test(String(t?.transId||''))?String(t.transId):null;
   // A duplicate gateway response must be reconciled, never presented as a safe-to-retry decline.
   const duplicate=t?.errors?.some(e=>String(e.errorCode)==='11');
   const status=duplicate?'unknown':({'1':'approved','2':'declined','3':'error','4':'heldForReview'}[code]||'error');
   setStatus(get(row.id),status,tx,'transaction.response',code||null);
   if(tx&&(code==='1'||code==='4'||duplicate))try{await reconcile(get(row.id),tx);}catch{}
   return send(200,payload(get(row.id)));
  }catch(error){send(error instanceof InputError?400:500,{message:error instanceof InputError?error.message:'We could not process this request. Please try again later.'});}
 }
 return {handler,tick,close:()=>db.close()};
}
