const {chromium}=require('@playwright/test');
(async()=>{
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
try {
const p=await browser.newPage({viewport:{width:1440,height:900}});
p.setDefaultTimeout(60000);
p.on('pageerror',e=>console.log(e.message.slice(0,120)));
await p.goto('http://localhost:3000/traditional-engraved-full-monument/select-shape',{waitUntil:'domcontentloaded'});
await p.getByRole('button',{name:/Architectural/}).click();
await p.getByRole('button',{name:/Pediment & Twin Pillars/}).click();
await p.getByRole('button',{name:/Use template:/}).first().click();
await p.locator('.opacity-100 canvas').waitFor();
await p.evaluate(()=>{let s=window.__headstoneStore.getState();s.setActivePanel('inscription');s.setEditingObject('headstone');s.setSelected('headstone')});
const c=p.locator('canvas');
const box=await c.boundingBox();console.log(box);
for (let i=0;i<3;i++){
await p.waitForTimeout(3000);
console.log(await p.evaluate(()=>{const s=window.__headstoneStore.getState();return [s.selected,s.activePanel,s.overviewRequest]}));
await p.screenshot({path:'tmp/overview'+i+'.jpg'});
if(i===1){await p.mouse.wheel(0,-400);await p.waitForTimeout(500)}
await c.dblclick({position:{x:box.width-145,y:180}});
}
}finally{await browser.close()}})()
