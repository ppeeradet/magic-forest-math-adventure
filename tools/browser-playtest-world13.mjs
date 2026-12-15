import {spawn} from 'node:child_process';
import {mkdirSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';

const root=resolve(import.meta.dirname,'..');
const chrome='C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const baseUrl='http://127.0.0.1:4318';
const debugPort=9333;
const profile=join(tmpdir(),`mfma-world13-cdp-${process.pid}`);
const screenshotDir=join(root,'planning','screenshots');
mkdirSync(screenshotDir,{recursive:true});

const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function retry(fn,label,attempts=80){
  let last;
  for(let i=0;i<attempts;i++)try{return await fn()}catch(error){last=error;await sleep(100)}
  throw new Error(`${label}: ${last?.message||last}`);
}

const server=spawn(process.execPath,['tools/preview-server.mjs'],{cwd:root,stdio:'ignore',windowsHide:true});
const browser=spawn(chrome,[
  '--headless=new',`--remote-debugging-port=${debugPort}`,'--remote-debugging-address=127.0.0.1',
  `--user-data-dir=${profile}`,'--no-first-run','--disable-default-apps','--disable-gpu','--disable-smooth-scrolling','--hide-scrollbars','about:blank'
],{stdio:'ignore',windowsHide:true});

let socket,closeBrowser;
try{
  await retry(async()=>{const response=await fetch(baseUrl);if(!response.ok)throw new Error(String(response.status))},'preview server');
  const target=await retry(async()=>{
    const response=await fetch(`http://127.0.0.1:${debugPort}/json/list`);
    const pages=await response.json();
    const page=pages.find(item=>item.type==='page');
    if(!page?.webSocketDebuggerUrl)throw new Error('ยังไม่พบ page target');
    return page;
  },'Chrome DevTools');

  socket=new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve,reject)=>{socket.addEventListener('open',resolve,{once:true});socket.addEventListener('error',reject,{once:true})});
  let messageId=0;
  const pending=new Map(),browserErrors=[];
  socket.addEventListener('message',event=>{
    const message=JSON.parse(event.data);
    if(message.id){const waiter=pending.get(message.id);if(!waiter)return;pending.delete(message.id);message.error?waiter.reject(new Error(message.error.message)):waiter.resolve(message.result);return}
    if(message.method==='Runtime.exceptionThrown')browserErrors.push(message.params.exceptionDetails?.text||'Runtime exception');
    if(message.method==='Log.entryAdded'&&['error','warning'].includes(message.params.entry.level))browserErrors.push(`${message.params.entry.level}: ${message.params.entry.text}`);
  });
  const cdp=(method,params={})=>new Promise((resolve,reject)=>{const id=++messageId;pending.set(id,{resolve,reject});socket.send(JSON.stringify({id,method,params}))});
  await Promise.all([cdp('Page.enable'),cdp('Runtime.enable'),cdp('Log.enable'),cdp('Network.enable')]);
  closeBrowser=()=>cdp('Browser.close');
  // The export check reads the generated Blob directly.
  await cdp('Page.setDownloadBehavior',{behavior:'deny'});

  async function evaluate(expression){
    const result=await cdp('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
    if(result.exceptionDetails)throw new Error(result.exceptionDetails.text||'evaluate failed');
    return result.result.value;
  }
  async function waitFor(selector,timeout=5000){
    const started=Date.now();
    while(Date.now()-started<timeout){if(await evaluate(`Boolean(document.querySelector(${JSON.stringify(selector)}))`))return;await sleep(40)}
    throw new Error(`ไม่พบ ${selector}`);
  }
  let selectedStage,verifiedMissionArt,verifiedReasoning,currentViewport;
  const reasoningAnswers=new Map([[5,3],[15,5],[30,700],[45,2.4],[60,144],[85,700],[100,24]]);
  async function click(selector){
    await waitFor(selector);
    const result=await evaluate(`(()=>{
      const element=document.querySelector(${JSON.stringify(selector)});
      if(!element||element.disabled)return null;
      const image=element.querySelector('img.stage-art');
      const stage=image?{id:Number(element.dataset.level),src:image.getAttribute('src'),alt:image.alt}:null;
      element.click();
      return {stage};
    })()`);
    if(!result)throw new Error(`คลิกไม่ได้: ${selector}`);
    if(result.stage)selectedStage=result.stage;
    if(selector==='#solve' && selectedStage){
      await verifyMissionArt(selectedStage.id,selectedStage);
      verifiedMissionArt.add(selectedStage.id);
    }
    if(await evaluate("Boolean(document.querySelector('.story-reasoning'))") &&
      !['#reasoning-finish'].includes(selector) && !selector.startsWith('[data-reasoning-answer=')){
      const id=selectedStage.id;
      const answer=reasoningAnswers.get(id);
      if(answer===undefined)throw new Error(`พบโจทย์ตีความที่ไม่ได้คาดไว้ในด่าน ${id}`);
      if(await evaluate("Boolean(document.querySelector('.reward')) || !document.querySelector('#reasoning-finish').hidden")){
        throw new Error(`ด่าน ${id} ให้รางวัลก่อนตอบโจทย์ตีความ`);
      }
      await metrics(`level-${id}-story-reasoning`,currentViewport);
      await click(`[data-reasoning-answer="${answer}"]`);
      if(!await evaluate("document.querySelector('#reasoning-feedback').textContent.includes('ถูกต้อง')"))throw new Error(`เฉลยด่าน ${id} ไม่ตรง`);
      await click('#reasoning-finish');
      verifiedReasoning.add(id);
    }
  }
  async function verifyMissionArt(id, mapArt){
    const result=await evaluate(`(async()=>{
      const art=document.querySelector('.mission img.mission-art');
      if(!art)return null;
      await art.decode();
      return {src:art.getAttribute('src'), alt:art.alt, width:art.naturalWidth};
    })()`);
    if(!result || result.src!==mapArt.src || result.alt!==mapArt.alt || result.width===0){
      throw new Error(`ด่าน ${id} ภาพภารกิจไม่ตรงกับแผนที่`);
    }
  }
  async function metrics(stage,viewport){
    const value=await evaluate(`(()=>{const buttons=[...document.querySelectorAll('button')].map(el=>el.getBoundingClientRect()).filter(r=>r.width>0&&r.height>0&&r.bottom>0&&r.top<innerHeight);return {stage:${JSON.stringify(stage)},innerWidth,scrollWidth:document.documentElement.scrollWidth,overflow:document.documentElement.scrollWidth>innerWidth+1,minButtonHeight:buttons.length?Math.min(...buttons.map(r=>r.height)):0}})()`);
    if(value.overflow)throw new Error(`${viewport} ${stage} มี horizontal overflow ${value.scrollWidth}>${value.innerWidth}`);
    if(value.minButtonHeight&&value.minButtonHeight+0.0001<44)throw new Error(`${viewport} ${stage} touch target ต่ำกว่า 44px: ${value.minButtonHeight}`);
    return value;
  }

  const configs={
    61:{reset:'#resetAncientRoots',steps:['[data-root-part="0"]','[data-root-part="1"]','[data-root-part="2"]'],total:'#ancientRootTotal',answer:'334',finish:'#openAncientPath'},
    62:{reset:'#resetWhisperWaves',steps:Array.from({length:8},(_,i)=>`[data-whisper-wave="${i}"]`),total:'#whisperTotal',answer:'48',finish:'#crossWhisperBridge'},
    63:{reset:'#resetSwiftCreatures',steps:['[data-swift-part="0"]','[data-swift-part="1"]','[data-swift-part="2"]'],total:'#swiftTotal',answer:'646',finish:'#stopSpeedBarrier'},
    64:{reset:'#resetIllusionLantern',steps:['[data-illusion-part="0"]','[data-illusion-part="1"]','[data-illusion-part="2"]'],total:'#illusionTotal',answer:'443',finish:'#followTruePath'},
    65:{reset:'#resetSorrowLanterns',steps:Array.from({length:5},(_,i)=>`[data-sorrow-lantern="${i}"]`),total:'#sorrowTotal',answer:'45',finish:'#openHopePath'}
  };
  const viewports=[['mobile',390,844],['ipad',820,1180],['desktop',1366,768]],report=[];
  for(const [name,width,height] of viewports){
    await cdp('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:name==='mobile'});
    await cdp('Page.navigate',{url:`${baseUrl}/?newplayerqa=${Date.now()}`});
    await waitFor('html[data-world-maps-ready]',8000);
    await evaluate("localStorage.removeItem(KEY)");
    await cdp('Page.reload');
    await waitFor('html[data-world-maps-ready]',8000);
    const onboarding=[await metrics('new-player-profile',name)];
    selectedStage=null;
    verifiedMissionArt=new Set();
    verifiedReasoning=new Set();
    currentViewport=name;
    const {x,y}=await evaluate(`(()=>{
      const button=document.querySelector('#savePlayer');
      button.scrollIntoView({block:'center'});
      const rect=button.getBoundingClientRect();
      return {x:rect.x+rect.width/2,y:rect.y+rect.height/2};
    })()`);
    await cdp('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',clickCount:1});
    await cdp('Input.dispatchMouseEvent',{type:'mouseReleased',x,y,button:'left',clickCount:1});
    if(!await evaluate("Boolean(document.querySelector('#nameError').textContent.trim())"))throw new Error('ชื่อว่างต้องแสดงคำแนะนำ');
    await evaluate("document.querySelector('#playerNameInput').value='แบมแบม'");
    await click('#savePlayer');
    await click('#mapBtn');
    await waitFor('[data-level="1"]:not(:disabled)');
    if(!await evaluate("document.querySelector('[data-level=\"2\"]').disabled"))throw new Error('เซฟใหม่ต้องล็อกด่าน 2');
    onboarding.push(await metrics('new-player-map',name));
    await click('[data-level="1"]');
    await click('#skip');
    await waitFor('[data-spot="0"]');
    if(!await evaluate("JSON.parse(localStorage.getItem(KEY)).player.name==='แบมแบม'"))throw new Error('เซฟใหม่ต้องเก็บชื่อผู้เล่น');
    onboarding.push(await metrics('new-player-first-exploration',name));
    await click('[data-spot="0"]');
    await click('[data-spot="1"]');
    await click('#solve');
    onboarding.push(await metrics('new-player-first-puzzle',name));
    await click('#puzzle [data-v="553"]');
    await click('#castChoice');
    if(!await evaluate("document.querySelector('#feedback').textContent.includes('300 + 200')"))throw new Error('ตอบผิดแล้วไม่พบคำใบ้');
    await click('#puzzle [data-v="563"]');
    await click('#castChoice');
    await waitFor('.reward');
    if(!await evaluate("document.querySelector('.reward').textContent.includes('เมล็ดแสง')"))throw new Error('ด่านแรกไม่ให้เมล็ดแสง');
    await cdp('Page.reload');
    await waitFor('html[data-world-maps-ready]',8000);
    await click('#mapBtn');
    await waitFor('[data-level="2"]:not(:disabled)');
    if(!await evaluate("(()=>{const saved=JSON.parse(localStorage.getItem(KEY));return saved.stars[1]===2 && saved.unlocked===2 && saved.items.some(item=>item.includes('เมล็ดแสง'))})()"))throw new Error('คะแนน รางวัล หรือการปลดล็อกไม่อยู่ในเซฟ');
    onboarding.push(await metrics('new-player-second-level-unlocked',name));
    await click('#homeBtn');
    await click('#parentBtn');
    const exported=await evaluate(`(async()=>{
      let blob;
      const original=URL.createObjectURL;
      URL.createObjectURL=value=>{blob=value;return original.call(URL,value)};
      try{document.querySelector('[data-export-save]').click()}
      finally{URL.createObjectURL=original}
      return blob?.text();
    })()`);
    const backup=JSON.parse(exported);
    if(backup.stars[1]!==2 || backup.unlocked!==2 ||
      !backup.items.some(item=>item.includes('เมล็ดแสง')))throw new Error('ไฟล์ส่งออกไม่ครบ');
    await evaluate("localStorage.removeItem(KEY)");
    await cdp('Page.reload');
    await waitFor('html[data-world-maps-ready]',8000);
    await evaluate("document.querySelector('#playerNameInput').value='แบมแบม'");
    await click('#savePlayer');
    await click('#parentBtn');
    const attachBackup=content=>evaluate(`(()=>{
      const input=document.querySelector('[data-save-file]');
      const transfer=new DataTransfer();
      transfer.items.add(new File([${JSON.stringify(content)}],'backup.json',{type:'application/json'}));
      input.files=transfer.files;
      input.dispatchEvent(new Event('change',{bubbles:true}));
    })()`);
    await attachBackup('{');
    await waitFor('[data-backup-status]');
    if(!await evaluate("document.querySelector('[data-backup-status]').textContent.includes('อ่านไฟล์ไม่ได้')"))throw new Error('ไฟล์เสียไม่ได้ถูกปฏิเสธ');
    await attachBackup(exported);
    await waitFor('[data-confirm-import]');
    await click('[data-confirm-import]');
    if(!await evaluate("(()=>{const restored=JSON.parse(localStorage.getItem(KEY));return restored.stars[1]===2 && restored.unlocked===2 && restored.items.some(item=>item.includes('เมล็ดแสง'))})()"))throw new Error('กู้คืนความคืบหน้าไม่ครบ');
    await waitFor('body:not(:has(.parent-modal)) #parentBtn');
    await click('#parentBtn');
    const current=await evaluate("JSON.parse(localStorage.getItem(KEY))");
    await attachBackup(JSON.stringify({...current,updatedAt:'2020-01-01T00:00:00Z',unlocked:1,stars:{1:1},items:[],crystals:0}));
    await waitFor('[data-confirm-import]');
    onboarding.push(await metrics('older-save-import-preview',name));
    await click('[data-confirm-import]');
    const merged=await evaluate("JSON.parse(localStorage.getItem(KEY))");
    for(const key of ['unlocked','stars','items','crystals','player']){
      if(JSON.stringify(merged[key])!==JSON.stringify(current[key]))throw new Error(`${name} เซฟเก่าเปลี่ยนข้อมูลปัจจุบัน: ${key}`);
    }
    onboarding.push({stage:'older-save-progress-preserved',passed:true});
    await retry(async()=>{
      if(!await evaluate('Boolean(navigator.serviceWorker.controller)'))throw new Error('service worker ยังไม่พร้อม');
    },`${name} offline cache`,300);
    const setOffline=offline=>cdp('Network.emulateNetworkConditions',{
      offline,latency:0,downloadThroughput:-1,uploadThroughput:-1
    });
    try{
      await setOffline(true);
      await cdp('Page.navigate',{url:`${baseUrl}/?offlineqa=${Date.now()}`});
      await waitFor('html[data-world-maps-ready]',8000);
      if(await evaluate('navigator.onLine'))throw new Error(`${name} ยังอยู่ในโหมดออนไลน์`);
      await click('#mapBtn');
      await waitFor('[data-level="2"]:not(:disabled)');
      onboarding.push(await metrics('offline-map-with-saved-progress',name));
      const levelArtFailures=await evaluate(`(async()=>{
        const cards=[...document.querySelectorAll('.stage[data-level]')];
        const art=cards.map(card=>card.querySelector('img.stage-art'));
        const failures=[];
        if(cards.length!==100 || new Set(art.map(image=>image?.getAttribute('src'))).size!==100)failures.push('ภาพด่านไม่ครบหรือพาธซ้ำ');
        await Promise.all(art.map(async(image,index)=>{
          try{
            await image.decode();
            if(!image.naturalWidth || /\\/moon\\.png$/.test(image.src))throw new Error();
          }catch{failures.push(cards[index].dataset.level)}
        }));
        return failures;
      })()`);
      if(levelArtFailures.length)throw new Error(`${name} ภาพประจำด่านออฟไลน์ไม่ผ่าน: ${levelArtFailures.join(', ')}`);
      onboarding.push({stage:'offline-map-100-distinct-level-images',passed:true});
      await click('[data-level="2"]');
      await click('#skip');
      await waitFor('[data-spot="0"]');
      onboarding.push(await metrics('offline-second-level-exploration',name));
      const hotspot=await evaluate(`(()=>{
        const button=document.querySelector('[data-spot="0"]');
        button.scrollIntoView({block:'center'});
        const rect=button.getBoundingClientRect();
        return {x:rect.x+rect.width/2,y:rect.y+rect.height/2};
      })()`);
      await cdp('Input.dispatchMouseEvent',{type:'mousePressed',...hotspot,button:'left',clickCount:1});
      await cdp('Input.dispatchMouseEvent',{type:'mouseReleased',...hotspot,button:'left',clickCount:1});
      await click('[data-spot="1"]');
      await click('#solve');
      onboarding.push(await metrics('offline-second-level-puzzle',name));
      const solveBridge=async()=>{
        for(const digit of String(876-324))await click(`.digit-keys [data-v="${digit}"]`);
        await click('#submitDigits');
        await waitFor('.reward');
      };
      await solveBridge();
      if(!await evaluate("document.querySelector('.reward').textContent.includes('เศษผลึกฟ้า')"))throw new Error(`${name} ไม่พบรางวัลด่าน 2`);
      onboarding.push(await metrics('offline-second-level-reward',name));
      const crystals=await evaluate('JSON.parse(localStorage.getItem(KEY)).crystals');
      await click('#retry');
      await click('[data-spot="0"]');
      await click('[data-spot="1"]');
      await click('#solve');
      for(const digit of '542')await click(`.digit-keys [data-v="${digit}"]`);
      await click('#submitDigits');
      await solveBridge();
      if(!await evaluate("document.querySelector('.reward').textContent.includes('ไม่ได้รับผลึกซ้ำ')"))throw new Error(`${name} ไม่พบข้อความแจ้งรางวัลซ้ำ`);
      onboarding.push(await metrics('offline-second-level-replay-reward',name));
      await cdp('Page.navigate',{url:`${baseUrl}/?offlinerewardqa=${Date.now()}`});
      await waitFor('html[data-world-maps-ready]',8000);
      await click('#mapBtn');
      await waitFor('[data-level="2"].done');
      await waitFor('[data-level="3"]:not(:disabled)');
      if(!await evaluate(`(()=>{
        const saved=JSON.parse(localStorage.getItem(KEY));
        return !navigator.onLine && saved.unlocked===3 && saved.stars[2]===3 && saved.crystals===${crystals} &&
          saved.items.filter(item=>item.includes('เศษผลึกฟ้า')).length===1;
      })()`))throw new Error(`${name} โหลดเซฟด่าน 2 ขณะออฟไลน์ไม่ครบ`);
      onboarding.push(await metrics('offline-second-level-reward-reloaded',name));
      await click('[data-inventory]');
      const crystalImage='.collection-modal img[alt="เศษผลึกฟ้า"]';
      await waitFor(crystalImage);
      await retry(async()=>{
        if(!await evaluate(`(()=>{
          const image=document.querySelector(${JSON.stringify(crystalImage)});
          const card=image.closest('.collection-card');
          return !navigator.onLine && image.complete && image.naturalWidth>0 &&
            image.getAttribute('src')==='assets/items/echo-crystal.png' &&
            card.querySelector('strong').textContent==='เศษผลึกฟ้า' &&
            card.querySelector('p').textContent.includes('เศษหัวใจของป่า');
        })()`))throw new Error('รูปหรือรายละเอียดเศษผลึกฟ้าไม่ครบ');
      },`${name} offline inventory`);
      onboarding.push(await metrics('offline-inventory-crystal',name));
      const shot=await cdp('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
      writeFileSync(join(screenshotDir,`offline-inventory-${name}.png`),Buffer.from(shot.data,'base64'));
      await evaluate("document.querySelector('.collection-panel').scrollTop=100000");
      if(!await evaluate(`(()=>{
        const panel=document.querySelector('.collection-panel');
        const lastCard=panel.querySelector('.collection-world:last-child .collection-card:last-child');
        return panel.scrollTop>0 && lastCard.getBoundingClientRect().bottom<=panel.getBoundingClientRect().bottom;
      })()`))throw new Error(`${name} เลื่อนไม่ถึงไอเท็มท้ายกระเป๋า`);
      onboarding.push(await metrics('offline-inventory-scrolled',name));
      for(const [modifiers,selector] of [[0,'.collection-panel'],[0,'.collection-close'],[8,'.collection-panel'],[8,'.collection-close']]){
        for(const type of ['keyDown','keyUp']){
          await cdp('Input.dispatchKeyEvent',{type,key:'Tab',code:'Tab',windowsVirtualKeyCode:9,modifiers});
        }
        if(!await evaluate(`document.activeElement===document.querySelector(${JSON.stringify(selector)})`))throw new Error(`${name} โฟกัสออกจากลำดับในกระเป๋า`);
      }
      onboarding.push({stage:'offline-inventory-tab-focus-contained',passed:true});
      const pressKey=async(key,windowsVirtualKeyCode)=>{
        for(const type of ['keyDown','keyUp']){
          await cdp('Input.dispatchKeyEvent',{type,key,code:key,windowsVirtualKeyCode});
        }
      };
      await pressKey('Tab',9);
      const panelScroll=()=>evaluate("document.querySelector('.collection-panel').scrollTop");
      const beforeArrow=await panelScroll();
      await pressKey('ArrowDown',40);
      await retry(async()=>{
        if(await panelScroll()<=beforeArrow)throw new Error('ปุ่มลูกศรไม่เลื่อนรายการ');
      },`${name} offline inventory ArrowDown`);
      await retry(async()=>{
        const position=await panelScroll();
        await sleep(100);
        if(await panelScroll()!==position)throw new Error('รายการยังเลื่อนอยู่');
      },`${name} offline inventory scroll settles`);
      await pressKey('End',35);
      await retry(async()=>{
        if(!await evaluate(`(()=>{
          const panel=document.activeElement;
          return panel.matches('.collection-panel') &&
            panel.scrollHeight-panel.clientHeight-panel.scrollTop<=1;
        })()`))throw new Error('ปุ่ม End ไม่เลื่อนถึงท้ายรายการ');
      },`${name} offline inventory End`);
      onboarding.push(await metrics('offline-inventory-keyboard-scroll',name));
      await cdp('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
      await cdp('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
      await waitFor('body:not(:has(.collection-modal)) [data-inventory]');
      if(!await evaluate("document.activeElement===document.querySelector('[data-inventory]')"))throw new Error('โฟกัสไม่กลับไปที่ปุ่มเปิดกระเป๋า');
      onboarding.push({stage:'offline-inventory-escape-focus-restored',passed:true});
      await click('[data-inventory]');
      await waitFor('.collection-close');
      const closePoint=await evaluate(`(()=>{
        const rect=document.querySelector('.collection-close').getBoundingClientRect();
        return {x:rect.x+rect.width/2,y:rect.y+rect.height/2};
      })()`);
      await cdp('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[closePoint]});
      await cdp('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      await waitFor('body:not(:has(.collection-modal)) [data-inventory]');
      if(!await evaluate("document.activeElement===document.querySelector('[data-inventory]')"))throw new Error(`${name} แตะปิดแล้วโฟกัสไม่กลับ`);
      await click('[data-inventory]');
      await waitFor(crystalImage);
      if(name!=='desktop'){
        await cdp('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
        const swipe=await evaluate(`(()=>{
          const panel=document.querySelector('.collection-panel');
          const rect=panel.getBoundingClientRect();
          return {x:Math.round(rect.left+rect.width/2),y:Math.round(rect.top+rect.height*.75),before:panel.scrollTop};
        })()`);
        try{
          await cdp('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:swipe.x,y:swipe.y}]});
          for(let distance=30;distance<=180;distance+=30){
            await cdp('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:swipe.x,y:swipe.y-distance}]});
            await sleep(25);
          }
          await cdp('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
          await retry(async()=>{
            const position=await evaluate("document.querySelector('.collection-panel').scrollTop");
            if(position<=swipe.before+40)throw new Error('ปัดแล้วรายการไม่เลื่อน');
          },`${name} offline inventory swipe`);
          onboarding.push(await metrics('offline-inventory-touch-scroll',name));
        }finally{
          await cdp('Emulation.setTouchEmulationEnabled',{enabled:false});
        }
      }
      await click('.collection-close');
      onboarding.push({stage:'offline-inventory-touch-close-and-reopen',passed:true});
      if(name!=='desktop'){
        const resize=(width,height)=>cdp('Emulation.setDeviceMetricsOverride',{
          width,height,deviceScaleFactor:1,mobile:name==='mobile'
        });
        await resize(height,width);
        try{
          await click('[data-inventory]');
          await waitFor(crystalImage);
          onboarding.push(await metrics('offline-inventory-landscape',`${name} ${height}x${width}`));
          if(!await evaluate(`(()=>{
            const panel=document.querySelector('.collection-panel');
            const rect=panel.getBoundingClientRect();
            const close=panel.querySelector('.collection-close').getBoundingClientRect();
            return !navigator.onLine && innerWidth>innerHeight && rect.top>=0 &&
              rect.bottom<=innerHeight && close.bottom<=rect.bottom &&
              panel.scrollHeight>panel.clientHeight && panel.scrollWidth<=panel.clientWidth+1;
          })()`))throw new Error(`${name} กระเป๋าแนวนอนไม่พอดีกับจอ`);
          const landscape=await cdp('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
          writeFileSync(join(screenshotDir,`offline-inventory-${name}-landscape.png`),Buffer.from(landscape.data,'base64'));
          await pressKey('Escape',27);
          await waitFor('body:not(:has(.collection-modal)) [data-inventory]');
        }finally{
          await resize(width,height);
        }
      }
      await click('[data-level="3"]');
      await click('#skip');
      await click('[data-spot="0"]');
      await click('[data-spot="1"]');
      await click('#solve');
      onboarding.push(await metrics('player-third-level-puzzle',name));
      const answer=457+186;
      for(const [wheel,digit] of [1,2].map(wheel=>[wheel,Number(String(answer)[wheel])])){
        for(let step=0;step<digit;step++)await click(`[data-wheel="${wheel}"][data-dir="1"]`);
      }
      if(await evaluate("Number(document.querySelector('#total').textContent)")!==answer)throw new Error('วงล้อแสดงผลรวมผิด');
      await click('#cast');
      await waitFor('.reward');
      if(!await evaluate("document.querySelector('.reward').textContent.includes('ใบปัญญา')"))throw new Error('ไม่พบรางวัลใบปัญญา');
      onboarding.push(await metrics('player-third-level-reward',name));
      await click('#next');
      await waitFor('[data-level="4"]:not(:disabled)');
      if(!await evaluate(`(()=>{
        const saved=JSON.parse(localStorage.getItem(KEY));
        return saved.unlocked===4 && saved.stars[3]===3 && saved.crystals===${crystals+10} &&
          saved.items.filter(item=>item.includes('ใบปัญญา')).length===1;
      })()`))throw new Error('ดาว รางวัล หรือการปลดล็อกด่าน 4 ไม่ครบ');
      onboarding.push(await metrics('player-fourth-level-unlocked',name));
      await click('[data-level="4"]');
      await click('#skip');
      await click('[data-spot="0"]');
      await click('[data-spot="1"]');
      await click('#solve');
      onboarding.push(await metrics('player-fourth-level-puzzle',name));
      let dew=732;
      for(const part of [200,80,9]){
        await click(`[data-subtract="${part}"]`);
        dew-=part;
        if(await evaluate("Number(document.querySelector('#echoTotal').textContent)")!==dew)throw new Error('ยอดน้ำค้างระหว่างลบไม่ถูกต้อง');
      }
      await click('#revealEcho');
      await waitFor('.reward');
      if(!await evaluate("document.querySelector('.reward').textContent.includes('หยดน้ำค้างแท้')"))throw new Error('ไม่พบรางวัลหยดน้ำค้างแท้');
      onboarding.push(await metrics('player-fourth-level-reward',name));
      await click('#next');
      await waitFor('[data-level="5"]:not(:disabled)');
      if(!await evaluate(`(()=>{
        const saved=JSON.parse(localStorage.getItem(KEY));
        return !navigator.onLine && saved.unlocked===5 && saved.stars[4]===3 &&
          saved.crystals===${crystals+20} && saved.items.filter(item=>item.includes('หยดน้ำค้างแท้')).length===1;
      })()`))throw new Error('เซฟรางวัลหรือการปลดล็อกด่าน 5 ไม่ครบ');
      onboarding.push(await metrics('player-fifth-level-unlocked',name));
      await click('[data-level="5"]');
      await click('#skip');
      await click('[data-spot="0"]');
      await click('[data-spot="1"]');
      await click('[data-spot="2"]');
      await click('#solve');
      onboarding.push(await metrics('player-fifth-level-puzzle',name));
      for(let butterfly=0;butterfly<9;butterfly++){
        await click(`[data-butterfly="${butterfly}"]`);
        if(await evaluate("Number(document.querySelector('#wingCount').textContent)")!==(butterfly+1)*2)throw new Error('จำนวนปีกผีเสื้อไม่ถูกต้อง');
      }
      await click('#finalSpell');
      await waitFor('.reward');
      if(!await evaluate("document.querySelector('.reward').textContent.includes('ผลึกหัวใจชิ้นที่ 1')"))throw new Error('ไม่พบรางวัลผลึกหัวใจชิ้นที่ 1');
      await click('#next');
      await waitFor('.story-screen');
      onboarding.push(await metrics('player-world-one-ending',name));
      await click('#skip');
      await waitFor('[data-level="6"]:not(:disabled)');
      if(!await evaluate(`(()=>{
        const saved=JSON.parse(localStorage.getItem(KEY));
        return !navigator.onLine && saved.unlocked===6 && saved.stars[5]===3 &&
          saved.crystals===${crystals+30} && saved.items.filter(item=>item.includes('ผลึกหัวใจชิ้นที่ 1')).length===1;
      })()`))throw new Error('เซฟรางวัลหรือการปลดล็อก World 2 ไม่ครบ');
      onboarding.push(await metrics('player-world-two-unlocked',name));
      await click('[data-level="6"]');
      await click('#skip');
      for(const spot of [0,1,2])await click(`[data-spot="${spot}"]`);
      await click('#solve');
      onboarding.push(await metrics('player-sixth-level-puzzle',name));
      await click(`#puzzle [data-v="${569+374}"]`);
      await click('#castChoice');
      await waitFor('.reward');
      if(!await evaluate("document.querySelector('.reward').textContent.includes('ศิลาจันทร์คู่')"))throw new Error('ไม่พบรางวัลศิลาจันทร์คู่');
      await click('#next');
      await waitFor('[data-level="7"]:not(:disabled)');
      if(!await evaluate(`(()=>{
        const saved=JSON.parse(localStorage.getItem(KEY));
        return !navigator.onLine && saved.unlocked===7 && saved.stars[6]===3 &&
          saved.crystals===${crystals+40} && saved.items.filter(item=>item.includes('ศิลาจันทร์คู่')).length===1;
      })()`))throw new Error('เซฟรางวัลหรือการปลดล็อกด่าน 7 ไม่ครบ');
      onboarding.push(await metrics('player-seventh-level-unlocked',name));
      await click('[data-level="7"]');
      await click('#skip');
      for(const spot of [0,1,2])await click(`[data-spot="${spot}"]`);
      await click('#solve');
      onboarding.push(await metrics('player-seventh-level-puzzle',name));
      let remaining=915;
      for(const part of [400,50,8]){
        await click(`[data-shard][data-value="${part}"]`);
        await click(`[data-place="${part}"]`);
        remaining-=part;
        if(await evaluate("Number(document.querySelector('#crystalTotal').textContent)")!==remaining)throw new Error('ยอดคริสตัลระหว่างลบไม่ถูกต้อง');
      }
      await click('#repairCrystal');
      await waitFor('.reward');
      if(!await evaluate("document.querySelector('.reward').textContent.includes('แกนคริสตัลสมบูรณ์')"))throw new Error('ไม่พบรางวัลแกนคริสตัลสมบูรณ์');
      await click('#next');
      await waitFor('[data-level="8"]:not(:disabled)');
      if(!await evaluate(`(()=>{
        const saved=JSON.parse(localStorage.getItem(KEY));
        return !navigator.onLine && saved.unlocked===8 && saved.stars[7]===3 &&
          saved.crystals===${crystals+50} && saved.items.filter(item=>item.includes('แกนคริสตัลสมบูรณ์')).length===1;
      })()`))throw new Error('เซฟรางวัลหรือการปลดล็อกด่าน 8 ไม่ครบ');
      onboarding.push(await metrics('player-eighth-level-unlocked',name));
      await click('[data-level="8"]');
      await click('#skip');
      for(const spot of [0,1,2])await click(`[data-spot="${spot}"]`);
      await click('#solve');
      onboarding.push(await metrics('player-eighth-level-puzzle',name));
      for(let fish=0;fish<8;fish++){
        await click(`[data-fish="${fish}"]`);
        if(await evaluate("Number(document.querySelector('#scaleCount').textContent)")!==(fish+1)*7)throw new Error('จำนวนเกล็ดปลาไม่ถูกต้อง');
      }
      await click('#releaseRainbow');
      await waitFor('.reward');
      if(!await evaluate("document.querySelector('.reward').textContent.includes('เกล็ดรุ้งแปดสี')"))throw new Error('ไม่พบรางวัลเกล็ดรุ้งแปดสี');
      await click('#next');
      await waitFor('[data-level="9"]:not(:disabled)');
      if(!await evaluate(`(()=>{
        const saved=JSON.parse(localStorage.getItem(KEY));
        return !navigator.onLine && saved.unlocked===9 && saved.stars[8]===3 &&
          saved.crystals===${crystals+60} && saved.items.filter(item=>item.includes('เกล็ดรุ้งแปดสี')).length===1;
      })()`))throw new Error('เซฟรางวัลหรือการปลดล็อกด่าน 9 ไม่ครบ');
      onboarding.push(await metrics('player-ninth-level-unlocked',name));
      await click('[data-level="9"]');
      await click('#skip');
      for(const spot of [0,1,2])await click(`[data-spot="${spot}"]`);
      await click('#solve');
      onboarding.push(await metrics('player-ninth-level-puzzle',name));
      let leaves=189;
      for(const [index,bundle] of [200,50,6].entries()){
        await click(`[data-leaf="${index}"]`);
        leaves+=bundle;
        if(await evaluate("Number(document.querySelector('#leafCount').textContent)")!==leaves)throw new Error('ยอดใบไม้ระหว่างบวกไม่ถูกต้อง');
      }
      await click('#openLeafGate');
      await waitFor('.reward');
      if(!await evaluate("document.querySelector('.reward').textContent.includes('ตราประตูใบไม้')"))throw new Error('ไม่พบรางวัลตราประตูใบไม้');
      await click('#next');
      await waitFor('[data-level="10"]:not(:disabled)');
      if(!await evaluate(`(()=>{
        const saved=JSON.parse(localStorage.getItem(KEY));
        return !navigator.onLine && saved.unlocked===10 && saved.stars[9]===3 &&
          saved.crystals===${crystals+70} && saved.items.filter(item=>item.includes('ตราประตูใบไม้')).length===1;
      })()`))throw new Error('เซฟรางวัลหรือการปลดล็อกด่าน 10 ไม่ครบ');
      onboarding.push(await metrics('player-tenth-level-unlocked',name));
      await click('[data-level="10"]');
      await click('#skip');
      for(const spot of [0,1,2])await click(`[data-spot="${spot}"]`);
      await click('#solve');
      onboarding.push(await metrics('player-tenth-level-puzzle',name));
      let sand=600;
      for(const [index,scoop] of [100,40,5].entries()){
        await click(`[data-sand="${index}"]`);
        sand-=scoop;
        if(await evaluate("Number(document.querySelector('#sandCount').textContent)")!==sand)throw new Error('น้ำหนักทรายระหว่างลบไม่ถูกต้อง');
      }
      await click('#restoreOasis');
      await waitFor('.reward');
      if(!await evaluate("document.querySelector('.reward').textContent.includes('เม็ดทรายแห่งโอเอซิส')"))throw new Error('ไม่พบรางวัลเม็ดทรายแห่งโอเอซิส');
      await click('#next');
      await waitFor('.story-screen');
      onboarding.push(await metrics('player-world-two-ending',name));
      await click('#skip');
      await waitFor('[data-level="11"]:not(:disabled)');
      if(!await evaluate(`(()=>{
        const saved=JSON.parse(localStorage.getItem(KEY));
        return !navigator.onLine && saved.unlocked===11 && saved.stars[10]===3 &&
          saved.crystals===${crystals+80} && saved.items.filter(item=>item.includes('เม็ดทรายแห่งโอเอซิส')).length===1;
      })()`))throw new Error('เซฟรางวัลหรือการปลดล็อก World 3 ไม่ครบ');
      onboarding.push(await metrics('player-world-three-unlocked',name));
      await click('[data-level="11"]');
      await click('#skip');
      for(const spot of [0,1,2])await click(`[data-spot="${spot}"]`);
      await click('#solve');
      onboarding.push(await metrics('player-eleventh-level-puzzle',name));
      for(let ring=0;ring<6;ring++){
        await click(`[data-mushroom-ring="${ring}"]`);
        const equation=`${ring+1} × 7 = ${(ring+1)*7} ดวง`;
        if(await evaluate("document.querySelector('#mushroomEquation').textContent")!==equation)throw new Error('สมการจำนวนโคมเห็ดไม่ถูกต้อง');
      }
      await click('#wakeMushroomCity');
      await waitFor('.reward');
      if(!await evaluate("document.querySelector('.reward').textContent.includes('โคมเห็ดรุ่งอรุณ')"))throw new Error('ไม่พบรางวัลโคมเห็ดรุ่งอรุณ');
      await click('#next');
      await waitFor('[data-level="12"]:not(:disabled)');
      if(!await evaluate(`(()=>{
        const saved=JSON.parse(localStorage.getItem(KEY));
        return !navigator.onLine && saved.unlocked===12 && saved.stars[11]===3 &&
          saved.crystals===${crystals+90} && saved.items.filter(item=>item.includes('โคมเห็ดรุ่งอรุณ')).length===1;
      })()`))throw new Error('เซฟรางวัลหรือการปลดล็อกด่าน 12 ไม่ครบ');
      onboarding.push(await metrics('player-twelfth-level-unlocked',name));
      await click('[data-level="12"]');
      await click('#skip');
      for(const spot of [0,1,2])await click(`[data-spot="${spot}"]`);
      await click('#solve');
      onboarding.push(await metrics('player-twelfth-level-puzzle',name));
      let lanternPower=295;
      for(const [index,part] of [300,40,8].entries()){
        await click(`[data-lantern-part="${index}"]`);
        lanternPower+=part;
        if(await evaluate("Number(document.querySelector('#fogPowerValue').textContent)")!==lanternPower)throw new Error('พลังตะเกียงระหว่างบวกไม่ถูกต้อง');
      }
      await click('#clearFog');
      await waitFor('.reward');
      if(!await evaluate("document.querySelector('.reward').textContent.includes('ตะเกียงหมอกใส')"))throw new Error('ไม่พบรางวัลตะเกียงหมอกใส');
      await click('#next');
      await waitFor('[data-level="13"]:not(:disabled)');
      if(!await evaluate(`(()=>{
        const saved=JSON.parse(localStorage.getItem(KEY));
        return !navigator.onLine && saved.unlocked===13 && saved.stars[12]===3 &&
          saved.crystals===${crystals+100} && saved.items.filter(item=>item.includes('ตะเกียงหมอกใส')).length===1;
      })()`))throw new Error('เซฟรางวัลหรือการปลดล็อกด่าน 13 ไม่ครบ');
      onboarding.push(await metrics('player-thirteenth-level-unlocked',name));
      await click('[data-level="13"]');
      await click('#skip');
      for(const spot of [0,1,2])await click(`[data-spot="${spot}"]`);
      await click('#solve');
      onboarding.push(await metrics('player-thirteenth-level-puzzle',name));
      let voices=823;
      for(const [index,part] of [100,70,9].entries()){
        await click(`[data-cursed-voice="${index}"]`);
        voices-=part;
        if(await evaluate("Number(document.querySelector('#choirVoices').textContent)")!==voices)throw new Error('จำนวนเสียงระหว่างลบไม่ถูกต้อง');
      }
      await click('#revealSong');
      await waitFor('.reward');
      if(!await evaluate("document.querySelector('.reward').textContent.includes('โน้ตกลีบดอกทอง')"))throw new Error('ไม่พบรางวัลโน้ตกลีบดอกทอง');
      await click('#next');
      await waitFor('[data-level="14"]:not(:disabled)');
      if(!await evaluate(`(()=>{
        const saved=JSON.parse(localStorage.getItem(KEY));
        return !navigator.onLine && saved.unlocked===14 && saved.stars[13]===3 &&
          saved.crystals===${crystals+110} && saved.items.filter(item=>item.includes('โน้ตกลีบดอกทอง')).length===1;
      })()`))throw new Error('เซฟรางวัลหรือการปลดล็อกด่าน 14 ไม่ครบ');
      onboarding.push(await metrics('player-fourteenth-level-unlocked',name));
      await click('[data-level="14"]');
      await click('#skip');
      for(const spot of [0,1,2])await click(`[data-spot="${spot}"]`);
      await click('#solve');
      onboarding.push(await metrics('player-fourteenth-level-puzzle',name));
      for(let boat=0;boat<4;boat++){
        await click(`[data-lotus-boat="${boat}"]`);
        if(await evaluate("Number(document.querySelector('#dropCount').textContent)")!==(boat+1)*6)throw new Error('จำนวนหยดแสงบนเรือไม่ถูกต้อง');
      }
      await click('#sailLotus');
      await waitFor('.reward');
      if(!await evaluate("document.querySelector('.reward').textContent.includes('หยดน้ำตาเอลฟ์')"))throw new Error('ไม่พบรางวัลหยดน้ำตาเอลฟ์');
      await click('#next');
      await waitFor('[data-level="15"]:not(:disabled)');
      if(!await evaluate(`(()=>{
        const saved=JSON.parse(localStorage.getItem(KEY));
        return !navigator.onLine && saved.unlocked===15 && saved.stars[14]===3 &&
          saved.crystals===${crystals+120} && saved.items.filter(item=>item.includes('หยดน้ำตาเอลฟ์')).length===1;
      })()`))throw new Error('เซฟรางวัลหรือการปลดล็อกด่าน 15 ไม่ครบ');
      onboarding.push(await metrics('player-fifteenth-level-unlocked',name));
      await click('[data-level="15"]');
      await click('#skip');
      for(const spot of [0,1,2,3])await click(`[data-spot="${spot}"]`);
      await click('#solve');
      onboarding.push(await metrics('player-fifteenth-level-puzzle',name));
      let forestPower=367;
      for(const [index,part] of [400,80,5].entries()){
        await click(`[data-root-step="${index}"]`);
        forestPower+=part;
        if(await evaluate("Number(document.querySelector('#forestPower').textContent)")!==forestPower)throw new Error('พลังต้นไม้ระหว่างบวกไม่ถูกต้อง');
      }
      await click('#breakChains');
      await waitFor('.reward');
      if(!await evaluate("document.querySelector('.reward').textContent.includes('ผลึกหัวใจชิ้นที่ 3')"))throw new Error('ไม่พบรางวัลผลึกหัวใจชิ้นที่ 3');
      await click('#next');
      await waitFor('.story-screen');
      onboarding.push(await metrics('player-world-three-ending',name));
      await click('#skip');
      await waitFor('[data-level="16"]:not(:disabled)');
      if(!await evaluate(`(()=>{
        const saved=JSON.parse(localStorage.getItem(KEY));
        return !navigator.onLine && saved.unlocked===16 && saved.stars[15]===3 &&
          saved.crystals===${crystals+130} && saved.items.filter(item=>item.includes('ผลึกหัวใจชิ้นที่ 3')).length===1;
      })()`))throw new Error('เซฟรางวัลหรือการปลดล็อก World 4 ไม่ครบ');
      onboarding.push(await metrics('player-world-four-unlocked',name));
      await click('[data-level="16"]');
      await click('#skip');
      for(const spot of [0,1,2])await click(`[data-spot="${spot}"]`);
      await click('#solve');
      onboarding.push(await metrics('player-sixteenth-level-puzzle',name));
      let stones=500;
      for(const [index,part] of [200,70,3].entries()){
        await click(`[data-stone-part="${index}"]`);
        stones-=part;
        if(await evaluate("Number(document.querySelector('#stoneCount').textContent)")!==stones)throw new Error('จำนวนศิลาระหว่างลบไม่ถูกต้อง');
      }
      await click('#openSkyGate');
      await waitFor('.reward');
      if(!await evaluate("document.querySelector('.reward').textContent.includes('เศษระฆังศิลา')"))throw new Error('ไม่พบรางวัลเศษระฆังศิลา');
      await click('#next');
      await waitFor('[data-level="17"]:not(:disabled)');
      if(!await evaluate(`(()=>{
        const saved=JSON.parse(localStorage.getItem(KEY));
        return !navigator.onLine && saved.unlocked===17 && saved.stars[16]===3 &&
          saved.crystals===${crystals+140} && saved.items.filter(item=>item.includes('เศษระฆังศิลา')).length===1;
      })()`))throw new Error('เซฟรางวัลหรือการปลดล็อกด่าน 17 ไม่ครบ');
      onboarding.push(await metrics('player-seventeenth-level-unlocked',name));
      await click('[data-level="17"]');
      await click('#skip');
      for(const spot of [0,1,2])await click(`[data-spot="${spot}"]`);
      await click('#solve');
      onboarding.push(await metrics('player-seventeenth-level-puzzle',name));
      for(let wave=0;wave<5;wave++){
        await click(`[data-spell-wave="${wave}"]`);
        if(await evaluate("Number(document.querySelector('#shieldPower').textContent)")!==(wave+1)*9)throw new Error('พลังโล่สะสมไม่ถูกต้อง');
      }
      await click('#reflectSpell');
      await waitFor('.reward');
      if(!await evaluate("document.querySelector('.reward').textContent.includes('ตราผู้พิทักษ์เมฆ')"))throw new Error('ไม่พบรางวัลตราผู้พิทักษ์เมฆ');
      await click('#next');
      await waitFor('[data-level="18"]:not(:disabled)');
      if(!await evaluate(`(()=>{
        const saved=JSON.parse(localStorage.getItem(KEY));
        return !navigator.onLine && saved.unlocked===18 && saved.stars[17]===3 &&
          saved.crystals===${crystals+150} && saved.items.filter(item=>item.includes('ตราผู้พิทักษ์เมฆ')).length===1;
      })()`))throw new Error('เซฟรางวัลหรือการปลดล็อกด่าน 18 ไม่ครบ');
      onboarding.push(await metrics('player-eighteenth-level-unlocked',name));
      await click('[data-level="18"]');
      await click('#skip');
      for(const spot of [0,1,2])await click(`[data-spot="${spot}"]`);
      await click('#solve');
      onboarding.push(await metrics('player-eighteenth-level-puzzle',name));
      let notes=472;
      for(const [index,part] of [300,80,9].entries()){
        await click(`[data-music-part="${index}"]`);
        notes+=part;
        if(await evaluate("Number(document.querySelector('#musicNoteCount').textContent)")!==notes)throw new Error('จำนวนโน้ตระหว่างบวกไม่ถูกต้อง');
      }
      await click('#crossMusicBridge');
      await waitFor('.reward');
      if(!await evaluate("document.querySelector('.reward').textContent.includes('คีย์โน้ตแห่งความสุข')"))throw new Error('ไม่พบรางวัลคีย์โน้ตแห่งความสุข');
      await click('#next');
      await waitFor('[data-level="19"]:not(:disabled)');
      if(!await evaluate(`(()=>{
        const saved=JSON.parse(localStorage.getItem(KEY));
        return !navigator.onLine && saved.unlocked===19 && saved.stars[18]===3 &&
          saved.crystals===${crystals+160} && saved.items.filter(item=>item.includes('คีย์โน้ตแห่งความสุข')).length===1;
      })()`))throw new Error('เซฟรางวัลหรือการปลดล็อกด่าน 19 ไม่ครบ');
      onboarding.push(await metrics('player-nineteenth-level-unlocked',name));
      const worldFourFinalLevels=[
        {id:19,spots:3,initial:721,changes:[-400,-50,-6],step:'data-mirror-part',total:'#mirrorCount',submit:'#followTruePath',reward:'เข็มทิศกระจกจริง'},
        {id:20,spots:4,initial:0,changes:Array(8).fill(3),step:'data-magic-animal',total:'#lightDropCount',submit:'#cleanseLake',reward:'ผลึกหัวใจชิ้นที่ 4'}
      ];
      for(const level of worldFourFinalLevels){
        await click(`[data-level="${level.id}"]`);
        await click('#skip');
        for(let spot=0;spot<level.spots;spot++)await click(`[data-spot="${spot}"]`);
        await click('#solve');
        onboarding.push(await metrics(`player-level-${level.id}-puzzle`,name));
        let total=level.initial;
        for(const [index,change] of level.changes.entries()){
          await click(`[${level.step}="${index}"]`);
          total+=change;
          if(await evaluate(`Number(document.querySelector(${JSON.stringify(level.total)}).textContent)`)!==total)throw new Error(`ค่าระหว่างคำนวณด่าน ${level.id} ไม่ถูกต้อง`);
        }
        await click(level.submit);
        await waitFor('.reward');
        if(!await evaluate(`document.querySelector('.reward').textContent.includes(${JSON.stringify(level.reward)})`))throw new Error(`ไม่พบรางวัลด่าน ${level.id}`);
        await click('#next');
        if(level.id===20){
          await waitFor('.story-screen');
          onboarding.push(await metrics('player-world-four-ending',name));
          await click('#skip');
        }
        await waitFor(`[data-level="${level.id+1}"]:not(:disabled)`);
        const saved=await evaluate('JSON.parse(localStorage.getItem(KEY))');
        if(await evaluate('navigator.onLine') || saved.unlocked!==level.id+1 || saved.stars[level.id]!==3 ||
          saved.crystals!==crystals+(level.id-2)*10 || saved.items.filter(item=>item.includes(level.reward)).length!==1){
          throw new Error(`เซฟรางวัลหรือการปลดล็อกหลังด่าน ${level.id} ไม่ครบ`);
        }
      }
      onboarding.push(await metrics('player-world-five-unlocked',name));
      await click('[data-level="21"]');
      await click('#skip');
      for(const spot of [0,1,2])await click(`[data-spot="${spot}"]`);
      await click('#solve');
      onboarding.push(await metrics('player-level-21-puzzle',name));
      let memories=587;
      for(const [index,part] of [200,30,5].entries()){
        await click(`[data-memory-part="${index}"]`);
        memories+=part;
        if(await evaluate("Number(document.querySelector('#memoryCount').textContent)")!==memories)throw new Error('จำนวนความทรงจำระหว่างบวกไม่ถูกต้อง');
      }
      await click('#revealMemoryMap');
      await waitFor('.reward');
      if(!await evaluate("document.querySelector('.reward').textContent.includes('เมล็ดความทรงจำอบอุ่น')"))throw new Error('ไม่พบรางวัลเมล็ดความทรงจำอบอุ่น');
      await click('#next');
      await waitFor('[data-level="22"]:not(:disabled)');
      const memorySave=await evaluate('JSON.parse(localStorage.getItem(KEY))');
      if(await evaluate('navigator.onLine') || memorySave.unlocked!==22 || memorySave.stars[21]!==3 ||
        memorySave.crystals!==crystals+190 || memorySave.items.filter(item=>item.includes('เมล็ดความทรงจำอบอุ่น')).length!==1){
        throw new Error('เซฟรางวัลหรือการปลดล็อกด่าน 22 ไม่ครบ');
      }
      onboarding.push(await metrics('player-level-22-unlocked',name));
      await click('[data-level="22"]');
      await click('#skip');
      for(const spot of [0,1,2])await click(`[data-spot="${spot}"]`);
      await click('#solve');
      onboarding.push(await metrics('player-level-22-puzzle',name));
      let days=900;
      for(const [index,part] of [300,80,7].entries()){
        await click(`[data-time-part="${index}"]`);
        days-=part;
        if(await evaluate("Number(document.querySelector('#dayCount').textContent)")!==days)throw new Error('จำนวนวันระหว่างลบไม่ถูกต้อง');
      }
      await click('#wakeStatues');
      await waitFor('.reward');
      if(!await evaluate("document.querySelector('.reward').textContent.includes('เศษนาฬิกาแห่งความหวัง')"))throw new Error('ไม่พบรางวัลเศษนาฬิกาแห่งความหวัง');
      await click('#next');
      await waitFor('[data-level="23"]:not(:disabled)');
      const timeSave=await evaluate('JSON.parse(localStorage.getItem(KEY))');
      if(await evaluate('navigator.onLine') || timeSave.unlocked!==23 || timeSave.stars[22]!==3 ||
        timeSave.crystals!==memorySave.crystals+10 || timeSave.items.filter(item=>item.includes('เศษนาฬิกาแห่งความหวัง')).length!==1){
        throw new Error('เซฟรางวัลหรือการปลดล็อกด่าน 23 ไม่ครบ');
      }
      onboarding.push(await metrics('player-level-23-unlocked',name));
      await click('[data-level="23"]');
      await click('#skip');
      for(const spot of [0,1,2])await click(`[data-spot="${spot}"]`);
      await click('#solve');
      onboarding.push(await metrics('player-level-23-puzzle',name));
      for(let flower=0;flower<7;flower++){
        await click(`[data-night-flower="${flower}"]`);
        if(await evaluate("Number(document.querySelector('#petalCount').textContent)")!==(flower+1)*8)throw new Error('จำนวนกลีบสะสมไม่ถูกต้อง');
      }
      await click('#openNightPath');
      await waitFor('.reward');
      if(!await evaluate("document.querySelector('.reward').textContent.includes('กลีบราตรีเจ็ดดาว')"))throw new Error('ไม่พบรางวัลกลีบราตรีเจ็ดดาว');
      await click('#next');
      await waitFor('[data-level="24"]:not(:disabled)');
      const flowerSave=await evaluate('JSON.parse(localStorage.getItem(KEY))');
      if(await evaluate('navigator.onLine') || flowerSave.unlocked!==24 || flowerSave.stars[23]!==3 ||
        flowerSave.crystals!==timeSave.crystals+10 || flowerSave.items.filter(item=>item.includes('กลีบราตรีเจ็ดดาว')).length!==1){
        throw new Error('เซฟรางวัลหรือการปลดล็อกด่าน 24 ไม่ครบ');
      }
      onboarding.push(await metrics('player-level-24-unlocked',name));
      await click('[data-level="24"]');
      await click('#skip');
      for(const spot of [0,1,2])await click(`[data-spot="${spot}"]`);
      await click('#solve');
      onboarding.push(await metrics('player-level-24-puzzle',name));
      let signals=175;
      for(const [index,part] of [200,80,8].entries()){
        await click(`[data-signal-part="${index}"]`);
        signals+=part;
        if(await evaluate("Number(document.querySelector('#signalCount').textContent)")!==signals)throw new Error('จำนวนสัญญาณระหว่างบวกไม่ถูกต้อง');
      }
      await click('#openRescueGate');
      await waitFor('.reward');
      if(!await evaluate("document.querySelector('.reward').textContent.includes('ตรากุญแจสองเผ่าพันธุ์')"))throw new Error('ไม่พบรางวัลตรากุญแจสองเผ่าพันธุ์');
      await click('#next');
      await waitFor('[data-level="25"]:not(:disabled)');
      const rescueSave=await evaluate('JSON.parse(localStorage.getItem(KEY))');
      if(await evaluate('navigator.onLine') || rescueSave.unlocked!==25 || rescueSave.stars[24]!==3 ||
        rescueSave.crystals!==flowerSave.crystals+10 || rescueSave.items.filter(item=>item.includes('ตรากุญแจสองเผ่าพันธุ์')).length!==1){
        throw new Error('เซฟรางวัลหรือการปลดล็อกด่าน 25 ไม่ครบ');
      }
      onboarding.push(await metrics('player-level-25-unlocked',name));
      await click('[data-level="25"]');
      await click('#skip');
      for(const spot of [0,1,2])await click(`[data-spot="${spot}"]`);
      await click('#solve');
      onboarding.push(await metrics('player-level-25-puzzle',name));
      let energy=950;
      for(const [index,part] of [400,80,9].entries()){
        await click(`[data-energy-part="${index}"]`);
        energy-=part;
        if(await evaluate("Number(document.querySelector('#energyCount').textContent)")!==energy)throw new Error('พลังระหว่างลบไม่ถูกต้อง');
      }
      await click('#restoreHeartCrystal');
      await waitFor('.reward');
      if(!await evaluate("document.querySelector('.reward').textContent.includes('ผลึกหัวใจชิ้นที่ 5')"))throw new Error('ไม่พบผลึกหัวใจชิ้นที่ 5');
      await click('#next');
      await waitFor('.story-screen');
      onboarding.push(await metrics('player-world-five-ending',name));
      await click('#skip');
      await waitFor('[data-level="26"]:not(:disabled)');
      const hallSave=await evaluate('JSON.parse(localStorage.getItem(KEY))');
      if(await evaluate('navigator.onLine') || hallSave.unlocked!==26 || hallSave.stars[25]!==3 ||
        hallSave.crystals!==rescueSave.crystals+10 || hallSave.items.filter(item=>item.includes('ผลึกหัวใจชิ้นที่ 5')).length!==1){
        throw new Error('เซฟรางวัลหรือการปลดล็อก World 6 ไม่ครบ');
      }
      onboarding.push(await metrics('player-world-six-unlocked',name));
      await click('[data-level="26"]');
      await click('#skip');
      for(const spot of [0,1,2])await click(`[data-spot="${spot}"]`);
      await click('#solve');
      onboarding.push(await metrics('player-level-26-puzzle',name));
      for(let ring=0;ring<6;ring++){
        await click(`[data-spell-ring="${ring}"]`);
        if(await evaluate("Number(document.querySelector('#spellPower').textContent)")!==(ring+1)*9)throw new Error('พลังวงแหวนสะสมไม่ถูกต้อง');
      }
      await click('#openOwlStair');
      await waitFor('.reward');
      if(!await evaluate("document.querySelector('.reward').textContent.includes('ตราหกคาถา')"))throw new Error('ไม่พบรางวัลตราหกคาถา');
      await click('#next');
      await waitFor('[data-level="27"]:not(:disabled)');
      const ringSave=await evaluate('JSON.parse(localStorage.getItem(KEY))');
      if(await evaluate('navigator.onLine') || ringSave.unlocked!==27 || ringSave.stars[26]!==3 ||
        ringSave.crystals!==hallSave.crystals+10 || ringSave.items.filter(item=>item.includes('ตราหกคาถา')).length!==1){
        throw new Error('เซฟรางวัลหรือการปลดล็อกด่าน 27 ไม่ครบ');
      }
      onboarding.push(await metrics('player-level-27-unlocked',name));
      await click('[data-level="27"]');
      await click('#skip');
      for(const spot of [0,1,2])await click(`[data-spot="${spot}"]`);
      await click('#solve');
      onboarding.push(await metrics('player-level-27-puzzle',name));
      let owls=312;
      for(const [index,part] of [200,40,9].entries()){
        await click(`[data-owl-part="${index}"]`);
        owls+=part;
        if(await evaluate("Number(document.querySelector('#owlTotal').textContent)")!==owls)throw new Error('จำนวนนกฮูกระหว่างบวกไม่ถูกต้อง');
      }
      await click('#liftOwlStair');
      await waitFor('.reward');
      if(!await evaluate("document.querySelector('.reward').textContent.includes('ขนนกฮูกนำทาง')"))throw new Error('ไม่พบรางวัลขนนกฮูกนำทาง');
      await click('#next');
      await waitFor('[data-level="28"]:not(:disabled)');
      const owlSave=await evaluate('JSON.parse(localStorage.getItem(KEY))');
      if(await evaluate('navigator.onLine') || owlSave.unlocked!==28 || owlSave.stars[27]!==3 ||
        owlSave.crystals!==ringSave.crystals+10 || owlSave.items.filter(item=>item.includes('ขนนกฮูกนำทาง')).length!==1){
        throw new Error('เซฟรางวัลหรือการปลดล็อกด่าน 28 ไม่ครบ');
      }
      onboarding.push(await metrics('player-level-28-unlocked',name));
      await click('[data-level="28"]');
      await click('#skip');
      for(const spot of [0,1,2])await click(`[data-spot="${spot}"]`);
      await click('#solve');
      onboarding.push(await metrics('player-level-28-puzzle',name));
      let stairEnergy=850;
      for(const [index,part] of [400,90,5].entries()){
        await click(`[data-shadow-part="${index}"]`);
        stairEnergy-=part;
        if(await evaluate("Number(document.querySelector('#energyTotal').textContent)")!==stairEnergy)throw new Error('พลังบันไดระหว่างลบไม่ถูกต้อง');
      }
      await click('#openPotionRoom');
      await waitFor('.reward');
      if(!await evaluate("document.querySelector('.reward').textContent.includes('ศิลาพลังคงเหลือ')"))throw new Error('ไม่พบรางวัลศิลาพลังคงเหลือ');
      await click('#next');
      await waitFor('[data-level="29"]:not(:disabled)');
      const stairSave=await evaluate('JSON.parse(localStorage.getItem(KEY))');
      if(await evaluate('navigator.onLine') || stairSave.unlocked!==29 || stairSave.stars[28]!==3 ||
        stairSave.crystals!==owlSave.crystals+10 || stairSave.items.filter(item=>item.includes('ศิลาพลังคงเหลือ')).length!==1){
        throw new Error('เซฟรางวัลหรือการปลดล็อกด่าน 29 ไม่ครบ');
      }
      onboarding.push(await metrics('player-level-29-unlocked',name));
      await click('[data-level="29"]');
      await click('#skip');
      for(const spot of [0,1,2])await click(`[data-spot="${spot}"]`);
      await click('#solve');
      onboarding.push(await metrics('player-level-29-puzzle',name));
      for(let bottle=0;bottle<7;bottle++){
        await click(`[data-potion="${bottle}"]`);
        if(await evaluate("Number(document.querySelector('#levitationPower').textContent)")!==(bottle+1)*8)throw new Error('พลังลอยตัวสะสมไม่ถูกต้อง');
      }
      await click('#raiseLibraryStair');
      await waitFor('.reward');
      if(!await evaluate("document.querySelector('.reward').textContent.includes('น้ำยาเจ็ดประกาย')"))throw new Error('ไม่พบรางวัลน้ำยาเจ็ดประกาย');
      await click('#next');
      await waitFor('[data-level="30"]:not(:disabled)');
      const potionSave=await evaluate('JSON.parse(localStorage.getItem(KEY))');
      if(await evaluate('navigator.onLine') || potionSave.unlocked!==30 || potionSave.stars[29]!==3 ||
        potionSave.crystals!==stairSave.crystals+10 || potionSave.items.filter(item=>item.includes('น้ำยาเจ็ดประกาย')).length!==1){
        throw new Error('เซฟรางวัลหรือการปลดล็อกด่าน 30 ไม่ครบ');
      }
      onboarding.push(await metrics('player-level-30-unlocked',name));
      await click('[data-level="30"]');
      await click('#skip');
      for(const spot of [0,1,2,3])await click(`[data-spot="${spot}"]`);
      await click('#solve');
      onboarding.push(await metrics('player-level-30-puzzle',name));
      let books=436;
      for(const [index,part] of [200,90,7].entries()){
        await click(`[data-book-part="${index}"]`);
        books+=part;
        if(await evaluate("Number(document.querySelector('#libraryTotal').textContent)")!==books)throw new Error('จำนวนหนังสือระหว่างบวกไม่ถูกต้อง');
      }
      await click('#restoreSixthCrystal');
      await waitFor('.reward');
      if(!await evaluate("document.querySelector('.reward').textContent.includes('ผลึกหัวใจชิ้นที่ 6')"))throw new Error('ไม่พบผลึกหัวใจชิ้นที่ 6');
      await click('#next');
      await waitFor('.story-screen');
      onboarding.push(await metrics('player-world-six-ending',name));
      await click('#skip');
      await waitFor('[data-level="31"]:not(:disabled)');
      const librarySave=await evaluate('JSON.parse(localStorage.getItem(KEY))');
      if(await evaluate('navigator.onLine') || librarySave.unlocked!==31 || librarySave.stars[30]!==3 ||
        librarySave.crystals!==potionSave.crystals+10 || librarySave.items.filter(item=>item.includes('ผลึกหัวใจชิ้นที่ 6')).length!==1){
        throw new Error('เซฟรางวัลหรือการปลดล็อก World 7 ไม่ครบ');
      }
      onboarding.push(await metrics('player-world-seven-unlocked',name));
      await click('[data-level="31"]');
      await click('#skip');
      for(const spot of [0,1,2])await click(`[data-spot="${spot}"]`);
      await click('#solve');
      onboarding.push(await metrics('player-level-31-puzzle',name));
      let flowers=621;
      for(const [index,part] of [100,80,5].entries()){
        await click(`[data-wilted-part="${index}"]`);
        flowers-=part;
        if(await evaluate("Number(document.querySelector('#gardenTotal').textContent)")!==flowers)throw new Error('จำนวนดอกไม้ระหว่างลบไม่ถูกต้อง');
      }
      await click('#awakenLifeGarden');
      await waitFor('.reward');
      if(!await evaluate("document.querySelector('.reward').textContent.includes('เมล็ดชีวิตเรืองแสง')"))throw new Error('ไม่พบเมล็ดชีวิตเรืองแสง');
      await click('#next');
      await waitFor('[data-level="32"]:not(:disabled)');
      const gardenSave=await evaluate('JSON.parse(localStorage.getItem(KEY))');
      if(await evaluate('navigator.onLine') || gardenSave.unlocked!==32 || gardenSave.stars[31]!==3 ||
        gardenSave.crystals!==librarySave.crystals+10 || gardenSave.items.filter(item=>item.includes('เมล็ดชีวิตเรืองแสง')).length!==1){
        throw new Error('เซฟรางวัลหรือการปลดล็อกด่าน 32 ไม่ครบ');
      }
      onboarding.push(await metrics('player-level-32-unlocked',name));
      await click('[data-level="32"]');
      await click('#skip');
      for(const spot of [0,1,2])await click(`[data-spot="${spot}"]`);
      await click('#solve');
      onboarding.push(await metrics('player-level-32-puzzle',name));
      for(let bird=0;bird<8;bird++){
        await click(`[data-humming-bird="${bird}"]`);
        if(await evaluate("Number(document.querySelector('#nectarTotal').textContent)")!==(bird+1)*5)throw new Error('จำนวนจังหวะน้ำหวานสะสมไม่ถูกต้อง');
      }
      await click('#openIcePath');
      await waitFor('.reward');
      if(!await evaluate("document.querySelector('.reward').textContent.includes('ขนนกฮัมมิ่งเบิร์ด')"))throw new Error('ไม่พบรางวัลขนนกฮัมมิ่งเบิร์ด');
      await click('#next');
      await waitFor('[data-level="33"]:not(:disabled)');
      const nectarSave=await evaluate('JSON.parse(localStorage.getItem(KEY))');
      if(await evaluate('navigator.onLine') || nectarSave.unlocked!==33 || nectarSave.stars[32]!==3 ||
        nectarSave.crystals!==gardenSave.crystals+10 || nectarSave.items.filter(item=>item.includes('ขนนกฮัมมิ่งเบิร์ด')).length!==1){
        throw new Error('เซฟรางวัลหรือการปลดล็อกด่าน 33 ไม่ครบ');
      }
      onboarding.push(await metrics('player-level-33-unlocked',name));
      await click('[data-level="33"]');
      await click('#skip');
      for(const spot of [0,1,2])await click(`[data-spot="${spot}"]`);
      await click('#solve');
      onboarding.push(await metrics('player-level-33-puzzle',name));
      let ice=279;
      for(const [index,part] of [300,50,4].entries()){
        await click(`[data-ice-part="${index}"]`);
        ice+=part;
        if(await evaluate("Number(document.querySelector('#iceTotal').textContent)")!==ice)throw new Error('จำนวนก้อนน้ำแข็งสะสมไม่ถูกต้อง');
      }
      await click('#crossIceBridge');
      await waitFor('.reward');
      if(!await evaluate("document.querySelector('.reward').textContent.includes('แกนน้ำแข็งสองสี')"))throw new Error('ไม่พบรางวัลแกนน้ำแข็งสองสี');
      await click('#next');
      await waitFor('[data-level="34"]:not(:disabled)');
      const iceSave=await evaluate('JSON.parse(localStorage.getItem(KEY))');
      if(await evaluate('navigator.onLine') || iceSave.unlocked!==34 || iceSave.stars[33]!==3 ||
        iceSave.crystals!==nectarSave.crystals+10 || iceSave.items.filter(item=>item.includes('แกนน้ำแข็งสองสี')).length!==1){
        throw new Error('เซฟรางวัลหรือการปลดล็อกด่าน 34 ไม่ครบ');
      }
      onboarding.push(await metrics('player-level-34-unlocked',name));
      await click('[data-level="34"]');
      await click('#skip');
      for(const spot of [0,1,2])await click(`[data-spot="${spot}"]`);
      await click('#solve');
      onboarding.push(await metrics('player-level-34-puzzle',name));
      let partsLeft=800;
      for(const [index,part] of [200,30,7].entries()){
        await click(`[data-time-part="${index}"]`);
        partsLeft-=part;
        if(await evaluate("Number(document.querySelector('#timeTotal').textContent)")!==partsLeft)throw new Error('จำนวนชิ้นส่วนวงล้อเวลาระหว่างลบไม่ถูกต้อง');
      }
      await click('#restartTime');
      await waitFor('.reward');
      if(!await evaluate("document.querySelector('.reward').textContent.includes('ทรายเวลาใส')"))throw new Error('ไม่พบรางวัลทรายเวลาใส');
      await click('#next');
      await waitFor('[data-level="35"]:not(:disabled)');
      const fountainSave=await evaluate('JSON.parse(localStorage.getItem(KEY))');
      if(await evaluate('navigator.onLine') || fountainSave.unlocked!==35 || fountainSave.stars[34]!==3 ||
        fountainSave.crystals!==iceSave.crystals+10 || fountainSave.items.filter(item=>item.includes('ทรายเวลาใส')).length!==1){
        throw new Error('เซฟรางวัลหรือการปลดล็อกด่าน 35 ไม่ครบ');
      }
      onboarding.push(await metrics('player-level-35-unlocked',name));
      await click('[data-level="35"]');
      await click('#skip');
      for(const spot of [0,1,2,3])await click(`[data-spot="${spot}"]`);
      await click('#solve');
      onboarding.push(await metrics('player-level-35-puzzle',name));
      for(let firefly=0;firefly<9;firefly++){
        await click(`[data-firefly="${firefly}"]`);
        if(await evaluate("Number(document.querySelector('#fireflyTotal').textContent)")!==(firefly+1)*7)throw new Error('จำนวนแสงหิ่งห้อยไม่ถูกต้อง');
      }
      await click('#freeHeartCrystal');
      await waitFor('.reward');
      if(!await evaluate("document.querySelector('.reward').textContent.includes('ผลึกหัวใจชิ้นที่ 7')"))throw new Error('ไม่พบผลึกหัวใจชิ้นที่ 7');
      await click('#next');
      await waitFor('.story-screen');
      onboarding.push(await metrics('player-world-seven-ending',name));
      await click('#skip');
      await waitFor('[data-level="36"]:not(:disabled)');
      const fireflySave=await evaluate('JSON.parse(localStorage.getItem(KEY))');
      if(await evaluate('navigator.onLine') || fireflySave.unlocked!==36 || fireflySave.stars[35]!==3 ||
        fireflySave.crystals!==fountainSave.crystals+10 || fireflySave.items.filter(item=>item.includes('ผลึกหัวใจชิ้นที่ 7')).length!==1){
        throw new Error('เซฟรางวัลหรือการปลดล็อก World 8 ไม่ครบ');
      }
      onboarding.push(await metrics('player-world-eight-unlocked',name));
      await click('[data-level="36"]');
      await click('#skip');
      for(const spot of [0,1,2,3])await click(`[data-spot="${spot}"]`);
      await click('#solve');
      onboarding.push(await metrics('player-level-36-puzzle',name));
      let fishTotal=398;
      for(const [index,part] of [400,20,7].entries()){
        await click(`[data-fish-school="${index}"]`);
        fishTotal+=part;
        if(await evaluate("Number(document.querySelector('#fishTotal').textContent)")!==fishTotal)throw new Error('จำนวนปลาสะสมไม่ถูกต้อง');
      }
      await click('#crossRippleBridge');
      await waitFor('.reward');
      if(!await evaluate("document.querySelector('.reward').textContent.includes('เกล็ดปลาสองแสง')"))throw new Error('ไม่พบรางวัลเกล็ดปลาสองแสง');
      await click('#next');
      await waitFor('[data-level="37"]:not(:disabled)');
      const fishSave=await evaluate('JSON.parse(localStorage.getItem(KEY))');
      if(await evaluate('navigator.onLine') || fishSave.unlocked!==37 || fishSave.stars[36]!==3 ||
        fishSave.crystals!==fireflySave.crystals+10 || fishSave.items.filter(item=>item.includes('เกล็ดปลาสองแสง')).length!==1){
        throw new Error('เซฟรางวัลหรือการปลดล็อกด่าน 37 ไม่ครบ');
      }
      onboarding.push(await metrics('player-level-37-unlocked',name));
      await click('[data-level="37"]');
      await click('#skip');
      for(const spot of [0,1,2,3])await click(`[data-spot="${spot}"]`);
      await click('#solve');
      onboarding.push(await metrics('player-level-37-puzzle',name));
      let webLength=910;
      for(const [index,part] of [300,80,6].entries()){
        await click(`[data-web-part="${index}"]`);
        webLength-=part;
        if(await evaluate("Number(document.querySelector('#webTotal').textContent)")!==webLength)throw new Error('ความยาวใยระหว่างลบไม่ถูกต้อง');
      }
      await click('#openSpiderCave');
      await waitFor('.reward');
      if(!await evaluate("document.querySelector('.reward').textContent.includes('เส้นไหมจันทร์')"))throw new Error('ไม่พบรางวัลเส้นไหมจันทร์');
      await click('#next');
      await waitFor('[data-level="38"]:not(:disabled)');
      const webSave=await evaluate('JSON.parse(localStorage.getItem(KEY))');
      if(await evaluate('navigator.onLine') || webSave.unlocked!==38 || webSave.stars[37]!==3 ||
        webSave.crystals!==fishSave.crystals+10 || webSave.items.filter(item=>item.includes('เส้นไหมจันทร์')).length!==1){
        throw new Error('เซฟรางวัลหรือการปลดล็อกด่าน 38 ไม่ครบ');
      }
      onboarding.push(await metrics('player-level-38-unlocked',name));
      await click('[data-level="38"]');
      await click('#skip');
      for(const spot of [0,1,2,3])await click(`[data-spot="${spot}"]`);
      await click('#solve');
      onboarding.push(await metrics('player-level-38-puzzle',name));
      for(let tree=0;tree<8;tree++){
        await click(`[data-crystal-tree="${tree}"]`);
        if(await evaluate("Number(document.querySelector('#crystalTotal').textContent)")!==(tree+1)*6)throw new Error('จำนวนผลคริสตัลสะสมไม่ถูกต้อง');
      }
      await click('#openDreamForest');
      await waitFor('.reward');
      if(!await evaluate("document.querySelector('.reward').textContent.includes('ผลคริสตัลรุ่งอรุณ')"))throw new Error('ไม่พบรางวัลผลคริสตัลรุ่งอรุณ');
      await click('#next');
      await waitFor('[data-level="39"]:not(:disabled)');
      const orchardSave=await evaluate('JSON.parse(localStorage.getItem(KEY))');
      if(await evaluate('navigator.onLine') || orchardSave.unlocked!==39 || orchardSave.stars[38]!==3 ||
        orchardSave.crystals!==webSave.crystals+10 || orchardSave.items.filter(item=>item.includes('ผลคริสตัลรุ่งอรุณ')).length!==1){
        throw new Error('เซฟรางวัลหรือการปลดล็อกด่าน 39 ไม่ครบ');
      }
      onboarding.push(await metrics('player-level-39-unlocked',name));
      await click('[data-level="39"]');
      await click('#skip');
      for(const spot of [0,1,2,3])await click(`[data-spot="${spot}"]`);
      await click('#solve');
      onboarding.push(await metrics('player-level-39-puzzle',name));
      let dreams=547;
      for(const [index,part] of [100,90,8].entries()){
        await click(`[data-dream-thread="${index}"]`);
        dreams+=part;
        if(await evaluate("Number(document.querySelector('#dreamTotal').textContent)")!==dreams)throw new Error('จำนวนความฝันสะสมไม่ถูกต้อง');
      }
      await click('#wakeDreamForest');
      await waitFor('.reward');
      if(!await evaluate("document.querySelector('.reward').textContent.includes('ด้ายฝันสองสี')"))throw new Error('ไม่พบรางวัลด้ายฝันสองสี');
      await click('#next');
      await waitFor('[data-level="40"]:not(:disabled)');
      const dreamSave=await evaluate('JSON.parse(localStorage.getItem(KEY))');
      if(await evaluate('navigator.onLine') || dreamSave.unlocked!==40 || dreamSave.stars[39]!==3 ||
        dreamSave.crystals!==orchardSave.crystals+10 || dreamSave.items.filter(item=>item.includes('ด้ายฝันสองสี')).length!==1){
        throw new Error('เซฟรางวัลหรือการปลดล็อกด่าน 40 ไม่ครบ');
      }
      onboarding.push(await metrics('player-level-40-unlocked',name));
      await click('[data-level="40"]');
      await click('#skip');
      for(const spot of [0,1,2,3])await click(`[data-spot="${spot}"]`);
      await click('#solve');
      onboarding.push(await metrics('player-level-40-puzzle',name));
      let echoes=700;
      for(const [index,part] of [200,50,6].entries()){
        await click(`[data-echo-part="${index}"]`);
        echoes-=part;
        if(await evaluate("Number(document.querySelector('#echoTotal').textContent)")!==echoes)throw new Error('จำนวนเสียงสะท้อนระหว่างลบไม่ถูกต้อง');
      }
      await click('#restoreEighthCrystal');
      await waitFor('.reward');
      if(!await evaluate("document.querySelector('.reward').textContent.includes('ผลึกหัวใจชิ้นที่ 8')"))throw new Error('ไม่พบผลึกหัวใจชิ้นที่ 8');
      await click('#next');
      await waitFor('.story-screen');
      onboarding.push(await metrics('player-world-eight-ending',name));
      await click('#skip');
      await waitFor('[data-level="41"]:not(:disabled)');
      const echoSave=await evaluate('JSON.parse(localStorage.getItem(KEY))');
      if(await evaluate('navigator.onLine') || echoSave.unlocked!==41 || echoSave.stars[40]!==3 ||
        echoSave.crystals!==dreamSave.crystals+10 || echoSave.items.filter(item=>item.includes('ผลึกหัวใจชิ้นที่ 8')).length!==1){
        throw new Error('เซฟรางวัลหรือการปลดล็อก World 9 ไม่ครบ');
      }
      onboarding.push(await metrics('player-world-nine-unlocked',name));
      await click('[data-level="41"]');
      await click('#skip');
      for(const spot of [0,1,2,3])await click(`[data-spot="${spot}"]`);
      await click('#solve');
      onboarding.push(await metrics('player-level-41-puzzle',name));
      for(let fish=0;fish<6;fish++){
        await click(`[data-relay-fish="${fish}"]`);
        if(await evaluate("Number(document.querySelector('#relayTotal').textContent)")!==(fish+1)*9)throw new Error('ระยะทางสะสมไม่ถูกต้อง');
      }
      await click('#crossSpeedStream');
      await waitFor('.reward');
      if(!await evaluate("document.querySelector('.reward').textContent.includes('ครีบกระแสน้ำ')"))throw new Error('ไม่พบรางวัลครีบกระแสน้ำ');
      await click('#next');
      await waitFor('[data-level="42"]:not(:disabled)');
      const relaySave=await evaluate('JSON.parse(localStorage.getItem(KEY))');
      if(await evaluate('navigator.onLine') || relaySave.unlocked!==42 || relaySave.stars[41]!==3 ||
        relaySave.crystals!==echoSave.crystals+10 || relaySave.items.filter(item=>item.includes('ครีบกระแสน้ำ')).length!==1){
        throw new Error('เซฟรางวัลหรือการปลดล็อกด่าน 42 ไม่ครบ');
      }
      onboarding.push(await metrics('player-level-42-unlocked',name));
      await click('[data-level="42"]');
      await click('#skip');
      for(const spot of [0,1,2,3])await click(`[data-spot="${spot}"]`);
      await click('#solve');
      onboarding.push(await metrics('player-level-42-puzzle',name));
      let sunlight=168;
      for(const [index,part] of [200,90,5].entries()){
        await click(`[data-sun-part="${index}"]`);
        sunlight+=part;
        if(await evaluate("Number(document.querySelector('#sunTotal').textContent)")!==sunlight)throw new Error('จำนวนผลึกแสงระหว่างบวกไม่ถูกต้อง');
      }
      await click('#openSunDoor');
      await waitFor('.reward');
      if(!await evaluate("document.querySelector('.reward').textContent.includes('ปริซึมสุริยะ')"))throw new Error('ไม่พบรางวัลปริซึมสุริยะ');
      await click('#next');
      await waitFor('[data-level="43"]:not(:disabled)');
      const prismSave=await evaluate('JSON.parse(localStorage.getItem(KEY))');
      if(await evaluate('navigator.onLine') || prismSave.unlocked!==43 || prismSave.stars[42]!==3 ||
        prismSave.crystals!==relaySave.crystals+10 || prismSave.items.filter(item=>item.includes('ปริซึมสุริยะ')).length!==1){
        throw new Error('เซฟรางวัลหรือการปลดล็อกด่าน 43 ไม่ครบ');
      }
      onboarding.push(await metrics('player-level-43-unlocked',name));
      await click('[data-level="43"]');
      await click('#skip');
      for(const spot of [0,1,2,3])await click(`[data-spot="${spot}"]`);
      await click('#solve');
      onboarding.push(await metrics('player-level-43-puzzle',name));
      let tears=830;
      for(const [index,part] of [400,70,5].entries()){
        await click(`[data-tear-part="${index}"]`);
        tears-=part;
        if(await evaluate("Number(document.querySelector('#tearTotal').textContent)")!==tears)throw new Error('จำนวนน้ำตาหินระหว่างลบไม่ถูกต้อง');
      }
      await click('#comfortStoneGuardians');
      await waitFor('.reward');
      if(!await evaluate("document.querySelector('.reward').textContent.includes('น้ำตาหินบริสุทธิ์')"))throw new Error('ไม่พบรางวัลน้ำตาหินบริสุทธิ์');
      await click('#next');
      await waitFor('[data-level="44"]:not(:disabled)');
      const tearSave=await evaluate('JSON.parse(localStorage.getItem(KEY))');
      if(await evaluate('navigator.onLine') || tearSave.unlocked!==44 || tearSave.stars[43]!==3 ||
        tearSave.crystals!==prismSave.crystals+10 || tearSave.items.filter(item=>item.includes('น้ำตาหินบริสุทธิ์')).length!==1){
        throw new Error('เซฟรางวัลหรือการปลดล็อกด่าน 44 ไม่ครบ');
      }
      onboarding.push(await metrics('player-level-44-unlocked',name));
      await click('[data-level="44"]');
      await click('#skip');
      for(const spot of [0,1,2,3])await click(`[data-spot="${spot}"]`);
      await click('#solve');
      onboarding.push(await metrics('player-level-44-puzzle',name));
      for(let star=0;star<7;star++){
        await click(`[data-star="${star}"]`);
        if(await evaluate("Number(document.querySelector('#starTotal').textContent)")!==(star+1)*5)throw new Error('จำนวนแฉกดาวสะสมไม่ถูกต้อง');
      }
      await click('#crossStarLake');
      await waitFor('.reward');
      if(!await evaluate("document.querySelector('.reward').textContent.includes('เข็มทิศดาวเจ็ดดวง')"))throw new Error('ไม่พบรางวัลเข็มทิศดาวเจ็ดดวง');
      await click('#next');
      await waitFor('[data-level="45"]:not(:disabled)');
      const starSave=await evaluate('JSON.parse(localStorage.getItem(KEY))');
      if(await evaluate('navigator.onLine') || starSave.unlocked!==45 || starSave.stars[44]!==3 ||
        starSave.crystals!==tearSave.crystals+10 || starSave.items.filter(item=>item.includes('เข็มทิศดาวเจ็ดดวง')).length!==1){
        throw new Error('เซฟรางวัลหรือการปลดล็อกด่าน 45 ไม่ครบ');
      }
      onboarding.push(await metrics('player-level-45-unlocked',name));
      await click('[data-level="45"]');
      await click('#skip');
      for(const spot of [0,1,2,3])await click(`[data-spot="${spot}"]`);
      await click('#solve');
      onboarding.push(await metrics('player-level-45-puzzle',name));
      let blooms=654;
      for(const [index,part] of [100,70,8].entries()){
        await click(`[data-beauty-part="${index}"]`);
        blooms+=part;
        if(await evaluate("Number(document.querySelector('#beautyTotal').textContent)")!==blooms)throw new Error('จำนวนดอกไม้สะสมไม่ถูกต้อง');
      }
      await click('#restoreNinthCrystal');
      await waitFor('.reward');
      if(!await evaluate("document.querySelector('.reward').textContent.includes('ผลึกหัวใจชิ้นที่ 9')"))throw new Error('ไม่พบผลึกหัวใจชิ้นที่ 9');
      await click('#next');
      await waitFor('.story-screen');
      onboarding.push(await metrics('player-world-nine-ending',name));
      await click('#skip');
      await waitFor('[data-level="46"]:not(:disabled)');
      const bloomSave=await evaluate('JSON.parse(localStorage.getItem(KEY))');
      if(await evaluate('navigator.onLine') || bloomSave.unlocked!==46 || bloomSave.stars[45]!==3 ||
        bloomSave.crystals!==starSave.crystals+10 || bloomSave.items.filter(item=>item.includes('ผลึกหัวใจชิ้นที่ 9')).length!==1){
        throw new Error('เซฟรางวัลหรือการปลดล็อก World 10 ไม่ครบ');
      }
      onboarding.push(await metrics('player-world-ten-unlocked',name));
      await click('[data-level="46"]');
      await click('#skip');
      for(const spot of [0,1,2,3])await click(`[data-spot="${spot}"]`);
      await click('#solve');
      onboarding.push(await metrics('player-level-46-puzzle',name));
      let routes=700;
      for(const [index,part] of [200,80,9].entries()){
        await click(`[data-maze-part="${index}"]`);
        routes-=part;
        if(await evaluate("Number(document.querySelector('#mazeTotal').textContent)")!==routes)throw new Error('จำนวนเส้นทางระหว่างลบไม่ถูกต้อง');
      }
      await click('#exitTruthMaze');
      await waitFor('.reward');
      if(!await evaluate("document.querySelector('.reward').textContent.includes('ด้ายเขาวงกตจริง')"))throw new Error('ไม่พบรางวัลด้ายเขาวงกตจริง');
      await click('#next');
      await waitFor('[data-level="47"]:not(:disabled)');
      const mazeSave=await evaluate('JSON.parse(localStorage.getItem(KEY))');
      if(await evaluate('navigator.onLine') || mazeSave.unlocked!==47 || mazeSave.stars[46]!==3 ||
        mazeSave.crystals!==bloomSave.crystals+10 || mazeSave.items.filter(item=>item.includes('ด้ายเขาวงกตจริง')).length!==1){
        throw new Error('เซฟรางวัลหรือการปลดล็อกด่าน 47 ไม่ครบ');
      }
      onboarding.push(await metrics('player-level-47-unlocked',name));
      await click('[data-level="47"]');
      await click('#skip');
      for(const spot of [0,1,2,3])await click(`[data-spot="${spot}"]`);
      await click('#solve');
      onboarding.push(await metrics('player-level-47-puzzle',name));
      for(let dragonfly=0;dragonfly<9;dragonfly++){
        await click(`[data-dragonfly="${dragonfly}"]`);
        if(await evaluate("Number(document.querySelector('#wingTotal').textContent)")!==(dragonfly+1)*4)throw new Error('จำนวนคู่ปีกสะสมไม่ถูกต้อง');
      }
      await click('#openDungeonGate');
      await waitFor('.reward');
      if(!await evaluate("document.querySelector('.reward').textContent.includes('ปีกกระซิบเก้าคู่')"))throw new Error('ไม่พบรางวัลปีกกระซิบเก้าคู่');
      await click('#next');
      await waitFor('[data-level="48"]:not(:disabled)');
      const dragonflySave=await evaluate('JSON.parse(localStorage.getItem(KEY))');
      if(await evaluate('navigator.onLine') || dragonflySave.unlocked!==48 || dragonflySave.stars[47]!==3 ||
        dragonflySave.crystals!==mazeSave.crystals+10 || dragonflySave.items.filter(item=>item.includes('ปีกกระซิบเก้าคู่')).length!==1){
        throw new Error('เซฟรางวัลหรือการปลดล็อกด่าน 48 ไม่ครบ');
      }
      onboarding.push(await metrics('player-level-48-unlocked',name));
      await click('[data-level="48"]');
      await click('#skip');
      for(const spot of [0,1,2,3])await click(`[data-spot="${spot}"]`);
      await click('#solve');
      onboarding.push(await metrics('player-level-48-puzzle',name));
      let allies=378;
      for(const [index,part] of [100,50,5].entries()){
        await click(`[data-ally-part="${index}"]`);
        allies+=part;
        if(await evaluate("Number(document.querySelector('#alliesTotal').textContent)")!==allies)throw new Error('จำนวนผู้ช่วยสะสมไม่ถูกต้อง');
      }
      await click('#openMusicForest');
      await waitFor('.reward');
      if(!await evaluate("document.querySelector('.reward').textContent.includes('กุญแจมิตรภาพใต้ดิน')"))throw new Error('ไม่พบรางวัลกุญแจมิตรภาพใต้ดิน');
      await click('#next');
      await waitFor('[data-level="49"]:not(:disabled)');
      const alliesSave=await evaluate('JSON.parse(localStorage.getItem(KEY))');
      if(await evaluate('navigator.onLine') || alliesSave.unlocked!==49 || alliesSave.stars[48]!==3 ||
        alliesSave.crystals!==dragonflySave.crystals+10 || alliesSave.items.filter(item=>item.includes('กุญแจมิตรภาพใต้ดิน')).length!==1){
        throw new Error('เซฟรางวัลหรือการปลดล็อกด่าน 49 ไม่ครบ');
      }
      onboarding.push(await metrics('player-level-49-unlocked',name));
      await click('[data-level="49"]');
      await click('#skip');
      for(const spot of [0,1,2,3])await click(`[data-spot="${spot}"]`);
      await click('#solve');
      onboarding.push(await metrics('player-level-49-puzzle',name));
      let notesLeft=920;
      for(const [index,part] of [400,70,3].entries()){
        await click(`[data-note-part="${index}"]`);
        notesLeft-=part;
        if(await evaluate("Number(document.querySelector('#notesTotal').textContent)")!==notesLeft)throw new Error('จำนวนโน้ตระหว่างลบไม่ถูกต้อง');
      }
      await click('#openMirrorLake');
      await waitFor('.reward');
      if(!await evaluate("document.querySelector('.reward').textContent.includes('ทำนองแห่งความสุข')"))throw new Error('ไม่พบรางวัลทำนองแห่งความสุข');
      await click('#next');
      await waitFor('[data-level="50"]:not(:disabled)');
      const notesSave=await evaluate('JSON.parse(localStorage.getItem(KEY))');
      if(await evaluate('navigator.onLine') || notesSave.unlocked!==50 || notesSave.stars[49]!==3 ||
        notesSave.crystals!==alliesSave.crystals+10 || notesSave.items.filter(item=>item.endsWith('ทำนองแห่งความสุข')).length!==1){
        throw new Error('เซฟรางวัลหรือการปลดล็อกด่าน 50 ไม่ครบ');
      }
      onboarding.push(await metrics('player-level-50-unlocked',name));
      await click('[data-level="50"]');
      await click('#skip');
      for(const spot of [0,1,2,3])await click(`[data-spot="${spot}"]`);
      await click('#solve');
      onboarding.push(await metrics('player-level-50-puzzle',name));
      for(let mirror=0;mirror<6;mirror++){
        await click(`[data-heart-mirror="${mirror}"]`);
        if(await evaluate("Number(document.querySelector('#heartlightTotal').textContent)")!==(mirror+1)*8)throw new Error('พลังแสงกระจกสะสมไม่ถูกต้อง');
      }
      await click('#restoreForestHeart');
      await waitFor('.reward');
      if(!await evaluate("document.querySelector('.reward').textContent.includes('ผลึกหัวใจชิ้นที่ 10')"))throw new Error('ไม่พบผลึกหัวใจชิ้นที่ 10');
      await click('#next');
      await waitFor('.story-screen');
      onboarding.push(await metrics('player-world-ten-ending',name));
      await click('#skip');
      await waitFor('[data-level="51"]:not(:disabled)');
      const mirrorSave=await evaluate('JSON.parse(localStorage.getItem(KEY))');
      if(await evaluate('navigator.onLine') || mirrorSave.unlocked!==51 || mirrorSave.stars[50]!==3 ||
        mirrorSave.crystals!==notesSave.crystals+10 || mirrorSave.items.filter(item=>item.endsWith('ผลึกหัวใจชิ้นที่ 10')).length!==1){
        throw new Error('เซฟรางวัลหรือการปลดล็อก World 11 ไม่ครบ');
      }
      onboarding.push(await metrics('player-world-eleven-unlocked',name));
      await click('[data-level="51"]');
      await click('#skip');
      for(const spot of [0,1,2,3])await click(`[data-spot="${spot}"]`);
      await click('#solve');
      onboarding.push(await metrics('player-level-51-puzzle',name));
      let clouds=286;
      for(const [index,part] of [300,50,7].entries()){
        await click(`[data-cloud-part="${index}"]`);
        clouds+=part;
        if(await evaluate("Number(document.querySelector('#cloudTotal').textContent)")!==clouds)throw new Error('จำนวนเมฆสะสมไม่ถูกต้อง');
      }
      await click('#crossCloudBridge');
      await waitFor('.reward');
      if(!await evaluate("document.querySelector('.reward').textContent.includes('เข็มกลัดเมฆสองสี')"))throw new Error('ไม่พบรางวัลเข็มกลัดเมฆสองสี');
      await click('#next');
      await waitFor('[data-level="52"]:not(:disabled)');
      const cloudSave=await evaluate('JSON.parse(localStorage.getItem(KEY))');
      if(await evaluate('navigator.onLine') || cloudSave.unlocked!==52 || cloudSave.stars[51]!==3 ||
        cloudSave.crystals!==mirrorSave.crystals+10 || cloudSave.items.filter(item=>item.endsWith('เข็มกลัดเมฆสองสี')).length!==1){
        throw new Error('เซฟรางวัลหรือการปลดล็อกด่าน 52 ไม่ครบ');
      }
      onboarding.push(await metrics('player-level-52-unlocked',name));
      await click('[data-level="52"]');
      await click('#skip');
      for(const spot of [0,1,2,3])await click(`[data-spot="${spot}"]`);
      await click('#solve');
      onboarding.push(await metrics('player-level-52-puzzle',name));
      let wind=700;
      for(const [index,part] of [200,80,4].entries()){
        await click(`[data-cyclone-part="${index}"]`);
        wind-=part;
        if(await evaluate("Number(document.querySelector('#cycloneTotal').textContent)")!==wind)throw new Error('พลังลมระหว่างลบไม่ถูกต้อง');
      }
      await click('#crossCyclone');
      await waitFor('.reward');
      if(!await evaluate("document.querySelector('.reward').textContent.includes('ขนนกลมสงบ')"))throw new Error('ไม่พบรางวัลขนนกลมสงบ');
      await click('#next');
      await waitFor('[data-level="53"]:not(:disabled)');
      const cycloneSave=await evaluate('JSON.parse(localStorage.getItem(KEY))');
      if(await evaluate('navigator.onLine') || cycloneSave.unlocked!==53 || cycloneSave.stars[52]!==3 ||
        cycloneSave.crystals!==cloudSave.crystals+10 || cycloneSave.items.filter(item=>item.endsWith('ขนนกลมสงบ')).length!==1){
        throw new Error('เซฟรางวัลหรือการปลดล็อกด่าน 53 ไม่ครบ');
      }
      onboarding.push(await metrics('player-level-53-unlocked',name));
      await click('[data-level="53"]');
      await click('#skip');
      for(const spot of [0,1,2,3])await click(`[data-spot="${spot}"]`);
      await click('#solve');
      onboarding.push(await metrics('player-level-53-puzzle',name));
      for(let flower=0;flower<7;flower++){
        await click(`[data-firework-flower="${flower}"]`);
        if(await evaluate("Number(document.querySelector('#sparkTotal').textContent)")!==(flower+1)*9)throw new Error('จำนวนประกายสะสมไม่ถูกต้อง');
      }
      await click('#openSecretForest');
      await waitFor('.reward');
      if(!await evaluate("document.querySelector('.reward').textContent.includes('เมล็ดดอกไม้ไฟเจ็ดดอก')"))throw new Error('ไม่พบรางวัลเมล็ดดอกไม้ไฟเจ็ดดอก');
      await click('#next');
      await waitFor('[data-level="54"]:not(:disabled)');
      const fireworksSave=await evaluate('JSON.parse(localStorage.getItem(KEY))');
      if(await evaluate('navigator.onLine') || fireworksSave.unlocked!==54 || fireworksSave.stars[53]!==3 ||
        fireworksSave.crystals!==cycloneSave.crystals+10 || fireworksSave.items.filter(item=>item.endsWith('เมล็ดดอกไม้ไฟเจ็ดดอก')).length!==1){
        throw new Error('เซฟรางวัลหรือการปลดล็อกด่าน 54 ไม่ครบ');
      }
      onboarding.push(await metrics('player-level-54-unlocked',name));
      const bridgeLevels=[
        [54,197,[300,50,8],'secret-part','secretTotal','openWhisperCave','กล่องความลับที่เปิดใจ'],
        [55,840,[-300,-90,-6],'whisper-part','whisperTotal','liftCaveStone','หินสะท้อนกระซิบ'],
        [56,0,Array(7).fill(2),'moon-moth','antennaTotal','crossMoonBridge','เข็มกลัดผีเสื้อจันทรา'],
        [57,468,[200,70,5],'peace-part','peaceTotal','openPeaceForest','ใบไม้แห่งใจสงบ'],
        [58,900,[-300,-80,-7],'courage-part','courageTotal','liftValleyStone','เหรียญกล้าหาญ'],
        [59,0,Array(9).fill(3),'healing-drop','healingTotal','crossPurityStream','ขวดหยดน้ำบริสุทธิ์'],
        [60,149,[200,80,5],'gem-part','gemTotal','openGemDoor','โคมอัญมณีสองสี']
      ];
      for(const [id,initial,parts,control,counter,submit,reward] of bridgeLevels){
        await click(`[data-level="${id}"]:not(:disabled)`);
        await click('#skip');
        for(let spot=0;spot<4;spot++)await click(`[data-spot="${spot}"]`);
        await click('#solve');
        onboarding.push(await metrics(`player-level-${id}-puzzle`,name));
        let total=initial;
        for(const [index,part] of parts.entries()){
          await click(`[data-${control}="${index}"]`);
          total+=part;
          if(await evaluate(`Number(document.getElementById(${JSON.stringify(counter)}).textContent)`)!==total)throw new Error(`ด่าน ${id} คำนวณไม่ถูกต้อง`);
        }
        await click(`#${submit}`);
        await waitFor('.reward');
        if(!await evaluate(`document.querySelector('.reward').textContent.includes(${JSON.stringify(reward)})`))throw new Error(`ด่าน ${id} ไม่พบรางวัล`);
        await click('#next');
        if(id===55)await click('#skip');
        await waitFor(`[data-level="${id+1}"]:not(:disabled)`);
        const saved=await evaluate('JSON.parse(localStorage.getItem(KEY))');
        if(saved.unlocked!==id+1 || saved.stars[id]!==3 || saved.crystals!==fireworksSave.crystals+10*(id-53) ||
          saved.items.filter(item=>item.endsWith(reward)).length!==1)throw new Error(`เซฟด่าน ${id} ไม่ครบ`);
      }
      onboarding.push(await metrics('player-level-61-unlocked',name));
    }finally{
      await setOffline(false);
    }
    const run={viewport:`${name} ${width}x${height}`,stages:onboarding,levels:[]};
    await waitFor('.world-map-13');
    run.stages.push(await metrics('map',name));
    for(const id of [61,62,63,64,65]){
      const config=configs[id];
      await click(`.world-map-13 [data-level="${id}"]`);
      await click('#skip');await waitFor('[data-spot="0"]');
      for(let spot=0;spot<4;spot++)await click(`[data-spot="${spot}"]`);
      const clueCount=await evaluate(`document.querySelector('#clueCount').textContent`);
      if(clueCount!=='4')throw new Error(`ตอน ${id} สำรวจได้ ${clueCount}/4`);
      run.stages.push(await metrics(`level-${id}-explore`,name));
      await click('#solve');await waitFor(config.reset);
      run.stages.push(await metrics(`level-${id}-puzzle`,name));
      await click(config.reset);
      for(const selector of config.steps)await click(selector);
      const answer=await evaluate(`document.querySelector(${JSON.stringify(config.total)}).textContent`);
      if(answer!==config.answer)throw new Error(`ตอน ${id} ได้ ${answer} แทน ${config.answer}`);
      await click(config.finish);await waitFor('.reward');
      const reward=await evaluate(`(()=>({title:document.querySelector('.reward h2')?.textContent,note:document.querySelector('.loot small')?.textContent,stars:document.querySelectorAll('.reward .rating-stars .earned').length}))()`);
      if(!reward.note||reward.note==='ของวิเศษจากการผจญภัย'||reward.stars!==3)throw new Error(`รางวัลตอน ${id} ไม่สมบูรณ์`);
      run.stages.push(await metrics(`level-${id}-reward`,name));
      run.levels.push({id,answer,reward});
      if(id===65){
        const shot=await cdp('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
        writeFileSync(join(screenshotDir,`world13-full-${name}-${width}x${height}.png`),Buffer.from(shot.data,'base64'));
        await click('#next');await click('#skip');await waitFor('.world-map-13');
      }else{await click('#next');await waitFor('.world-map-13')}
    }
    await waitFor('.world-map-14 [data-level="66"]:not(:disabled)').catch(async error => {
      throw new Error(error.message + JSON.stringify({browserErrors, state:await evaluate('({levels:LEVELS.length,unlocked:save.unlocked,cards:document.querySelectorAll(".world-map-14").length})')}));
    });
    const ending=await evaluate(`(()=>({completed:document.querySelector('.world-map-13 .world-progress strong')?.textContent,next:document.querySelector('.world-map-14 [data-level="66"]:not(:disabled)')?.textContent}))()`);
    if(ending.completed!=='5/5'||!ending.next?.includes('66'))throw new Error(`${name} ฉากจบ/ตอนถัดไปไม่ครบ: ${JSON.stringify(ending)}`);
    await click('.world-map-14 [data-level="66"]');await click('#skip');
    for(let i=0;i<3;i++)await click('[data-spot="'+i+'"]');
    await click('#solve');
    for(let i=0;i<3;i++)await click('#puzzle .primary');
    await waitFor('.reward');
    if(!await evaluate("document.querySelector('.reward').textContent.includes('จี้แสงทะเลสาบ') && document.documentElement.scrollWidth <= innerWidth"))throw new Error(`${name} ด่าน 66 หรือรางวัลไม่ผ่าน`);
    await click('#next');
    await click('.world-map-14 [data-level="67"]:not(:disabled)');
    await click('#skip');
    for(let i=0;i<3;i++)await click('[data-spot="'+i+'"]');
    await click('#solve');
    run.stages.push(await metrics('level67-cave-puzzle',name));
    await click('#puzzle .primary');
    await click('#puzzle .secondary');
    if(!await evaluate("document.querySelector('#puzzle [role=status]').textContent.includes('800')"))throw new Error(`${name} ด่าน 67 เริ่มใหม่ไม่ผ่าน`);
    for(const expected of [400,350,342]){
      await click('#puzzle .primary');
      if(!await evaluate(`document.querySelector('#puzzle [role=status]').textContent.includes('พลังเหลือ ${expected} หน่วย')`))throw new Error(`${name} ด่าน 67 คำนวณไม่ตรง ${expected}`);
    }
    await click('#puzzle .primary');
    await waitFor('.reward');
    if(!await evaluate("document.querySelector('.reward').textContent.includes('เข็มกลัดผู้สำรวจถ้ำ')"))throw new Error(`${name} ด่าน 67 รางวัลไม่ผ่าน`);
    await click('#next');
    await click('.world-map-14 [data-level="68"]:not(:disabled)');
    await click('#skip');
    for(let i=0;i<3;i++)await click('[data-spot="'+i+'"]');
    await click('#solve');
    run.stages.push(await metrics('level68-hope-flowers',name));
    await click('[data-flower="0"]');
    await click('[data-flower="0"]');
    if(!await evaluate("document.querySelector('#puzzle [role=status]').textContent.includes('= 7 ')"))throw new Error(`${name} ด่าน 68 นับดอกซ้ำ`);
    await click('[data-reset-flowers]');
    if(!await evaluate("document.querySelector('#puzzle [role=status]').textContent.includes('= 0 ') && document.querySelector('[data-finish-flowers]').disabled"))throw new Error(`${name} ด่าน 68 เริ่มใหม่ไม่ผ่าน`);
    for(let i=0;i<9;i++)await click('[data-flower="'+i+'"]');
    if(!await evaluate("document.querySelector('#puzzle [role=status]').textContent.includes('= 63 ')"))throw new Error(`${name} ด่าน 68 นับกลีบไม่ผ่าน`);
    await click('[data-finish-flowers]');
    await waitFor('.reward');
    if(!await evaluate("document.querySelector('.reward').textContent.includes('กลีบแสงแห่งความหวัง')"))throw new Error(`${name} ด่าน 68 รางวัลไม่ผ่าน`);
    await click('#next');
    await click('.world-map-14 [data-level="69"]:not(:disabled)');
    await click('#skip');
    for(let i=0;i<3;i++)await click('[data-spot="'+i+'"]');
    await click('#solve');
    run.stages.push(await metrics('level69-laughing-meadow',name));
    await click('#puzzle .primary');
    await click('#puzzle .secondary');
    for(const total of [512,812,811]){
      if(!await evaluate(`document.querySelector('#puzzle [role=status]').textContent.includes('${total} เสียง')`))throw new Error(`${name} ด่าน 69 ยอดไม่ตรง ${total}`);
      await click('#puzzle .primary');
    }
    await waitFor('.reward');
    if(!await evaluate("document.querySelector('.reward').textContent.includes('กระดิ่งเสียงหัวเราะ')"))throw new Error(`${name} ด่าน 69 รางวัลไม่ผ่าน`);
    await click('#next');
    await click('.world-map-14 [data-level="70"]:not(:disabled)');
    await click('#skip');
    for(let i=0;i<3;i++)await click('[data-spot="'+i+'"]');
    await click('#solve');
    run.stages.push(await metrics('level70-memory-river',name));
    await click('#puzzle .primary');
    await click('#puzzle .secondary');
    for(const total of [900,500,430,424]){
      if(!await evaluate(`document.querySelector('#puzzle [role=status]').textContent.includes('เหลือ ${total} เรื่อง')`))throw new Error(`${name} ด่าน 70 ยอดไม่ตรง ${total}`);
      await click('#puzzle .primary');
    }
    await waitFor('.reward');
    if(!await evaluate("document.querySelector('.reward').textContent.includes('หยดน้ำแห่งความทรงจำ')"))throw new Error(`${name} ด่าน 70 รางวัลไม่ผ่าน`);
    await click('#next');
    await click('.world-map-15 [data-level="71"]:not(:disabled)');
    await click('#skip');
    for(let i=0;i<3;i++)await click('[data-spot="'+i+'"]');
    await click('#solve');
    run.stages.push(await metrics('level71-joy-fruit',name));
    await click('[data-flower="0"]');
    await click('[data-flower="0"]');
    if(!await evaluate("document.querySelector('#puzzle [role=status]').textContent.includes('= 5 เมล็ด')"))throw new Error(`${name} ด่าน 71 นับผลซ้ำ`);
    await click('[data-reset-flowers]');
    if(!await evaluate("document.querySelector('#puzzle [role=status]').textContent.includes('= 0 เมล็ด')"))throw new Error(`${name} ด่าน 71 เริ่มใหม่ไม่ผ่าน`);
    for(let i=0;i<8;i++)await click('[data-flower="'+i+'"]');
    if(!await evaluate("document.querySelector('#puzzle [role=status]').textContent.includes('= 40 เมล็ด')"))throw new Error(`${name} ด่าน 71 ยอดไม่ถูกต้อง`);
    await click('[data-finish-flowers]');
    await waitFor('.reward');
    if(!await evaluate("document.querySelector('.reward').textContent.includes('เมล็ดแห่งความสุข')"))throw new Error(`${name} ด่าน 71 รางวัลไม่ผ่าน`);
    await click('#next');
    await click('.world-map-15 [data-level="72"]:not(:disabled)');
    await click('#skip');
    for(let i=0;i<3;i++)await click('[data-spot="'+i+'"]');
    await click('#solve');
    run.stages.push(await metrics('level72-bell-valley',name));
    await click('#puzzle .primary');
    if(!await evaluate("document.querySelector('#puzzle [role=status]').textContent.includes('333 อัน · กระดิ่งเงิน 300 อัน')"))throw new Error(`${name} ด่าน 72 โอนไม่ผ่าน`);
    await click('#puzzle .secondary');
    if(!await evaluate("document.querySelector('#puzzle [role=status]').textContent.includes('345 อัน · กระดิ่งเงิน 288 อัน')"))throw new Error(`${name} ด่าน 72 เริ่มใหม่ไม่ผ่าน`);
    for(let i=0;i<3;i++)await click('#puzzle .primary');
    await waitFor('.reward');
    if(!await evaluate("document.querySelector('.reward').textContent.includes('ตรากระดิ่งคู่')"))throw new Error(`${name} ด่าน 72 รางวัลไม่ผ่าน`);
    await click('#next');
    await click('.world-map-15 [data-level="73"]:not(:disabled)');
    await click('#skip');
    for(let i=0;i<3;i++)await click('[data-spot="'+i+'"]');
    await click('#solve');
    run.stages.push(await metrics('level73-quiet-stones',name));
    await click('#puzzle .primary');
    await click('#puzzle .secondary');
    for(const count of [600,500,430,425]){
      if(!await evaluate(`document.querySelector('#puzzle [role=status]').textContent.includes('หินเหลือ ${count} ก้อน')`))throw new Error(`${name} ด่าน 73 ยอดไม่ตรง ${count}`);
      await click('#puzzle .primary');
    }
    await waitFor('.reward');
    if(!await evaluate("document.querySelector('.reward').textContent.includes('ศิลาประกายเงียบ')"))throw new Error(`${name} ด่าน 73 รางวัลไม่ผ่าน`);
    await click('#next');
    await click('.world-map-15 [data-level="74"]:not(:disabled)');
    await click('#skip');
    for(let i=0;i<3;i++)await click('[data-spot="'+i+'"]');
    await click('#solve');
    run.stages.push(await metrics('level74-secret-trees',name));
    await click('[data-flower="0"]');
    await click('[data-flower="0"]');
    if(!await evaluate("document.querySelector('#puzzle [role=status]').textContent.includes('= 4 เรื่อง')"))throw new Error(`${name} ด่าน 74 นับต้นซ้ำ`);
    await click('[data-reset-flowers]');
    if(!await evaluate("document.querySelector('#puzzle [role=status]').textContent.includes('= 0 เรื่อง')"))throw new Error(`${name} ด่าน 74 เริ่มใหม่ไม่ผ่าน`);
    for(let i=0;i<8;i++)await click('[data-flower="'+i+'"]');
    if(!await evaluate("document.querySelector('#puzzle [role=status]').textContent.includes('= 32 เรื่อง')"))throw new Error(`${name} ด่าน 74 ยอดไม่ถูกต้อง`);
    await click('[data-finish-flowers]');
    await waitFor('.reward');
    if(!await evaluate("document.querySelector('.reward').textContent.includes('ใบไม้บันทึกความลับ')"))throw new Error(`${name} ด่าน 74 รางวัลไม่ผ่าน`);
    await click('#next');
    await click('.world-map-15 [data-level="75"]:not(:disabled)');
    await click('#skip');
    for(let i=0;i<3;i++)await click('[data-spot="'+i+'"]');
    await click('#solve');
    run.stages.push(await metrics('level75-anger-lake',name));
    await click('#puzzle .primary');
    if(!await evaluate("document.querySelector('#puzzle [role=status]').textContent.includes('550 หน่วย · พลังความเกลียดชัง 375 หน่วย')"))throw new Error(`${name} ด่าน 75 โอนไม่ผ่าน`);
    await click('#puzzle .secondary');
    if(!await evaluate("document.querySelector('#puzzle [role=status]').textContent.includes('549 หน่วย · พลังความเกลียดชัง 376 หน่วย')"))throw new Error(`${name} ด่าน 75 เริ่มใหม่ไม่ผ่าน`);
    await click('#puzzle .primary');
    await click('#puzzle .primary');
    if(!await evaluate("document.querySelector('#puzzle [role=status]').textContent.includes('= 925 หน่วย')"))throw new Error(`${name} ด่าน 75 รวมยอดไม่ผ่าน`);
    await click('#puzzle .primary');
    await waitFor('.reward');
    if(!await evaluate("document.querySelector('.reward').textContent.includes('จี้ผิวน้ำสงบ')"))throw new Error(`${name} ด่าน 75 รางวัลไม่ผ่าน`);
    await click('#next');
    await click('.world-map-16 [data-level="76"]:not(:disabled)');
    await click('#skip');
    for(let i=0;i<3;i++)await click('[data-spot="'+i+'"]');
    await click('#solve');
    run.stages.push(await metrics('level76-valley-tears',name));
    await click('#puzzle .primary');
    await click('#puzzle .secondary');
    for(const total of [700,500,450,441]){
      if(!await evaluate(`document.querySelector('#puzzle [role=status]').textContent.includes('น้ำตาเหลือ ${total} หยด')`))throw new Error(`${name} ด่าน 76 ยอดไม่ตรง ${total}`);
      await click('#puzzle .primary');
    }
    await waitFor('.reward');
    if(!await evaluate("document.querySelector('.reward').textContent.includes('จี้หยดน้ำใจ')"))throw new Error(`${name} ด่าน 76 รางวัลไม่ผ่าน`);
    await click('#next');
    await click('.world-map-16 [data-level="77"]:not(:disabled)');
    await click('#skip');
    for(let i=0;i<3;i++)await click('[data-spot="'+i+'"]');
    await click('#solve');
    run.stages.push(await metrics('level77-love-hearts',name));
    await click('[data-flower="0"]');
    await click('[data-flower="0"]');
    if(!await evaluate("document.querySelector('#puzzle [role=status]').textContent.includes('= 6 หน่วย')"))throw new Error(`${name} ด่าน 77 นับซ้ำ`);
    await click('[data-reset-flowers]');
    if(!await evaluate("document.querySelector('#puzzle [role=status]').textContent.includes('= 0 หน่วย')"))throw new Error(`${name} ด่าน 77 เริ่มใหม่ไม่ผ่าน`);
    for(let i=0;i<7;i++)await click('[data-flower="'+i+'"]');
    if(!await evaluate("document.querySelector('#puzzle [role=status]').textContent.includes('= 42 หน่วย')"))throw new Error(`${name} ด่าน 77 ยอดผิด`);
    await click('[data-finish-flowers]');
    await waitFor('.reward');
    if(!await evaluate("document.querySelector('.reward').textContent.includes('จี้หัวใจเรืองแสง')"))throw new Error(`${name} ด่าน 77 รางวัลไม่ผ่าน`);
    await click('#next');
    await click('.world-map-16 [data-level="78"]:not(:disabled)');
    await click('#skip');
    for(let i=0;i<3;i++)await click('[data-spot="'+i+'"]');
    await click('#solve');
    run.stages.push(await metrics('level78-fear-lake',name));
    await click('#puzzle .primary');
    if(!await evaluate("document.querySelector('#puzzle [role=status]').textContent.includes('200 หน่วย · กลุ่มที่สอง 265 หน่วย')"))throw new Error(`${name} ด่าน 78 โอนไม่ผ่าน`);
    await click('#puzzle .secondary');
    if(!await evaluate("document.querySelector('#puzzle [role=status]').textContent.includes('189 หน่วย · กลุ่มที่สอง 276 หน่วย')"))throw new Error(`${name} ด่าน 78 เริ่มใหม่ไม่ผ่าน`);
    await click('#puzzle .primary');
    await click('#puzzle .primary');
    if(!await evaluate("document.querySelector('#puzzle [role=status]').textContent.includes('= 465 หน่วย')"))throw new Error(`${name} ด่าน 78 ยอดผิด`);
    await click('#puzzle .primary');
    await waitFor('.reward');
    if(!await evaluate("document.querySelector('.reward').textContent.includes('จี้แสงฝ่าหมอก')"))throw new Error(`${name} ด่าน 78 รางวัลไม่ผ่าน`);
    await click('#next');
    await click('.world-map-16 [data-level="79"]:not(:disabled)');
    await click('#skip');
    for(let i=0;i<3;i++)await click('[data-spot="'+i+'"]');
    await click('#solve');
    run.stages.push(await metrics('level79-understanding-cave',name));
    await click('#puzzle .primary');
    await click('#puzzle .secondary');
    for(const total of [850,450,452]){
      if(!await evaluate(`document.querySelector('#puzzle [role=status]').textContent.includes('ความรู้เหลือ ${total} หน่วย')`))throw new Error(`${name} ด่าน 79 ยอดผิด ${total}`);
      await click('#puzzle .primary');
    }
    await waitFor('.reward');
    if(!await evaluate("document.querySelector('.reward').textContent.includes('ผลึกแห่งความเข้าใจ')"))throw new Error(`${name} ด่าน 79 รางวัลไม่ผ่าน`);
    await click('#next');
    await click('.world-map-16 [data-level="80"]:not(:disabled)');
    await click('#skip');
    for(let i=0;i<3;i++)await click('[data-spot="'+i+'"]');
    await click('#solve');
    run.stages.push(await metrics('level80-peace-birds',name));
    await click('[data-flower="0"]');
    await click('[data-flower="0"]');
    if(!await evaluate("document.querySelector('#puzzle [role=status]').textContent.includes('= 8 เพลง')"))throw new Error(`${name} ด่าน 80 นับซ้ำ`);
    await click('[data-reset-flowers]');
    if(!await evaluate("document.querySelector('#puzzle [role=status]').textContent.includes('= 0 เพลง')"))throw new Error(`${name} ด่าน 80 เริ่มใหม่ไม่ผ่าน`);
    for(let i=0;i<6;i++)await click('[data-flower="'+i+'"]');
    if(!await evaluate("document.querySelector('#puzzle [role=status]').textContent.includes('= 48 เพลง')"))throw new Error(`${name} ด่าน 80 ยอดผิด`);
    await click('[data-finish-flowers]');
    await waitFor('.reward');
    if(!await evaluate("document.querySelector('.reward').textContent.includes('ขนนกแห่งความสงบ')"))throw new Error(`${name} ด่าน 80 รางวัลไม่ผ่าน`);
    await click('#next');
    await click('.world-map-17 [data-level="81"]:not(:disabled)');
    await click('#skip');
    for(let i=0;i<3;i++)await click('[data-spot="'+i+'"]');
    await click('#solve');
    run.stages.push(await metrics('level81-sun-meadow',name));
    await click('#puzzle .primary');
    if(!await evaluate("document.querySelector('#puzzle [role=status]').textContent.includes('465 หน่วย · ความร้อน 300 หน่วย')"))throw new Error(`${name} ด่าน 81 โอนไม่ผ่าน`);
    await click('#puzzle .secondary');
    if(!await evaluate("document.querySelector('#puzzle [role=status]').textContent.includes('476 หน่วย · ความร้อน 289 หน่วย')"))throw new Error(`${name} ด่าน 81 เริ่มใหม่ไม่ผ่าน`);
    await click('#puzzle .primary');
    await click('#puzzle .primary');
    if(!await evaluate("document.querySelector('#puzzle [role=status]').textContent.includes('= 765 หน่วย')"))throw new Error(`${name} ด่าน 81 รวมยอดไม่ผ่าน`);
    await click('#puzzle .primary');
    await waitFor('.reward');
    if(!await evaluate("document.querySelector('.reward').textContent.includes('ตราแสงอาทิตย์')"))throw new Error(`${name} ด่าน 81 รางวัลไม่ผ่าน`);
    await click('#next');
    await click('.world-map-17 [data-level="82"]:not(:disabled)');
    await click('#skip');
    for(let i=0;i<3;i++)await click('[data-spot="'+i+'"]');
    await click('#solve');
    run.stages.push(await metrics('level82-cold-stream',name));
    await click('#puzzle .primary');
    await click('#puzzle .secondary');
    for(const total of [900,600,530,523]){
      if(!await evaluate(`document.querySelector('#puzzle [role=status]').textContent.includes('พลังความเย็นเหลือ ${total} หน่วย')`))throw new Error(`${name} ด่าน 82 ยอดผิด ${total}`);
      await click('#puzzle .primary');
    }
    await waitFor('.reward');
    if(!await evaluate("document.querySelector('.reward').textContent.includes('ผลึกธารเย็น')"))throw new Error(`${name} ด่าน 82 รางวัลไม่ผ่าน`);
    await click('#next');
    await click('.world-map-17 [data-level="83"]:not(:disabled)');
    await click('#skip');
    for(let i=0;i<3;i++)await click('[data-spot="'+i+'"]');
    await click('#solve');
    run.stages.push(await metrics('level83-echo-points',name));
    await click('[data-flower="0"]');
    await click('[data-flower="0"]');
    if(!await evaluate("document.querySelector('#puzzle [role=status]').textContent.includes('= 7 หน่วย')"))throw new Error('ด่าน 83 นับซ้ำ');
    await click('[data-reset-flowers]');
    if(!await evaluate("document.querySelector('#puzzle [role=status]').textContent.includes('= 0 หน่วย')"))throw new Error('ด่าน 83 เริ่มใหม่ไม่ผ่าน');
    for(let i=0;i<8;i++)await click('[data-flower="'+i+'"]');
    if(!await evaluate("document.querySelector('#puzzle [role=status]').textContent.includes('= 56 หน่วย')"))throw new Error('ด่าน 83 ยอดผิด');
    await click('[data-finish-flowers]');
    await waitFor('.reward');
    if(!await evaluate("document.querySelector('.reward').textContent.includes('ผลึกเสียงสะท้อนถ้ำ')"))throw new Error('ด่าน 83 รางวัลไม่ผ่าน');
    await click('#next');
    await click('.world-map-17 [data-level="84"]:not(:disabled)');
    await click('#skip');
    for(let i=0;i<3;i++)await click('[data-spot="'+i+'"]');
    await click('#solve');
    run.stages.push(await metrics('level84-hidden-life',name));
    await click('#puzzle .primary');
    if(!await evaluate("document.querySelector('#puzzle [role=status]').textContent.includes('200 ใบ · กองที่สอง 345 ใบ')"))throw new Error('ด่าน 84 ย้ายบัตรไม่ผ่าน');
    await click('#puzzle .secondary');
    if(!await evaluate("document.querySelector('#puzzle [role=status]').textContent.includes('188 ใบ · กองที่สอง 357 ใบ')"))throw new Error('ด่าน 84 เริ่มใหม่ไม่ผ่าน');
    await click('#puzzle .primary');
    await click('#puzzle .primary');
    if(!await evaluate("document.querySelector('#puzzle [role=status]').textContent.includes('= 545 ใบ')"))throw new Error('ด่าน 84 ยอดผิด');
    await click('#puzzle .primary');
    await waitFor('.reward');
    if(!await evaluate("document.querySelector('.reward').textContent.includes('ตรานักสำรวจป่าเร้นลับ')"))throw new Error('ด่าน 84 รางวัลไม่ผ่าน');
    await click('#next');
    await click('.world-map-17 [data-level="85"]:not(:disabled)');
    await click('#skip');
    for(let i=0;i<3;i++)await click('[data-spot="'+i+'"]');
    await click('#solve');
    run.stages.push(await metrics('level85-regret-valley',name));
    await click('#puzzle .primary');
    await click('#puzzle .secondary');
    for(const total of [750,450,454]){
      if(!await evaluate(`document.querySelector('#puzzle [role=status]').textContent.includes('น้ำตาเหลือ ${total} หยด')`))throw new Error(`${name} ด่าน 85 ยอดผิด ${total}`);
      await click('#puzzle .primary');
    }
    await waitFor('.reward');
    if(!await evaluate("document.querySelector('.reward').textContent.includes('จี้หยดน้ำปลอบใจ')"))throw new Error('ด่าน 85 รางวัลไม่ผ่าน');
    await click('#next');
    await click('.world-map-18 [data-level="86"]:not(:disabled)');
    await click('#skip');
    for(let i=0;i<3;i++)await click('[data-spot="'+i+'"]');
    await click('#solve');
    run.stages.push(await metrics('level86-question-cards',name));
    await click('[data-flower="0"]');
    await click('[data-flower="0"]');
    if(!await evaluate("document.querySelector('#puzzle [role=status]').textContent.includes('= 4 ส่วน')"))throw new Error('ด่าน 86 นับซ้ำ');
    await click('[data-reset-flowers]');
    if(!await evaluate("document.querySelector('#puzzle [role=status]').textContent.includes('= 0 ส่วน')"))throw new Error('ด่าน 86 เริ่มใหม่ไม่ผ่าน');
    for(let i=0;i<9;i++)await click('[data-flower="'+i+'"]');
    if(!await evaluate("document.querySelector('#puzzle [role=status]').textContent.includes('= 36 ส่วน')"))throw new Error('ด่าน 86 ยอดผิด');
    await click('[data-finish-flowers]');
    await waitFor('.reward');
    if(!await evaluate("document.querySelector('.reward').textContent.includes('ตรานักตั้งคำถาม')"))throw new Error('ด่าน 86 รางวัลไม่ผ่าน');
    await click('#next');
    await click('.world-map-18 [data-level="87"]:not(:disabled)');
    await click('#skip');
    for(let i=0;i<3;i++)await click('[data-spot="'+i+'"]');
    await click('#solve');
    run.stages.push(await metrics('level87-wisdom-books',name));
    await click('#puzzle .primary');
    if(!await evaluate("document.querySelector('#puzzle [role=status]').textContent.includes('243 เล่ม · กองที่สอง 400 เล่ม')"))throw new Error('ด่าน 87 ย้ายตำราไม่ผ่าน');
    await click('#puzzle .secondary');
    if(!await evaluate("document.querySelector('#puzzle [role=status]').textContent.includes('256 เล่ม · กองที่สอง 387 เล่ม')"))throw new Error('ด่าน 87 เริ่มใหม่ไม่ผ่าน');
    await click('#puzzle .primary');
    await click('#puzzle .primary');
    if(!await evaluate("document.querySelector('#puzzle [role=status]').textContent.includes('= 643 เล่ม')"))throw new Error('ด่าน 87 ยอดผิด');
    await click('#puzzle .primary');
    await waitFor('.reward');
    if(!await evaluate("document.querySelector('.reward').textContent.includes('ตราผู้ดูแลตำรา')"))throw new Error('ด่าน 87 รางวัลไม่ผ่าน');
    await click('#next');
    await click('.world-map-18 [data-level="88"]:not(:disabled)');
    await click('#skip');
    for(let i=0;i<3;i++)await click('[data-spot="'+i+'"]');
    await click('#solve');
    run.stages.push(await metrics('level88-forest-energy',name));
    await click('#puzzle .primary');
    await click('#puzzle .secondary');
    for(const total of [910,510,460,452]){
      if(!await evaluate(`document.querySelector('#puzzle [role=status]').textContent.includes('พลังเหลือ ${total} หน่วย')`))throw new Error(`${name} ด่าน 88 ยอดผิด ${total}`);
      await click('#puzzle .primary');
    }
    await waitFor('.reward');
    if(!await evaluate("document.querySelector('.reward').textContent.includes('ผลึกพลังป่า')"))throw new Error('ด่าน 88 รางวัลไม่ผ่าน');
    await click('#next');
    await click('.world-map-18 [data-level="89"]:not(:disabled)');
    await click('#skip');
    for(let i=0;i<3;i++)await click('[data-spot="'+i+'"]');
    await click('#solve');
    run.stages.push(await metrics('level89-spirit-lanterns',name));
    await click('[data-flower="0"]');
    await click('[data-flower="0"]');
    if(!await evaluate("document.querySelector('#puzzle [role=status]').textContent.includes('= 3 หน่วย')"))throw new Error('ด่าน 89 นับซ้ำ');
    await click('[data-reset-flowers]');
    if(!await evaluate("document.querySelector('#puzzle [role=status]').textContent.includes('= 0 หน่วย')"))throw new Error('ด่าน 89 เริ่มใหม่ไม่ผ่าน');
    for(let i=0;i<9;i++)await click('[data-flower="'+i+'"]');
    if(!await evaluate("document.querySelector('#puzzle [role=status]').textContent.includes('= 27 หน่วย')"))throw new Error('ด่าน 89 ยอดผิด');
    await click('[data-finish-flowers]');
    await waitFor('.reward');
    if(!await evaluate("document.querySelector('.reward').textContent.includes('โคมแสงอ่อน')"))throw new Error('ด่าน 89 รางวัลไม่ผ่าน');
    await click('#next');
    await click('.world-map-18 [data-level="90"]:not(:disabled)');
    await click('#skip');
    for(let i=0;i<3;i++)await click('[data-spot="'+i+'"]');
    await click('#solve');
    run.stages.push(await metrics('level90-sleepy-forest',name));
    await click('#puzzle .primary');
    if(!await evaluate("document.querySelector('#puzzle [role=status]').textContent.includes('500 หน่วย · กองที่สอง 234 หน่วย')"))throw new Error('ด่าน 90 ย้ายพลังไม่ผ่าน');
    await click('#puzzle .secondary');
    if(!await evaluate("document.querySelector('#puzzle [role=status]').textContent.includes('458 หน่วย · กองที่สอง 276 หน่วย')"))throw new Error('ด่าน 90 เริ่มใหม่ไม่ผ่าน');
    await click('#puzzle .primary');
    await click('#puzzle .primary');
    if(!await evaluate("document.querySelector('#puzzle [role=status]').textContent.includes('= 734 หน่วย')"))throw new Error('ด่าน 90 ยอดผิด');
    await click('#puzzle .primary');
    await waitFor('.reward');
    if(!await evaluate("document.querySelector('.reward').textContent.includes('จี้จันทร์พักใจ')"))throw new Error('ด่าน 90 รางวัลไม่ผ่าน');
    await click('#next');
    await click('.world-map-19 [data-level="91"]:not(:disabled)');
    await click('#skip');
    for(let i=0;i<3;i++)await click('[data-spot="'+i+'"]');
    await click('#solve');
    run.stages.push(await metrics('level91-excited-valley',name));
    await click('#puzzle .primary');
    await click('#puzzle .secondary');
    for(const total of [800,500,440,433]){
      if(!await evaluate(`document.querySelector('#puzzle [role=status]').textContent.includes('พลังความตื่นเต้นเหลือ ${total} หน่วย')`))throw new Error(`${name} ด่าน 91 ยอดผิด ${total}`);
      await click('#puzzle .primary');
    }
    await waitFor('.reward');
    if(!await evaluate("document.querySelector('.reward').textContent.includes('ตราประกายหุบเขา')"))throw new Error('ด่าน 91 รางวัลไม่ผ่าน');
    await click('#next');
    await click('.world-map-19 [data-level="92"]:not(:disabled)');
    await click('#skip');
    for(let i=0;i<3;i++)await click('[data-spot="'+i+'"]');
    await click('#solve');
    run.stages.push(await metrics('level92-peace-beams',name));
    await click('[data-flower="0"]');
    await click('[data-flower="0"]');
    if(!await evaluate("document.querySelector('#puzzle [role=status]').textContent.includes('= 5 หน่วย')"))throw new Error('ด่าน 92 นับซ้ำ');
    await click('[data-reset-flowers]');
    if(!await evaluate("document.querySelector('#puzzle [role=status]').textContent.includes('= 0 หน่วย')"))throw new Error('ด่าน 92 เริ่มใหม่ไม่ผ่าน');
    for(let i=0;i<9;i++)await click('[data-flower="'+i+'"]');
    if(!await evaluate("document.querySelector('#puzzle [role=status]').textContent.includes('= 45 หน่วย')"))throw new Error('ด่าน 92 ยอดผิด');
    await click('[data-finish-flowers]');
    await waitFor('.reward');
    if(!await evaluate("document.querySelector('.reward').textContent.includes('ตราแสงลำธาร')"))throw new Error('ด่าน 92 รางวัลไม่ผ่าน');
    await click('#next');
    await click('.world-map-19 [data-level="93"]:not(:disabled)');
    await click('#skip');
    for(let i=0;i<3;i++)await click('[data-spot="'+i+'"]');
    await click('#solve');
    run.stages.push(await metrics('level93-fear-cave',name));
    await click('#puzzle .primary');
    if(!await evaluate("document.querySelector('#puzzle [role=status]').textContent.includes('400 หน่วย · กองที่สอง 254 หน่วย')"))throw new Error('ด่าน 93 ย้ายพลังไม่ผ่าน');
    await click('#puzzle .secondary');
    if(!await evaluate("document.querySelector('#puzzle [role=status]').textContent.includes('369 หน่วย · กองที่สอง 285 หน่วย')"))throw new Error('ด่าน 93 เริ่มใหม่ไม่ผ่าน');
    await click('#puzzle .primary');
    await click('#puzzle .primary');
    if(!await evaluate("document.querySelector('#puzzle [role=status]').textContent.includes('= 654 หน่วย')"))throw new Error('ด่าน 93 ยอดผิด');
    await click('#puzzle .primary');
    await waitFor('.reward');
    if(!await evaluate("document.querySelector('.reward').textContent.includes('โคมกล้าก้าว')"))throw new Error('ด่าน 93 รางวัลไม่ผ่าน');
    await click('#next');
    await click('.world-map-19 [data-level="94"]:not(:disabled)');
    await click('#skip');
    for(let i=0;i<3;i++)await click('[data-spot="'+i+'"]');
    await click('#solve');
    run.stages.push(await metrics('level94-sadness-forest',name));
    await click('#puzzle .primary');
    await click('#puzzle .secondary');
    for(const total of [700,440,441]){
      if(!await evaluate(`document.querySelector('#puzzle [role=status]').textContent.includes('น้ำตาเหลือ ${total} หยด')`))throw new Error(`${name} ด่าน 94 ยอดผิด ${total}`);
      await click('#puzzle .primary');
    }
    await waitFor('.reward');
    if(!await evaluate("document.querySelector('.reward').textContent.includes('จี้ใบไม้ปลอบใจ')"))throw new Error('ด่าน 94 รางวัลไม่ผ่าน');
    await click('#next');
    await click('.world-map-19 [data-level="95"]:not(:disabled)');
    await click('#skip');
    for(let i=0;i<3;i++)await click('[data-spot="'+i+'"]');
    await click('#solve');
    run.stages.push(await metrics('level95-love-flowers',name));
    await click('[data-flower="0"]');
    await click('[data-flower="0"]');
    if(!await evaluate("document.querySelector('#puzzle [role=status]').textContent.includes('= 6 กลีบ')"))throw new Error('ด่าน 95 นับซ้ำ');
    await click('[data-reset-flowers]');
    if(!await evaluate("document.querySelector('#puzzle [role=status]').textContent.includes('= 0 กลีบ')"))throw new Error('ด่าน 95 เริ่มใหม่ไม่ผ่าน');
    for(let i=0;i<8;i++)await click('[data-flower="'+i+'"]');
    if(!await evaluate("document.querySelector('#puzzle [role=status]').textContent.includes('= 48 กลีบ')"))throw new Error('ด่าน 95 ยอดผิด');
    await click('[data-finish-flowers]');
    await waitFor('.reward');
    if(!await evaluate("document.querySelector('.reward').textContent.includes('กลีบบัวแห่งความรัก')"))throw new Error('ด่าน 95 รางวัลไม่ผ่าน');
    await click('#next');
    await click('.world-map-20 [data-level="96"]:not(:disabled)');
    await click('#skip');
    for(let i=0;i<3;i++)await click('[data-spot="'+i+'"]');
    await click('#solve');
    run.stages.push(await metrics('level96-resolve-forest',name));
    await click('#puzzle .primary');
    if(!await evaluate("document.querySelector('#puzzle [role=status]').textContent.includes('521 หน่วย · กองที่สอง 400 หน่วย')"))throw new Error('ด่าน 96 ย้ายพลังไม่ผ่าน');
    await click('#puzzle .secondary');
    if(!await evaluate("document.querySelector('#puzzle [role=status]').textContent.includes('524 หน่วย · กองที่สอง 397 หน่วย')"))throw new Error('ด่าน 96 เริ่มใหม่ไม่ผ่าน');
    await click('#puzzle .primary');
    await click('#puzzle .primary');
    if(!await evaluate("document.querySelector('#puzzle [role=status]').textContent.includes('= 921 หน่วย')"))throw new Error('ด่าน 96 ยอดผิด');
    await click('#puzzle .primary');
    await waitFor('.reward');
    if(!await evaluate("document.querySelector('.reward').textContent.includes('ตราแห่งความมุ่งมั่น')"))throw new Error('ด่าน 96 รางวัลไม่ผ่าน');
    await click('#next');
    await click('.world-map-20 [data-level="97"]:not(:disabled)');
    await click('#skip');
    for(let i=0;i<3;i++)await click('[data-spot="'+i+'"]');
    await click('#solve');
    run.stages.push(await metrics('level97-despair-valley',name));
    await click('#puzzle .primary');
    await click('#puzzle .secondary');
    for(const total of [800,400,350,342]){
      if(!await evaluate(`document.querySelector('#puzzle [role=status]').textContent.includes('เหลือ ${total} หน่วย')`))throw new Error(`${name} ด่าน 97 ยอดผิด ${total}`);
      await click('#puzzle .primary');
    }
    await waitFor('.reward');
    if(!await evaluate("document.querySelector('.reward').textContent.includes('ผลึกแสงหุบเขา')"))throw new Error('ด่าน 97 รางวัลไม่ผ่าน');
    await click('#next');
    await click('.world-map-20 [data-level="98"]:not(:disabled)');
    await click('#skip');
    for(let i=0;i<3;i++)await click('[data-spot="'+i+'"]');
    await click('#solve');
    run.stages.push(await metrics('level98-victory-coins',name));
    await click('[data-flower="0"]');
    await click('[data-flower="0"]');
    if(!await evaluate("document.querySelector('#puzzle [role=status]').textContent.includes('= 7 หน่วย')"))throw new Error('ด่าน 98 นับซ้ำ');
    await click('[data-reset-flowers]');
    if(!await evaluate("document.querySelector('#puzzle [role=status]').textContent.includes('= 0 หน่วย')"))throw new Error('ด่าน 98 เริ่มใหม่ไม่ผ่าน');
    for(let i=0;i<9;i++)await click('[data-flower="'+i+'"]');
    if(!await evaluate("document.querySelector('#puzzle [role=status]').textContent.includes('= 63 หน่วย')"))throw new Error('ด่าน 98 ยอดผิด');
    await click('[data-finish-flowers]');
    await waitFor('.reward');
    if(!await evaluate("document.querySelector('.reward').textContent.includes('เหรียญแสงชัยชนะ')"))throw new Error('ด่าน 98 รางวัลไม่ผ่าน');
    await click('#next');
    await click('.world-map-20 [data-level="99"]:not(:disabled)');
    await click('#skip');
    for(let i=0;i<3;i++)await click('[data-spot="'+i+'"]');
    await click('#solve');
    run.stages.push(await metrics('level99-castle-gate',name));
    await click('#puzzle .primary');
    if(!await evaluate("document.querySelector('#puzzle [role=status]').textContent.includes('100 × 3 = 300')"))throw new Error('ด่าน 99 พลังกลุ่มแรกผิด');
    await click('#puzzle .secondary');
    if(!await evaluate("document.querySelector('#puzzle [role=status]').textContent.includes('150 กรง = 100 กรง + 50 กรง')"))throw new Error('ด่าน 99 เริ่มใหม่ไม่ผ่าน');
    await click('#puzzle .primary');
    await click('#puzzle .primary');
    if(!await evaluate("document.querySelector('#puzzle [role=status]').textContent.includes('300 + 150 = 450')"))throw new Error('ด่าน 99 ยอดผิด');
    await click('#puzzle .primary');
    await waitFor('.reward');
    if(!await evaluate("document.querySelector('.reward').textContent.includes('กุญแจแสงปราสาท')"))throw new Error('ด่าน 99 รางวัลไม่ผ่าน');
    const beforeFinale=await evaluate('JSON.parse(localStorage.getItem(KEY))');
    if(beforeFinale.unlocked!==100 || Object.keys(beforeFinale.stars).length!==99)throw new Error('เซฟก่อนฉากจบไม่ครบ 99 ด่าน');
    await click('#next');
    await click('.world-map-20 [data-level="100"]:not(:disabled)');
    await click('#skip');
    for(let i=0;i<3;i++)await click('[data-spot="'+i+'"]');
    await click('#solve');
    run.stages.push(await metrics('level100-finale',name));
    const missingArtChecks=Array.from({length:100},(_,index)=>index+1).filter(id=>!verifiedMissionArt.has(id));
    if(missingArtChecks.length)throw new Error(`${name} ยังไม่ตรวจภาพภารกิจด่าน ${missingArtChecks.join(', ')}`);
    run.stages.push({stage:'mission-art-matches-map-all-levels',passed:true,levels:verifiedMissionArt.size});
    await click('#puzzle .primary');
    if(!await evaluate("document.querySelector('#puzzle [role=status]').textContent.includes('= 500 หน่วย')"))throw new Error('ด่าน 100 พลังที่ใช้ผิด');
    await click('#puzzle .secondary');
    if(!await evaluate("document.querySelector('#puzzle [role=status]').textContent.includes('600 หน่วย · สัตว์ 125 ตัว')"))throw new Error('ด่าน 100 เริ่มใหม่ไม่ผ่าน');
    await click('#puzzle .primary');
    await click('#puzzle .primary');
    if(!await evaluate("document.querySelector('#puzzle [role=status]').textContent.includes('= 100 หน่วย')"))throw new Error('ด่าน 100 พลังที่เหลือผิด');
    await click('#puzzle .primary');
    await waitFor('.reward');
    if(!await evaluate("document.querySelector('.reward').textContent.includes('ตราผู้พิทักษ์ป่าเวทมนตร์')"))throw new Error('ด่าน 100 รางวัลไม่ผ่าน');
    const missingReasoning=[...reasoningAnswers.keys()].filter(id=>!verifiedReasoning.has(id));
    if(missingReasoning.length)throw new Error(`${name} ยังเล่นโจทย์ตีความไม่ครบ: ${missingReasoning.join(', ')}`);
    run.stages.push({stage:'story-reasoning-all-checkpoints',levels:[...verifiedReasoning],passed:true});
    await click('#next');
    await waitFor('#skip');
    if(!await evaluate("document.body.textContent.includes('ม่านเวทหายไปแล้ว')"))throw new Error('ด่าน 100 ฉากจบไม่ผ่าน');
    run.stages.push(await metrics('level100-ending',name));
    await click('#skip');
    await waitFor('.world-map-20');
    const persisted=await evaluate(`JSON.parse(localStorage.getItem(KEY))`);
    if(persisted.stars[100]!==3 || Object.keys(persisted.stars).length!==100 ||
      persisted.items.length!==beforeFinale.items.length+1 ||
      !persisted.items.some(item=>item.includes('ตราผู้พิทักษ์ป่าเวทมนตร์')) ||
      persisted.crystals!==beforeFinale.crystals+10 || persisted.unlocked!==100){
      throw new Error(`${name} บันทึกเซฟด่าน 100 ไม่ครบ`);
    }
    await cdp('Page.reload');
    await waitFor('html[data-world-maps-ready]',8000);
    await waitFor('#mapBtn',8000);
    await click('#mapBtn');
    await waitFor('.world-map-20 [data-level="100"].done');
    const reloaded=await evaluate('JSON.parse(localStorage.getItem(KEY))');
    for(const field of ['unlocked','stars','items','crystals','player']){
      if(JSON.stringify(reloaded[field])!==JSON.stringify(persisted[field]))throw new Error(`โหลดเซฟจบเกมไม่ครบ: ${field}`);
    }
    run.stages.push(await metrics('level100-save-reloaded',name));
    run.saveReload={unlocked:persisted.unlocked,stars:persisted.stars[100],rewardSaved:true,crystalsAdded:10};
    await click('#homeBtn');
    await setOffline(true);
    try{
      await click('#mathTrailBtn');
      run.stages.push(await metrics('math-trail-first-challenge',name));
      await click('[data-trail-answer="3"]');
      if(!await evaluate("document.querySelector('#trail-next').hidden && document.querySelector('#trail-feedback').textContent.includes('ลองอีกครั้ง')"))throw new Error('โจทย์ท้าทายให้ผ่านเมื่อตอบผิด');
      const answers=[4,18,13,35,36,24,4.15,5.34,0.75,12,7,4.55,5,4,'จำนวนเมล็ดเดิม','4x + 6 = 30',3.65,7,4,4,
        45,'1/8 ลิตร',162,1000,12,6,5.5,59,23,'จำนวนคนในทีม',12,120];
      for(const [index,answer] of answers.entries()){
        if(index===20){
          await cdp('Page.reload');
          await waitFor('html[data-math-trail-ready]',8000);
          await click('#mathTrailBtn');
          await waitFor('#trail-number');
          run.stages.push(await metrics('math-trail-advanced-resumed',name));
          await evaluate("document.querySelector('#trail-number').value='44'");
          await click('#trail-submit');
          if(!await evaluate("document.querySelector('#trail-next').hidden"))throw new Error('โจทย์กรอกคำตอบให้ผ่านเมื่อตอบผิด');
        }
        if(await evaluate("Boolean(document.querySelector('#trail-number'))")){
          await evaluate(`document.querySelector('#trail-number').value=${JSON.stringify(index===20?'๔๕':String(answer))}`);
          await click('#trail-submit');
        }else{
          await click(`[data-trail-answer="${answer}"]`);
        }
        if(await evaluate("Number(localStorage.getItem('magicForestMathTrailV1'))")!==index+1)throw new Error(`โจทย์ท้าทายข้อ ${index+1} ยังไม่บันทึก`);
        await click('#trail-next');
      }
      run.stages.push(await metrics('math-trail-complete',name));
      await cdp('Page.reload');
      await waitFor('html[data-math-trail-ready]',8000);
      await waitFor('#mathTrailBtn',8000);
      await click('#mathTrailBtn');
      if(!await evaluate("!navigator.onLine && document.querySelector('#trail-title').textContent.includes('ผ่านเส้นทาง')"))throw new Error('โหลดความคืบหน้าโจทย์ท้าทายออฟไลน์ไม่ได้');
      const unchangedStorySave=await evaluate('JSON.parse(localStorage.getItem(KEY))');
      if(JSON.stringify(unchangedStorySave)!==JSON.stringify(reloaded))throw new Error('โจทย์ท้าทายเปลี่ยนเซฟเส้นเรื่องหลัก');
      await evaluate("localStorage.removeItem('magicForestMathTrailV1')");
    }finally{
      await setOffline(false);
    }
    run.ending=ending;report.push(run);
  }
  if(browserErrors.length)throw new Error(`browser warning/error: ${browserErrors.join(' | ')}`);
  writeFileSync(join(root,'planning','world13-browser-playtest.json'),`${JSON.stringify({date:new Date().toISOString().slice(0,10),browser:'Chrome headless CDP',report},null,2)}\n`);
  console.log('✓ Browser playtest ผ่านด่าน 1–100 ด้วยเซฟผู้เล่นเดียว ฉากจบ และโหลดเซฟจริง บน 390x844 · 820x1180 · 1366x768 · console error 0');
}finally{
  if(closeBrowser)await Promise.race([closeBrowser().catch(()=>{}),sleep(1000)]);
  try{socket?.close()}catch{}
  browser.kill();server.kill();
  await sleep(200);
  try{
    rmSync(profile,{recursive:true,force:true,maxRetries:12,retryDelay:200});
  }catch(error){
    console.warn(`Chrome test profile cleanup: ${error.message}`);
  }
}
