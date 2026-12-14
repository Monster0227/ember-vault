'use strict';
// Browser runs always use ephemeral profiles. No access to a player's browser.
const path=require('node:path'),fs=require('node:fs');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright-core');
const candidates=['C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome','/usr/bin/chromium','/usr/bin/chromium-browser'];
const opts={headless:true,executablePath:process.env.BROWSER_PATH||candidates.find(x=>fs.existsSync(x)),
  args:['--disable-background-timer-throttling','--disable-renderer-backgrounding','--no-first-run','--disable-features=Translate']};
const source=process.env.TEST_URL||process.argv[2]||path.join(__dirname,'../dist/index.html');
const url=/^(?:https?|file):/.test(source)?source:pathToFileURL(path.resolve(source)).href;
async function session(browser,width,height,hasTouch=false,clock=true,extra={},initial=url){
  const ctx=await browser.newContext({viewport:{width,height},isMobile:hasTouch,hasTouch,deviceScaleFactor:1,...extra});
  const page=await ctx.newPage(),errors=[],issues=[],network=[];
  const ev=(f,a)=>page.evaluate(f,a);
  page.on('pageerror',e=>{errors.push(e.stack);console.error(e.message)});
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,280))});
  page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url())});
  page.on('requestfailed',r=>{if(r.failure().errorText!=='net::ERR_ABORTED')issues.push([r.url(),r.failure().errorText])});
  if(initial.startsWith('file:'))await ctx.setOffline(true);
  if(clock)await page.addInitScript(()=>{
    let q=[],t=1000;
    window.requestAnimationFrame=f=>q.push(f);
    window.tick=n=>{while(n--){const fns=q;q=[];t+=1000/60;for(const f of fns)f(t)}};
  });
  const step=async n=>clock?ev(n=>tick(n),n):page.waitForTimeout(Math.round(n*1000/60));
  const visit=async (where=initial)=>{
    await page.goto(where,{waitUntil:'load'});
    await page.waitForFunction(()=>window.EmberGame!=null,null,{polling:50,timeout:9000});await step(4);
  };
  const click=async selector=>{
    const b=page.locator(selector).first();await b.scrollIntoViewIfNeeded({timeout:3100});
    const r=await b.boundingBox();if(!r)throw Error('Hidden '+selector);
    const x=r.x+r.width/2,y=r.y+r.height/2;
    if(hasTouch)await page.touchscreen.tap(x,y);else await page.mouse.click(x,y);
  };
  const shot=async name=>{
    if(!process.env.SHOTS)return;
    await page.waitForTimeout(150);await step(3);
    await page.screenshot({path:path.join(process.env.SHOTS,name+'-'+width+'.png'),animations:'disabled',timeout:8000});
  };
  const skip=async()=>{await click('#talk-skip');await step(60)};
  const begin=async(ch='lamp')=>{await click('[data-menu=new]');await click('[data-char='+ch+']');await click('#go')};
  const key=async k=>page.keyboard.press(k);
  await visit();
  return {ctx,page,errors,issues,ev,step,visit,click,shot,skip,begin,key,network,close:()=>ctx.close()};
}
// Infer travel along the starting floor using the public minimap drawing.
// No game objects, internal variables, or save editing are required.
function trackFirstFloor(){
  window.floorX=null;window.worldPaints=0;
     const fillRect=CanvasRenderingContext2D.prototype.fillRect;
     CanvasRenderingContext2D.prototype.fillRect=function(x,y,w,h){
       if(this.canvas.id==='minimap'&&this.fillStyle==='#d9c49a'&&h===2&&Math.abs(w*1700/this.canvas.clientWidth-1050)<.001)floorX=x*1700/this.canvas.clientWidth;
       return fillRect.apply(this,arguments);
     };
     const transform=CanvasRenderingContext2D.prototype.setTransform;
     CanvasRenderingContext2D.prototype.setTransform=function(...args){
       if(this.canvas?.id==='world'&&args[1]===0&&args[2]===0&&args[0]===args[3]&&args[4]===0&&args[5]===0)worldPaints++;
       return transform.apply(this,args);
     };
}
module.exports={session,opts,chromium,url,trackFirstFloor};
