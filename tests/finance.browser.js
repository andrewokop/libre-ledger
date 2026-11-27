async (page) => {
 if (!['localhost','127.0.0.1'].includes(new URL(page.url()).hostname)) throw Error('Local server required')
 page.setDefaultTimeout(15000);
 const now=new Date(), date=(offset,day)=>{const d=new Date(now.getFullYear(),now.getMonth()+offset,Math.min(day,offset===0?now.getDate():28),12);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
 const settings={version:1,storeName:'Мой магазин',homePage:'overview',primaryMetric:'profit',chartMonths:1,chartUnit:'rub',expiryWarningDays:60,lowStockThreshold:3,lotSelection:'fefo',costingMethod:'lot'}
 const workspace={models:[{id:'m',name:'Модель',color:'#526df4',version:1}],purchases:[{id:'p',modelId:'m',date:date(-5,1),quantity:100,unitPrice:100,extra:20,sold:0,version:1}],sales:[{id:'s',modelId:'m',date:date(0,1),quantity:2,unitPrice:0,costBasis:0,allocations:[{purchaseId:'p',quantity:2}],version:1},{id:'s2',modelId:'m',date:date(-1,10),quantity:3,unitPrice:50,costBasis:0,allocations:[{purchaseId:'p',quantity:3}],version:1}],writeOffs:[],settings}
 workspace.models.push({id:'empty',name:'Без закупок',color:'#526df4',version:1});
 await page.evaluate(workspace=>{localStorage.setItem('libre-ledger-v3:guest',JSON.stringify({schemaVersion:3,base:{workspace,generation:'finance-qa',revision:0,appliedIds:[]},pending:[],recovery:null}));localStorage.setItem('libre-appearance:guest',JSON.stringify({font:'large',reduced:true}))},workspace);await page.reload();await page.locator('.v3-finance').waitFor();await page.locator('.recharts-line').waitFor({state:'attached'})
 const check=(v,label)=>{if(!v)throw Error(label);checks.push(label)},checks=[]
 check((await page.locator('.v3-metric > span, .v3-stock-button > span').allTextContents()).map(x=>x.trim()).join('|')==='Прибыль|Продано|Закуплено|На складе','four metrics')
 check((await page.locator('.v3-chart-summary').innerText()).includes('2 шт.'),'free sales counted')
 check(await page.locator('.recharts-line').count()===1 && await page.locator('.recharts-bar').count()===0,'one line no bars')
 check(await page.locator('input[type=range]').count()===0 && !(await page.locator('body').innerText()).includes('Выберите день'),'chart has no day selector'); const plot=page.locator('.v3-chart-wrap .recharts-cartesian-grid');await plot.scrollIntoViewIfNeeded();const initial=await plot.boundingBox();await page.mouse.move(initial.x+5,initial.y+initial.height/2);await page.locator('.v3-chart-tooltip').waitFor();check((await page.locator('.v3-chart-tooltip').innerText()).includes('0 ₽') && (await page.locator('.v3-chart-tooltip').innerText()).includes('2 шт.'),'hover shows free sale amount and quantity')
 await page.getByRole('button',{name:'шт.',exact:true}).click();check(await page.getByRole('button',{name:'шт.',exact:true}).getAttribute('aria-pressed')==='true','quantity unit')
 const surface=page.locator('.v3-chart-wrap .recharts-surface');await surface.focus();await page.keyboard.press('ArrowRight');await page.locator('.v3-chart-tooltip').waitFor();const before=await page.locator('.v3-chart-tooltip').innerText();await page.keyboard.press('ArrowRight');await page.waitForTimeout(50);check(await page.locator('.v3-chart-tooltip').innerText()!==before,'keyboard moves tooltip')
 await page.getByRole('group',{name:'Период графика'}).getByRole('button',{name:'3 мес.',exact:true}).click();check((await page.locator('.v3-chart-summary').innerText()).includes('5 шт.'),'three months total')
 check((await page.locator('.v3-chart-foot').innerText()).includes('По дням'),'daily detail for long periods'); await page.getByRole('button',{name:'6 мес.',exact:true}).click(); check(await page.getByRole('button',{name:'6 мес.',exact:true}).getAttribute('aria-pressed')==='true','six months selected'); await page.getByRole('group',{name:'Период графика'}).getByRole('button',{name:'3 мес.',exact:true}).click()
 await page.setViewportSize({width:390,height:844});await page.locator('.v3-chart-wrap').scrollIntoViewIfNeeded();await page.waitForTimeout(250);const chart=page.locator('.v3-chart-wrap .recharts-wrapper'), box=await plot.boundingBox();const scroll=await page.evaluate(()=>({x:scrollX,y:scrollY}));await chart.dispatchEvent('touchmove',{changedTouches:[{identifier:1,clientX:box.x+box.width-10,clientY:box.y+50,pageX:box.x+box.width-10+scroll.x,pageY:box.y+50+scroll.y}]});await page.locator('.v3-chart-tooltip').waitFor();check(await page.locator('.v3-chart-tooltip').isVisible(),'touch shows tooltip');await page.screenshot({path:'output/playwright/standard-chart-mobile.png',fullPage:true})
 await page.getByRole('button',{name:'Операции за период'}).click();check(await page.getByRole('button',{name:'Продажи',exact:true}).getAttribute('aria-pressed')==='true','history filtered to sales');check(await page.locator('input[type=date]').nth(0).inputValue()===date(-2,1),'history start date');check(await page.locator('input[type=date]').nth(1).inputValue()===date(0,now.getDate()),'history end date');
 await page.getByRole('button',{name:'Продажа',exact:true}).click();const modal=page.locator('.modal-box');check(!(await modal.locator('.allocation-row').innerText()).includes('закупка') && (await modal.locator('.allocation-row').innerText()).includes('шт.'),'sale lot labels show expiry and quantity without purchase date');await modal.getByRole('button',{name:'Закрыть',exact:true}).first().click();
 const nav=page.getByRole('navigation',{name:'Мобильная навигация'});
 const setLowStockThreshold = async (value) => {
  await nav.getByRole('button',{name:'Настройки',exact:true}).click();
  await page.getByLabel('Низкий остаток, шт.',{exact:true}).fill(value);
  await page.getByRole('button',{name:'Сохранить настройки',exact:true}).click();
  await nav.getByRole('button',{name:'Обзор',exact:true}).click();
 };
 const lowStock = page.getByRole('region',{name:'Мало на складе',exact:true});
 await setLowStockThreshold('95');
 check(await lowStock.getByText('95 шт. доступно',{exact:true}).isVisible(),'positive stock at the warning threshold is shown');
 check(await lowStock.getByText('Без закупок',{exact:true}).count()===0,'only models with stock are included in the warning');
 await setLowStockThreshold('0');
 check(await lowStock.count()===0,'zero low stock threshold disables warning');
 await setLowStockThreshold('95');
 await page.getByRole('button',{name:'Продажа',exact:true}).click();
 await modal.locator('.allocation-row input').fill('95');
 await modal.locator('[name=unitPrice]').fill('0');
 await modal.getByRole('button',{name:'Добавить операцию'}).click();
 await modal.waitFor({state:'hidden'});
 check((await page.locator('.v3-stock-button').innerText()).includes('0 шт.') && await lowStock.count()===0,'selling the last units hides the low-stock warning');
 await nav.getByRole('button',{name:'Настройки',exact:true}).click();await page.getByRole('button',{name:'Войти в аккаунт',exact:true}).click();await page.locator('[name=email]').fill('wrong@example.invalid');await page.getByRole('button',{name:'Забыли пароль?',exact:true}).click();check((await page.locator('.form-error').innerText()).includes('почту владельца'),'password recovery validates account locally without sending email');await page.keyboard.press('Escape');
 return {checks}
}
