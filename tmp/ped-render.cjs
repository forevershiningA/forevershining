const {chromium}=require('@playwright/test'),sharp=require('sharp'),fs=require('fs');
(async()=>{
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
try {
for(const style of process.argv.slice(2)){
const mobile=style==='mobile',laser=style==='laser',name=laser?'laser-monument':'traditional-monument';
const p=await browser.newPage({viewport:mobile?{width:390,height:900}:{width:1400,height:750}});
p.setDefaultTimeout(90000);
p.on('pageerror',e=>console.log(e.message.slice(0,120)));
await p.goto('http://localhost:3000/'+(laser?'laser-etched-black-granite':'traditional-engraved')+'-full-monument/select-shape',{waitUntil:'domcontentloaded'});
const cat=p.getByRole('button',{name:/Custom Projects/});await cat.waitFor({timeout:18000}).catch(()=>p.reload({waitUntil:'domcontentloaded'}));await cat.click();
await p.getByRole('button',{name:/Pediment & Twin Pillars/}).click();
await p.getByRole('button',{name:/Use template:/}).first().click();
await p.locator('.opacity-100 canvas').waitFor();
await p.waitForTimeout(2800);
await p.screenshot({path:'tmp/ped-'+style+'.jpg'});
if(mobile||style==='desktop'){await p.close();continue}
let box=await p.locator('canvas').boundingBox();
console.log(box,await p.evaluate(()=>{let {camera:c,controls:o}=window.captureCamera;return [c.position.toArray(),o.target.toArray(),c.fov,window.capturePediment.templates.map(t=>t.id)]}));
await p.addStyleTag({content:'body *{visibility:hidden!important} canvas,div[style*="background-image"]:has(canvas){visibility:visible!important}'});
const dir='public/images/template-previews/studio/'+name+'/pediment-single/';
fs.mkdirSync(dir,{recursive:true});
const ids=await p.evaluate(()=>window.capturePediment.templates.map(t=>t.id));
for(const id of ids){
if(style==='sample'&&!['one-person','photo-tribute'].includes(id))continue;
await p.evaluate(async id=>{
const {templates,applyDesignerTemplate}=window.capturePediment;
const t=templates.find(t=>t.id===id);
const store=window.__headstoneStore;
store.setState({selectedImages:[],selectedMotifs:[],inscriptions:[],selected:null});
applyDesignerTemplate(t);
const {widthMm:w,heightMm:h}=store.getState();
const portraits=await Promise.all(t.photos.map(async ([x,y],i)=>{
const img=new Image();img.src='/images/template-previews/studio/portrait-'+i%2+'.webp';await img.decode();
const canvas=document.createElement('canvas');canvas.width=240;canvas.height=300;
const ctx=canvas.getContext('2d');ctx.ellipse(120,150,119,149,0,0,Math.PI*2);ctx.clip();ctx.drawImage(img,0,0,240,300);
return {id:'sample-'+i,typeId:21,imageUrl:canvas.toDataURL(),widthMm:88,heightMm:110,xPos:x*w,yPos:y*h,target:'headstone',coordinateSpace:'mm-center',rotationZ:0,layer:40+i}
}));
store.setState({selectedImages:portraits,editingObject:'ledger',selected:null});
},id);
await p.waitForTimeout(1250);
await p.evaluate(()=>{
const {camera:c,controls:o,invalidate}=window.captureCamera;
o.minDistance=0.1;o.maxDistance=30;
const z=o.target.z;
c.fov=8;c.updateProjectionMatrix();o.target.set(0,0.655,z);
c.position.set(2.62,3.98,z+17.9);o.update();invalidate();
});
await p.waitForTimeout(600);
const buf=await p.screenshot({clip:box});
await sharp(buf).resize(800,600).webp({quality:93}).toFile((style==='sample'?'tmp/':dir)+name+'-'+id+'.webp');
console.log(style,id);
}
await p.close();
}
}finally{await browser.close()}})()
