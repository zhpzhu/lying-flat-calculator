const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
const b=await chromium.launch({channel:'chrome'});try{
const page=await b.newPage();let errors=[];
page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
await page.goto(require('url').pathToFileURL(require('path').resolve(__dirname,'../index.html')).href);
for(const width of [1920,1366,1024,881,768,390,320]){
 await page.setViewportSize({width,height:768});await page.waitForTimeout(160);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth && chart.clientHeight>=140)); console.log(width,await page.evaluate(()=>[document.body.scrollWidth,document.body.scrollHeight,chart.clientHeight,verdict.innerText,compare.innerText]));
 if(process.env.UPDATE_SCREENSHOTS==='1' && [1366,390].includes(width)){
   const name=width===1366?'desktop':'mobile';
   await page.screenshot({path:require('path').resolve(__dirname,'../docs/'+name+'.png'),fullPage:true});
 }
}
page.setDefaultTimeout(3000);
const click=s=>page.click(s),fill=async(s,v)=>{await page.fill(s,String(v));await page.press(s,'Tab')};
const field=(k,v)=>fill('[data-param="'+k+'"] input.num',v);
await click('[data-mode="swr"]');
await field('currentAssets',2000000);await field('returnRate',0);await field('inflation',0);await field('pension',0);
console.log(await page.innerText('#verdict'));
assert.match(await page.innerText('#verdict'),/46 岁.*30 岁.*63 岁/);
await click('#advanced summary'); await fill('#end',100);await fill('#reserve',20);await fill('#start',63);
await click('#linked');await fill('#growth',1.5);await fill('#share',70);
await click('#reverse summary');await fill('#goal',55);
console.log(await page.innerText('#answers'));
// 46 years x 60000 + 200000 reserve - 2000000 principal, spread over 300 deposits
assert.match(await page.innerText('#answers'),/3,200/);
assert.match(await page.innerText('#answers'),/2,112/);
await click('[data-preset="classic"]');await click('[data-v="60"]');
assert.equal(await page.inputValue('#start'),'60');
assert.equal(await page.inputValue('#growth'),'1.5');
await field('currentAge',70);
assert.equal(await page.inputValue('#goal'),'70');
page.on('dialog',d=>d.accept());await click('#btnReset');
assert.equal(await page.innerText('#retireAge'),'55 岁');
assert.equal(await page.inputValue('#goal'),'45');
assert.equal(await page.inputValue('#end'),'90');
assert.match(await page.innerText('#t_final'),/37\.8万元 \/ 6\.2万元/);
await click('#reverse summary');await fill('#goal',31);
assert.match(await page.innerText('#answers'),/超出月存额输入上限 30,000 元/);
await fill('#goal',55);
assert.doesNotMatch(await page.innerText('#answers'),/超出月存额输入上限/);
assert.deepEqual(errors,[]);
console.log('UI PASS');
}finally{await b.close()}
})();
