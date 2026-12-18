const fs=require('node:fs'), assert=require('node:assert/strict');
const html=fs.readFileSync(require('path').resolve(__dirname,'../index.html'),'utf8');
const {simulateFull,reversePlan}=new Function(html.split('<script>')[1].split('function fmt')[0]+';return {simulateFull,reversePlan}')();
const base={currentAge:30,end:90,currentAssets:100000,monthlySaving:4000,monthlyExpense:5000,pension:3000,pensionAge:65,share:1,growth:.03,inflation:.03,returnRate:.04,reserve:0,salaryGrowth:0,swr:.03,mode:'zero'};
function works(p,age) {
  let a=p.currentAssets;
  for(let y=p.currentAge;y<=p.end;y++) {
    const i=y-p.currentAge, cost=p.monthlyExpense*(1+p.inflation)**i-(y>=p.pensionAge?p.pension*p.share*(1+p.growth)**i:0);
    if(y===age && p.mode==='swr' && a*p.swr<cost*12-1e-8)return false;
    for(let m=0;m<12;m++){
      a=a*(1+p.returnRate)**(1/12)+(y<age?p.monthlySaving*(1+p.salaryGrowth)**i:-cost);
      if(a < -1e-6)return false;
    }
  }
  return a>=p.reserve*(1+p.inflation)**(p.end-p.currentAge+1)-1e-6;
}
let seed=123,rand=()=> (seed=seed*16807%2147483647)/2147483647;
for(let i=0;i<500;i++){
 const p={...base,mode:i%2?'swr':'zero',currentAge:30+Math.floor(rand()*41),end:75+Math.floor(rand()*36),monthlyExpense:10000*rand(),monthlySaving:12000*rand(),pension:rand()*9000,pensionAge:40+Math.floor(rand()*51),returnRate:rand()*.15-.05,share:rand(),growth:rand()*.08-.02,inflation:rand()*.07,reserve:rand()*800000,salaryGrowth:rand()*.13-.05,currentAssets:rand()*3000000};
 const r=simulateFull(p);
 let expected=null;
 for(let y=p.currentAge;y<=p.end;y++)if(works(p,y)){expected=y;break}
 assert.equal(r.hit?.age??null,expected);
 const age=p.currentAge+Math.floor(rand()*(p.end-p.currentAge+1)),{saving,budget}=reversePlan(p,age);
 if(saving!==null){
 assert.ok(works({...p,monthlySaving:saving},age));
 if(saving>0)assert.ok(!works({...p,monthlySaving:saving-1},age));
 }else assert.ok(!works(p,age));
 if(budget!==null)assert.ok(works({...p,monthlyExpense:budget},p.currentAge));
 assert.ok(!works({...p,monthlyExpense:(budget??-1)+1},p.currentAge));
}
const r=simulateFull(base);
assert.equal(r.hit.age,55);assert.ok(Math.abs(r.final-377565.50549)<.01);
const z={...base,mode:'swr',currentAssets:2000000,pension:0,inflation:0,returnRate:0};
assert.equal(simulateFull(z).first.age,30);assert.equal(simulateFull(z).hit.age,46);
assert.equal(simulateFull({...z,currentAssets:0,monthlySaving:0,monthlyExpense:0}).hit.age,30);
assert.equal(simulateFull({...z,currentAssets:0,monthlySaving:0}).hit,null);
console.log('500 randomized forward checks and reverse boundaries + fixed cases PASS');

// 六个完整年度，期末名义保留金额和购买力互为逆运算。
const terminal=simulateFull({...base,currentAge:70,end:75,reserve:100000,monthlyExpense:0,pension:0,returnRate:0,currentAssets:100000*1.03**6});
assert.equal(terminal.endPrices,1.03**6);
assert.equal(terminal.hit.age,70);
assert.ok(Math.abs(terminal.final/terminal.endPrices-100000)<1e-6);
// 未来养老金可满足期末保留，但不能填补起领前一年的现金缺口。
const bridge=simulateFull({...base,currentAge:70,end:75,pensionAge:71,monthlyExpense:1000,pension:3000,inflation:0,growth:0,returnRate:0,reserve:60000,currentAssets:12000});
assert.equal(bridge.rows[0].need,12000);
assert.equal(bridge.final,120000);
console.log('Terminal value and pension bridge PASS');
