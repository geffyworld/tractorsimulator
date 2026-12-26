const {chromium,url}=require('./browser.js');const U=url;
(async()=>{const b=await chromium.launch({args:['--no-sandbox']});
const open=async(w,h,st={})=>{const p=await (await b.newContext({viewport:{width:w,height:h}})).newPage();p.setDefaultTimeout(9000);p.errs=[];p.on('pageerror',e=>p.errs.push(e.stack.slice(0,400)));await p.addInitScript(s=>{setInterval(()=>{const b=document.querySelector('[data-act=skipdeal],.btn[data-act=stage]');b&&b.click()},120);localStorage['tc.settings']=JSON.stringify(s)},st);await p.goto(U);return p};
const ready=p=>p.waitForFunction(()=>{const G=__tc.G;return G&&G.S.phase==='play'&&G.S.turn===0&&!G.show&&G.adv&&G.adv.done},null,{timeout:30000});
await Promise.all([(async()=>{ // interactions
 const p=await open(1360,860,{speed:'fast'});await p.click('[data-r=attacker]');await p.click('[data-act=start]');await p.keyboard.press('Escape');await p.waitForTimeout(250);await p.screenshot({path:'/tmp/o_menu.png'});await p.click('[data-act=bgs]');await p.waitForTimeout(500);await p.screenshot({path:'/tmp/o_picker.png'});await p.click('.modal [data-k=green]');await p.click('.modal [data-act=close]');await p.waitForTimeout(700);await p.screenshot({path:'/tmp/o_call.png'});await ready(p);await p.waitForTimeout(1500);await p.screenshot({path:'/tmp/o_green.png'});
 // hand cards survive a redraw
 await p.evaluate(()=>document.querySelectorAll('.handbox .card').forEach(e=>e._k=1));
 const box=async i=>{const r=await p.evaluate(i=>{const r=document.querySelectorAll('.handbox .card')[i].getBoundingClientRect();return[r.x+8,r.y+30]},i);return r};
 await p.evaluate(()=>{__tc.G.sel.clear()});const A=await box(0),B=await box(3);await p.mouse.move(...A);await p.mouse.down();await p.mouse.move(...B,{steps:12});await p.mouse.up();
 console.log('drag picks',await p.evaluate(()=>__tc.G.sel.size));await p.mouse.click(...A,{button:'right'});console.log('right click clears',await p.evaluate(()=>__tc.G.sel.size));
 await p.mouse.click(...A);console.log('click',await p.evaluate(()=>__tc.G.sel.size));await p.mouse.click(...A);console.log('again',await p.evaluate(()=>__tc.G.sel.size));
 await p.mouse.dblclick(...A);console.log('double',await p.evaluate(()=>[__tc.G.sel.size,__tc.G.S.hands[0][document.querySelectorAll('.handbox .card')[0].dataset.t]]));await p.mouse.click(...A,{button:'right'});
 await p.keyboard.press('h');await p.keyboard.press('Enter');await p.waitForTimeout(120);await p.screenshot({path:'/tmp/o_fly.png'});
 console.log('cards kept after a play',await p.evaluate(()=>{const l=[...document.querySelectorAll('.handbox .card')];return[l.filter(e=>e._k).length,l.length]}));
 await p.waitForFunction(()=>__tc.G.show);await p.waitForTimeout(700);await p.screenshot({path:'/tmp/o_score.png'});await p.waitForTimeout(900);await p.mouse.click(600,520);await p.waitForTimeout(140);await p.screenshot({path:'/tmp/o_sweep.png'});await p.waitForTimeout(400);console.log('table click continues',await p.evaluate(()=>!__tc.G.show));
 console.log(p.errs[0]||'interactions ok')})(),
...[['wood',1360,860],['suits',1360,860],['stars',2560,1440],['drift',1100,700],['blue',1920,1080]].map(async([k,w,h])=>{const p=await open(w,h,{speed:'fast',bg:k});await p.screenshot({path:`/tmp/h_${w}.png`});await p.click('[data-r=friend]');await p.click('[data-act=start]');await ready(p);await p.waitForTimeout(1700);await p.screenshot({path:`/tmp/o_${k}.png`});
 console.log(k,w,'overflow',await p.evaluate(()=>[document.documentElement.scrollWidth-innerWidth,Math.round(innerHeight-document.querySelector('.act').getBoundingClientRect().bottom),Math.round(document.querySelector('.game').getBoundingClientRect().right-Math.max(...[...document.querySelectorAll('.handbox .card')].map(e=>e.getBoundingClientRect().right)))]),p.errs[0]||'ok')})]);
await b.close()})().catch(e=>{console.log('FAIL',e.message);process.exit(1)});
