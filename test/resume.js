const {chromium,url}=require('./browser.js');
(async()=>{const b=await chromium.launch({args:['--no-sandbox']});
await Promise.all([1,2,3].map(async n=>{const p=await (await b.newContext({viewport:{width:1360,height:860}})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.stack));
await p.addInitScript(()=>{setInterval(()=>{const b=document.querySelector('[data-act=skipdeal],.btn[data-act=stage]');b&&b.click()},120);if(!localStorage['tc.settings'])localStorage['tc.settings']=JSON.stringify({coach:'hint',speed:'fast',pause:'no'})});
await p.goto(url);await p.click('[data-r=friend]');await p.click('[data-act=start]');
for(let i=0;i<4;i++){await p.waitForFunction(()=>{const G=__tc.G;return G.S.turn===0&&!G.show&&G.adv&&G.adv.res},null,{timeout:15000});
 const a=await p.evaluate(()=>{const G=__tc.G;return[G.S.trickNo,G.dec.length,(localStorage['tc.game']||'').length,[...G.S.hands[0]].join('')]});
 await p.waitForTimeout(+process.env.W);await p.reload();await p.waitForTimeout(300);const has=await p.$('[data-act=resume]');console.log(n,a.slice(0,3),!!has);
 if(!has){console.log(await p.evaluate(()=>[Object.keys(localStorage),document.querySelector('main').innerText.slice(0,80)]));break}
 await has.click();const h=await p.evaluate(()=>[...__tc.G.S.hands[0]].join(''));if(h!==a[3])console.log('HAND DIFF');
 await p.waitForFunction(()=>__tc.G.adv&&__tc.G.adv.res,null,{timeout:9000});await p.keyboard.press('h');await p.keyboard.press('h');await p.keyboard.press('Enter');}
console.log(n,errs[0]||'ok')}));await b.close()})().catch(e=>{console.log(e.message);process.exit(1)});
