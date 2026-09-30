import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync,readdirSync } from 'node:fs';
const source=readFileSync(new URL('../js/csp-events.js',import.meta.url),'utf8');
function setup(text,action){
 const listeners={},calls=[];
 const target={value:'3',getAttribute:()=>text,reset(){calls.push('reset');}};
 const window={location:{href:''},...action};
 vm.runInNewContext(source,{window,document:{addEventListener:(type,fn)=>listeners[type]=fn}});
 const event={target:{closest:()=>target},preventDefault(){calls.push('prevented');},stopPropagation(){calls.push('stopped');}};
 return {listeners,event,calls,window,target};
}
test('delegated quick-add invokes only its permitted action',()=>{
 let item;const f=setup("event.stopPropagation(); quickAddToCart('LV-001')",{quickAddToCart:v=>item=v});f.listeners.click(f.event);assert.equal(item,'LV-001');assert.deepEqual(f.calls,['stopped']);
});
test('quantity change passes the cart item and current field value',()=>{
 let received;const f=setup("updateCartPageQty('ci_123', this.value)",{updateCartPageQty:(...v)=>received=v});f.listeners.change(f.event);assert.deepEqual(received,['ci_123','3']);
});
test('variant names with spaces and the owning button are preserved',()=>{
 let result;const f=setup("selectVariant('Color', 'Olive Drab', this)",{selectVariant:(...v)=>result=v});f.listeners.click(f.event);assert.equal(result[1],'Olive Drab');assert.equal(result[2],f.target);
});
test('unknown code and arbitrary navigation cannot run',()=>{
 let ran=false;const f=setup("alert('x')",{alert:()=>ran=true});f.listeners.click(f.event);assert.equal(ran,false);
 const g=setup("window.location.href='https://evil.example'",{});g.listeners.click(g.event);assert.equal(g.window.location.href,'');
});
test('all static pages have external scripts and no inline style or executable event attributes',()=>{
 for(const f of readdirSync(new URL('../',import.meta.url)).filter(f=>f.endsWith('.html'))){
  const html=readFileSync(new URL('../'+f,import.meta.url),'utf8');
  assert.doesNotMatch(html,/<script\s*>|\son(?:click|submit|input|change|error)=|\sstyle=/,f);
  assert.doesNotMatch(html,/href="https:\/\/fonts\./,f);
 }
});
