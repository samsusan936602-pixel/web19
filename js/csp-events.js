/* Explicit legacy UI action bridge: never evaluate attribute text as JavaScript. */
(function () {
  const names = new Set(['applyCoupon','renderProducts','changePage','quickAddToCart','updateCartPageQty','removeCartPageItem','openSearch','openCartDrawer','toggleMobileMenu','handleSearch','closeSearch','closeCartDrawer','closeAll','updateDrawerQty','removeDrawerItem','changeMainImage','changeQty','updateQty','addProductToCart','toggleWishlist','selectVariant','handleLogin','handleRegister','showToast']);
  function split(text, separator) {
    const out=[]; let quote='', escaped=false, start=0;
    for(let i=0;i<text.length;i++){const c=text[i];if(escaped){escaped=false;continue;}if(quote&&c==='\\'){escaped=true;continue;}if(quote){if(c===quote)quote='';continue;}if(c==='"'||c==="'"){quote=c;continue;}if(c===separator){out.push(text.slice(start,i).trim());start=i+1;}}
    if(quote)throw new Error('invalid action');out.push(text.slice(start).trim());return out.filter(Boolean);
  }
  function argument(value,target,event){
    if(value==='this')return target;if(value==='this.value')return target.value;if(value==='event')return event;
    if(/^-?\d+$/.test(value))return Number(value);
    if(/^'(?:[^'\\]|\\['\\])*'$/.test(value))return value.slice(1,-1).replace(/\\(['\\])/g,'$1');
    if(/^"(?:[^"\\]|\\["\\])*"$/.test(value))return JSON.parse(value);
    throw new Error('invalid action argument');
  }
  function run(text,target,event){
    const commands=split(text,';').map(command=>{
      if(command==='event.preventDefault()')return ()=>event.preventDefault();
      if(command==='event.stopPropagation()')return ()=>event.stopPropagation();
      if(command==='this.reset()')return ()=>target.reset();
      const nav=/^window\.location\.href='(product\.html\?id=[A-Za-z0-9_-]+)'$/.exec(command);
      if(nav)return ()=>{window.location.href=nav[1];};
      const call=/^([A-Za-z]+)\((.*)\)$/.exec(command);
      if(!call||!names.has(call[1]))throw new Error('unsupported action');
      const args=split(call[2],',').map(v=>argument(v,target,event));
      return ()=>{if(typeof window[call[1]]==='function')window[call[1]](...args);};
    });
    for(const command of commands)command();
  }
  for(const type of ['click','input','change','submit'])document.addEventListener(type,event=>{
    const target=event.target.closest?.('[data-handler-'+type+']');if(!target)return;
    try{run(target.getAttribute('data-handler-'+type),target,event);}catch{if(type==='submit')event.preventDefault();}
  });
  document.addEventListener('error',event=>{
    const image=event.target;if(image.tagName!=='IMG'||!image.hasAttribute('data-handler-error'))return;
    image.style.visibility='hidden';
  },true);
}());
