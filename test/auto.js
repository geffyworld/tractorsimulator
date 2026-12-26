// play whole rounds in the real page. usage: auto.js <role> <mode> <coach>
const {chromium,url}=require('./browser.js');const [role,mode,coach]=process.argv.slice(2);
(async()=>{const b=await chromium.launch({args:['--no-sandbox']});const p=await b.newPage({viewport:{width:1360,height:860}});
p.setDefaultTimeout(6000);const errs=[];p.on('pageerror',e=>errs.push(e.stack.slice(0,600)));p.on('console',m=>m.type()==='error'&&errs.push(m.text()));
await p.addInitScript(c=>{if(!localStorage['tc.settings'])localStorage['tc.settings']=JSON.stringify({coach:c,speed:'fast',pause:'yes'})},coach);
await p.goto(url);await p.click(`[data-r=${role}]`);await p.click('[data-act=start]');
const t0=Date.now();let moves=0,ph='',idle=0,resumed=false;
while(Date.now()-t0<80000){
 const st=await p.evaluate(()=>{const G=__tc.G,S=G&&G.S;return S?{ph:S.phase,turn:S.turn,show:!!G.show,no:S.trickNo,res:!!(G.adv&&G.adv.res),dec:G.dec.length}:null});
 if(!st)break; if(st.ph==='done'&&!st.show)break;
 if(await p.evaluate(()=>__tc.G.stage)){await p.keyboard.press(' ');await p.waitForTimeout(60);continue}
 if(st.show){await p.keyboard.press(' ');continue}
 if(st.ph==='deal'){await p.click('[data-act=skipdeal]').catch(()=>{});continue}
 if(st.ph==='finalbid'){const x=await p.$('[data-act=bid]');await(x&&mode==='rand'?x:await p.$('[data-act=pass]')).click().catch(()=>{});continue}
 if(st.turn!==0){await p.waitForTimeout(60);continue}
 if(st.ph==='call'){await p.waitForTimeout(700);await p.screenshot({path:`/tmp/a_${role}_call.png`});if(mode==='rand')await p.evaluate(()=>{const c=__tc.G.calls;c[0].t=T.type(__tc.G.S.ctx.trump===3?2:3,9)});await p.click('[data-act=docall]');continue}
 if(!st.res){await p.waitForTimeout(80);continue}
 if(role==='friend'&&st.no===4&&!resumed){resumed=true;await p.reload();await p.click('[data-act=resume]');await p.waitForTimeout(300);continue}
 // choose: hint, or a random candidate through real selection
 if(mode==='rand'){await p.evaluate(()=>{const G=__tc.G,c=G.adv.cands[Math.random()*G.adv.cands.length|0].cards;G.sel.clear();const n={};for(const t of c){n[t]=n[t]||0;G.sel.add(t+':'+n[t]++)}})}
 else{await p.keyboard.press('h');if(coach!=='guide')await p.keyboard.press('h')}
 if(moves===6)await p.screenshot({path:`/tmp/a_${role}_mid.png`});
 if(moves===8){await p.click('[data-act=ptab][data-k=track]');await p.screenshot({path:`/tmp/a_${role}_track.png`});await p.click('[data-act=ptab][data-k=coach]')}
 await p.keyboard.press('Enter');moves++;
 if(moves===9){await p.keyboard.press('u')}
}
await p.waitForTimeout(5000);await p.screenshot({path:`/tmp/a_${role}_result.png`});
const fin=await p.evaluate(()=>{const G=__tc.G;return G&&{ph:G.S.phase,res:G.S.result,friend:G.S.friend.map(Number).join(''),sum:G.S.pts.reduce((a,b)=>a+b),ungraded:G.dec.filter(d=>!d.grade).length,dec:G.dec.length}});
if(fin&&fin.ph==='done'){await p.click('[data-act=review]');for(let i=0;i<4;i++)await p.click('[data-act=rk][data-key=nx]').catch(()=>{});await p.screenshot({path:`/tmp/a_${role}_review.png`,fullPage:true});await p.click('[data-act=back]');await p.click('[data-act=next]');await p.waitForTimeout(500);await p.click('[data-act=menu]');await p.waitForTimeout(250);await p.screenshot({path:`/tmp/a_${role}_menu.png`});await p.click('[data-act=quit]');await p.click('[data-k=progress]');await p.waitForTimeout(400);await p.screenshot({path:`/tmp/a_${role}_prog.png`});await p.click('[data-act=back]');await p.waitForTimeout(800);}
console.log(role,mode,coach,moves,'moves',(Date.now()-t0)/1000|0,'s',JSON.stringify(fin),errs.slice(0,3).join('\n')||'no errors');await b.close()})();
