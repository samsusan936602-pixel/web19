// Register and ping only this site's endpoint. Never print authentication values or callback payloads.
const env=process.env,base='https://api.authorize.net/rest/v1';
const headers={Authorization:'Basic '+Buffer.from(env.AUTHORIZENET_API_LOGIN_ID+':'+env.AUTHORIZENET_TRANSACTION_KEY).toString('base64'),'Content-Type':'application/json'};
const url=env.SITE_URL+'/api/payments/webhook';
async function api(path,method='GET',body){const r=await fetch(base+path,{method,headers,body:body?JSON.stringify(body):undefined});if(!r.ok)throw new Error('webhook_api_http_'+r.status);const text=await r.text();return text?JSON.parse(text):{};}
const endpoints=await api('/webhooks');const existing=endpoints.filter(e=>e.url===url);
if(existing.length>1)throw new Error('duplicate_site_endpoints_require_review');
const events=['authcapture.created','void.created','refund.created','fraud.held','fraud.approved','fraud.declined'].map(s=>'net.authorize.payment.'+s);
const action=process.argv[2]||'inspect';
if(action==='inspect'){console.log(JSON.stringify(existing.map(e=>({id:e.webhookId,status:e.status,url:e.url,eventTypes:e.eventTypes}))));}
if(action==='register'){
 const e=existing[0]||await api('/webhooks','POST',{name:'DANNY ARVEX orders',url,status:'inactive',eventTypes:events});
 if(e.status!=='inactive')throw new Error('active_endpoint_no_test_mutation');
 await api('/webhooks/'+e.webhookId+'/pings','POST');console.log(JSON.stringify({id:e.webhookId,status:'inactive',pingRequested:true}));
}
if(action==='activate'){
 if(!existing[0])throw new Error('endpoint_missing');
 await api('/webhooks/'+existing[0].webhookId,'PUT',{status:'active',eventTypes:events});console.log(JSON.stringify({id:existing[0].webhookId,status:'active'}));
}
if(action==='notifications'){
 if(!existing[0])throw new Error('endpoint_missing');
 const r=await api('/notifications?webhookId='+existing[0].webhookId);
 console.log(JSON.stringify((r.notifications||[]).slice(0,5).map(n=>({id:n.notificationId,status:n.deliveryStatus,eventType:n.eventType}))));
}
