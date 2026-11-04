async (page) => {
 if(!['localhost','127.0.0.1'].includes(new URL(page.url()).hostname))throw Error('Local server required');
 await page.clock.install({time:new Date('2026-11-04T12:00:00Z')});
 const settings={version:1,storeName:'Мой магазин',homePage:'overview',primaryMetric:'profit',chartMonths:1,chartUnit:'rub',expiryWarningDays:60,lowStockThreshold:0,lotSelection:'fefo',costingMethod:'lot'};
 const sales=[['s1','2026-11-01',1,5500],['s2','2026-11-02',2,5000],['s3','2026-11-04',1,6000]].map(([id,date,quantity,unitPrice])=>({id,date,modelId:'m',quantity,unitPrice,costBasis:0,allocations:[{purchaseId:'p',quantity}],version:1}));
 const workspace={models:[{id:'m',name:'FreeStyle Libre 2',color:'#526df4',version:1}],purchases:[{id:'p',modelId:'m',date:'2026-10-01',quantity:100,unitPrice:3200,extra:0,sold:0,version:1}],sales,writeOffs:[],settings};
 const seed=async(font='normal')=>{await page.evaluate(({workspace,font})=>{localStorage.setItem('libre-ledger-v3:guest',JSON.stringify({schemaVersion:3,base:{workspace,generation:'daily-chart-qa',revision:0,appliedIds:[]},pending:[],recovery:null}));localStorage.setItem('libre-appearance:guest',JSON.stringify({font,reduced:true}))},{workspace,font});await page.reload();await page.locator('.recharts-line').waitFor();await page.evaluate(()=>document.fonts.ready)};
 const checks=[], check=(v,label)=>{if(!v)throw Error(label);checks.push(label)};
 for(const font of ['normal','xlarge'])for(const width of [320,390,768,1440]) {
  await page.setViewportSize({width,height:1000});await seed(font);
  const plot=page.locator('.recharts-cartesian-grid'), p=await plot.boundingBox();
  const dots=await page.locator('.recharts-line-dots circle[r="3"]').evaluateAll(es=>es.map(e=>({x:e.getBoundingClientRect().x+e.getBoundingClientRect().width/2,y:e.getBoundingClientRect().y+e.getBoundingClientRect().height/2})));
  check(dots.length===3 && Math.abs(dots[0].x-p.x)<3 && Math.abs(dots.at(-1).x-p.x-p.width)<3,`Daily sales span the timeline from left to right: ${font}-${width}`);
  const labels=await page.locator('.recharts-xAxis .recharts-cartesian-axis-tick text').evaluateAll(es=>es.map(e=>({text:e.textContent,left:e.getBoundingClientRect().left,right:e.getBoundingClientRect().right})));
  check(labels[0].text.includes('1 нояб.')&&labels.at(-1).text.includes('4 нояб.')&&labels.every((e,i)=>!i||e.left>=labels[i-1].right+2),`Date labels include boundaries and do not overlap: ${font}-${width}`);
  check(!await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),`No overflow: ${font}-${width}`);
  if(font==='normal'&&[390,1440].includes(width))await page.locator('.v3-chart-panel').screenshot({path:`output/playwright/daily-sales-${width}.png`});
 }
 await page.setViewportSize({width:1440,height:1000});await seed();const plot=page.locator('.recharts-cartesian-grid');await plot.scrollIntoViewIfNeeded();let p=await plot.boundingBox();await page.mouse.move(p.x+2,p.y+20);await page.locator('.v3-chart-tooltip').waitFor();check((await page.locator('.v3-chart-tooltip').innerText()).includes('5 500 ₽'),'First day has its own total');await page.mouse.move(p.x+p.width*2/3,p.y+20);await page.locator('.v3-chart-tooltip').getByText(/0 шт/).waitFor();check((await page.locator('.v3-chart-tooltip').innerText()).includes('0 шт.'),'Day without sales remains inspectable');
 for(const period of ['2 мес.','3 мес.','6 мес.']){await page.getByRole('group',{name:'Период графика'}).getByRole('button',{name:period,exact:true}).click();check((await page.locator('.v3-chart-summary').innerText()).includes('21 500'),'Totals preserved: '+period)}
 await page.locator('.v3-chart-panel').screenshot({path:'output/playwright/daily-sales-six-months.png'});
 await page.clock.setSystemTime(new Date('2026-11-01T12:00:00Z'));workspace.sales=[sales[0]];await seed();p=await plot.boundingBox();const single=await page.locator('.recharts-line-dots circle[r="3"]').boundingBox();check(single&&Math.abs(single.x+single.width/2-p.x)<3,'Single first-of-month sale stays at the left edge');await page.locator('.v3-chart-panel').screenshot({path:'output/playwright/daily-sales-first-day.png'});
 await page.clock.setSystemTime(new Date());return{passed:checks.length,checks};
}
