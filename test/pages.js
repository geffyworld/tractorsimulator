const {chromium,url}=require('./browser.js');
(async()=>{const b=await chromium.launch({args:['--no-sandbox']});const p=await b.newPage({viewport:{width:1360,height:860}});
p.setDefaultTimeout(6000);const errs=[];p.on('pageerror',e=>errs.push(e.stack.slice(0,600)));
await p.goto(url);await p.click('[data-k=learn]');
const L=await p.evaluate(()=>LESSONS.map(l=>l.quiz.map(q=>q.a)));
for(let i=0;i<L.length;i++){await p.click(`.tiles [data-k="${i}"]`);for(let q=0;q<L[i].length;q++)await p.click(`.quiz [data-act=ans][data-q="${q}"][data-j="${L[i][q]}"]`);if(i===2)await p.screenshot({path:`/tmp/p_l${i}.png`});await p.click('[data-act=back]')}await p.waitForTimeout(400);await p.screenshot({path:'/tmp/p_learn.png'});await p.click('[data-act=back]');
console.log('lessons done',await p.evaluate(()=>Object.keys(JSON.parse(localStorage['tc.progress']).lessons).length),'of',L.length);
for(const k of ['guide','settings']){await p.click(`.menu [data-k=${k}]`);for(const s of await p.$$eval('.page>.segs button',l=>l.map(e=>e.dataset.k))){await p.click(`.segs [data-k=${s}]`);await p.waitForTimeout(280);await p.screenshot({path:`/tmp/p_${k}_${s}.png`})}
 if(k==='settings'){await p.click('.segs [data-k=game]');for(const x of ['coach','speed'])await p.click(`.stp [data-k=${x}][data-j="1"]`);await p.click('.sw[data-k=reads]');console.log('settings',await p.evaluate(()=>{const s=JSON.parse(localStorage['tc.settings']);return[s.coach,s.speed,s.reads]}))}
 await p.click('[data-act=back]')}
await p.waitForTimeout(400);await p.screenshot({path:'/tmp/p_home.png'});for(const r of ['declarer','friend','attacker','full']){await p.click(`[data-r=${r}]`);await p.waitForTimeout(300);await p.screenshot({path:`/tmp/p_b_${r}.png`});await p.keyboard.press('Escape')}
await p.click('.menu [data-k=drill]');await p.waitForTimeout(300);await p.screenshot({path:'/tmp/p_drill.png'});
for(const k of ['winner','higher','legal','best','bury','call','track']){await p.click(`[data-act=brief][data-k=${k}]`);await p.waitForTimeout(280);await p.screenshot({path:`/tmp/p_bd_${k}.png`});await p.click('[data-act=drill]');
 for(let r=0;r<(k==='winner'||k==='higher'||k==='legal'?6:2);r++){
 if(k==='track'){if(r)break;for(let z=0;z<40;z++){if(await p.$('[data-act=drill].go'))break;const m=await p.$('.mem .btn:not([disabled])');if(m){await m.click();await p.waitForTimeout(60);await p.screenshot({path:'/tmp/p_track.png'})}await p.click('[data-act=dnext]')}}
 if(k==='winner')await p.click('[data-act=dwin]');if(k==='higher')await p.click('[data-act=dhi]');
 if(k==='legal'){await p.click('[data-act=dcheck]');await p.evaluate(()=>{const d=__tc.drill,c=AI.options(d.S,0)[0].cards,n={};d.sel.clear();for(const t of c){n[t]=n[t]||0;d.sel.add(t+':'+n[t]++)}});await p.click('[data-act=dcheck]')}
 if(k==='best'||k==='bury')await p.evaluate(()=>{const d=__tc.drill,c=d.cands[d.cands.length-1].cards,n={};d.sel.clear();for(const t of c){n[t]=n[t]||0;d.sel.add(t+':'+n[t]++)}});
 if(k==='call'){await p.click('[data-act=pickcall][data-k="1"]');await p.click('.pk:nth-child(4)');await p.waitForTimeout(200);await p.screenshot({path:'/tmp/p_pick.png'});await p.click('.m-call .btn.go')}
 if(['best','bury','call'].includes(k)){await p.click('[data-act=dsub]')}
 await p.waitForSelector('.btn.go[data-act=drill]',{timeout:12000});await p.screenshot({path:`/tmp/p_d_${k}.png`});await p.click('.btn.go[data-act=drill]')}
 await p.click('[data-act=back]')}
console.log('pages',errs.join('\n')||'no errors');await b.close()})().catch(e=>{console.log('FAIL',e.message);process.exit(1)});
