import { gateway } from '../src/gateway.mjs';
const call=gateway(process.env);
for(const method of ['authenticateTestRequest','getMerchantDetailsRequest']){
 const d=await call(method);
 console.log(JSON.stringify({method,result:d.messages?.resultCode,codes:d.messages?.message?.map(m=>m.code),isTestMode:d.isTestMode,currencies:d.currencies,paymentMethods:d.paymentMethods,processorsConfigured:d.processors?.length,publicKeyMatches:d.publicClientKey?d.publicClientKey===process.env.AUTHORIZENET_PUBLIC_CLIENT_KEY:undefined}));
 if(d.messages?.resultCode!=='Ok'||d.isTestMode===true)process.exitCode=1;
}
