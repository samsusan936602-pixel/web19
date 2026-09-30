// Mechanical migration of the existing static storefront, preserving its action names.
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
const styles=new Map(),updates=[];
function transform(text){
 text=text.replace(/\bon(click|input|change|submit|error)="([^"]*)"/g,(_,type,value)=>`data-handler-${type}="${value}"`);
 return text.replace(/\bstyle="([^"]*)"/g,(_,value)=>{
  if(/'\s*\+|\+\s*'/.test(value))throw new Error('Dynamic style needs manual migration');
  const key=createHash('sha256').update(value).digest('hex').slice(0,12);styles.set(key,value);return `data-style-key="${key}"`;
 });
}
for(const file of readdirSync('.').filter(f=>f.endsWith('.html'))){
 let text=readFileSync(file,'utf8'),n=0;
 text=text.replace(/<script>([\s\S]*?)<\/script>/g,(_,code)=>{const path=`js/inline/${file.slice(0,-5)}-${++n}.js`;updates.push([path,code]);return `<script src="/${path}?v=20260930"></script>`;});
 text=transform(text).replace(/<link rel="preconnect" href="https:\/\/fonts\.[^"]+"[^>]*>\s*/g,'').replace(/<link href="https:\/\/fonts.googleapis.com[^>]+>/g,'<link rel="stylesheet" href="/css/fonts-local.css">');
 text=text.replace('</head>','  <link rel="stylesheet" href="/css/inline-migrated.css?v=20260930">\n</head>');
 if(!file.startsWith('checkout'))text=text.replace('</body>','  <script src="/js/csp-events.js?v=20260930"></script>\n</body>');
 text=text.replace(/(src="js\/[^"?]+\.js)(?:\?[^" ]*)?"/g,'$1?v=20260930-csp"');
 updates.push([file,text]);
}
for(const folder of ['js/components','js/pages'])for(const file of readdirSync(folder).filter(f=>f.endsWith('.js')))updates.push([folder+'/'+file,transform(readFileSync(folder+'/'+file,'utf8'))]);
mkdirSync('js/inline',{recursive:true});
for(const [path,text] of updates)writeFileSync(path,text);
writeFileSync('css/inline-migrated.css',Array.from(styles,([key,css])=>`:root body [data-style-key="${key}"] { ${css} }`).join('\n')+'\n');
console.log(JSON.stringify({files:updates.length,styleRules:styles.size}));
