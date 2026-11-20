const world13PlayBase=play;
play=id=>{
  world13PlayBase(id);
  const level=LEVELS[id-1];
  if(level?.type==='illusion-lantern-filter'){
  let step=0;
  const p=document.querySelector('#puzzle'),fb=document.querySelector('#feedback'),values=[level.start];
  p.innerHTML=`<div class="illusion-lantern-filter" id="illusionLanternFilter"><div class="illusion-lantern-stage" aria-hidden="true"><span id="illusionLayers">👤👤👤</span><i id="truthBeam"></i><b id="trueFootprints">👣</b></div><div class="illusion-lantern-total" aria-live="polite"><small>ภาพจริงที่เหลือ</small><strong id="illusionTotal">900</strong><b id="illusionEquation">900 − 457 = ?</b></div><div class="illusion-lantern-parts" role="group" aria-label="กรองภาพลวงทีละชั้น">${level.parts.map((part,index)=>`<button data-illusion-part="${index}" ${index?'disabled':''}><span>${index===0?'ม่านลวงชั้นใหญ่':index===1?'ม่านลวงชั้นกลาง':'เงาลวงสุดท้าย'}</span><b>−${part}</b><small>${index===0?'4 ร้อย':index===1?'5 สิบ':'7 หน่วย'}</small></button>`).join('')}</div><div class="illusion-lantern-history" id="illusionLanternHistory" aria-live="polite">900 · รอกรองภาพลวง 457 ภาพ</div></div><div class="garden-actions"><button class="secondary" id="resetIllusionLantern">คืนม่านลวงตา ↻</button><button class="primary" id="followTruePath" disabled>ตามภาพจริง 443 ภาพ</button></div>`;
  const buttons=[...p.querySelectorAll('[data-illusion-part]')],total=p.querySelector('#illusionTotal'),equation=p.querySelector('#illusionEquation'),history=p.querySelector('#illusionLanternHistory'),stage=p.querySelector('#illusionLanternFilter'),layers=p.querySelector('#illusionLayers'),beam=p.querySelector('#truthBeam'),footprints=p.querySelector('#trueFootprints'),follow=p.querySelector('#followTruePath');
  const render=()=>{const current=values.at(-1),removed=level.parts.slice(0,step).reduce((sum,value)=>sum+value,0);total.textContent=current;equation.textContent=step?`${level.start} − ${removed} = ${current}`:'900 − 457 = ?';buttons.forEach((button,index)=>{button.disabled=index!==step;button.classList.toggle('filtered',index<step)});history.textContent=values.join(' → ')+(step===level.parts.length?' · ภาพจริงเหลือ 443 ภาพ!':'');stage.style.setProperty('--illusions-filtered',String(step/level.parts.length));layers.textContent='👤'.repeat(3-step)+'✨'.repeat(step);beam.style.width=`${step/level.parts.length*100}%`;footprints.style.opacity=String(.2+step*.27);follow.disabled=step!==level.parts.length};
  const reset=()=>{step=0;values.splice(1);render();fb.innerHTML=`<div class="star-chance">โอกาสรอบนี้ ${starRating(3)}</div>`};
  buttons.forEach((button,index)=>button.onclick=()=>{if(index!==step)return;values.push(values.at(-1)-level.parts[index]);step++;render();tone(590-step*55,.22);fb.innerHTML=`<div class="star-chance">${values.at(-2)} − ${level.parts[index]} = ${values.at(-1)}${step===level.parts.length?' — รอยเท้าจริงนำไปถึงทางออกแล้ว!':''}</div>`});
  p.querySelector('#resetIllusionLantern').onclick=()=>{reset();tone(330)};
  follow.onclick=()=>finish(level,1);
  render();
  return;
  }
  if(level?.type==='swift-creature-gather'){
  let step=0;
  const p=document.querySelector('#puzzle'),fb=document.querySelector('#feedback'),values=[level.start];
  p.innerHTML=`<div class="swift-creature-gather" id="swiftCreatureGather"><div class="swift-creature-stage" aria-hidden="true"><span id="swiftGroups">🦌 · · ·</span><i id="speedBarrier"></i><b id="fluffyFlag">🚩</b></div><div class="swift-creature-total" aria-live="polite"><small>สัตว์ในขบวน</small><strong id="swiftTotal">257</strong><b id="swiftEquation">257 + 389 = ?</b></div><div class="swift-creature-parts" role="group" aria-label="รับกระต่ายเข้าขบวนทีละกลุ่ม">${level.parts.map((part,index)=>`<button data-swift-part="${index}" ${index?'disabled':''}><span>${index===0?'กลุ่มใหญ่':index===1?'กลุ่มกลาง':'กลุ่มสุดท้าย'}</span><b>+${part}</b><small>${index===0?'3 ร้อย':index===1?'8 สิบ':'9 หน่วย'}</small></button>`).join('')}</div><div class="swift-creature-history" id="swiftCreatureHistory" aria-live="polite">257 · รอรับกระต่าย 389 ตัว</div></div><div class="garden-actions"><button class="secondary" id="resetSwiftCreatures">ส่งกระต่ายกลับจุดรอ ↻</button><button class="primary" id="stopSpeedBarrier" disabled>หยุดกำแพงด้วย 646 ตัว</button></div>`;
  const buttons=[...p.querySelectorAll('[data-swift-part]')],total=p.querySelector('#swiftTotal'),equation=p.querySelector('#swiftEquation'),history=p.querySelector('#swiftCreatureHistory'),stage=p.querySelector('#swiftCreatureGather'),groups=p.querySelector('#swiftGroups'),barrier=p.querySelector('#speedBarrier'),flag=p.querySelector('#fluffyFlag'),stop=p.querySelector('#stopSpeedBarrier');
  const render=()=>{const current=values.at(-1),joined=level.parts.slice(0,step).reduce((sum,value)=>sum+value,0);total.textContent=current;equation.textContent=step?`${level.start} + ${joined} = ${current}`:'257 + 389 = ?';buttons.forEach((button,index)=>{button.disabled=index!==step;button.classList.toggle('gathered',index<step)});history.textContent=values.join(' → ')+(step===level.parts.length?' · สัตว์วิเศษรวมครบ 646 ตัว!':'');stage.style.setProperty('--groups-gathered',String(step/level.parts.length));groups.textContent='🦌 '+'🐇'.repeat(step)+' ·'.repeat(3-step);barrier.style.opacity=String(1-step*.25);barrier.style.animationDuration=`${.45+step*.4}s`;flag.style.left=`${8+step*24}%`;stop.disabled=step!==level.parts.length};
  const reset=()=>{step=0;values.splice(1);render();fb.innerHTML=`<div class="star-chance">โอกาสรอบนี้ ${starRating(3)}</div>`};
  buttons.forEach((button,index)=>button.onclick=()=>{if(index!==step)return;values.push(values.at(-1)+level.parts[index]);step++;render();tone(420+step*75,.22);fb.innerHTML=`<div class="star-chance">${values.at(-2)} + ${level.parts[index]} = ${values.at(-1)}${step===level.parts.length?' — กำแพงช้าจนหยุดแล้ว!':''}</div>`});
  p.querySelector('#resetSwiftCreatures').onclick=()=>{reset();tone(330)};
  stop.onclick=()=>finish(level,1);
  render();
  return;
  }
  if(level?.type==='whisper-wave-tuner'){
  let waves=0;
  const sequence=[],p=document.querySelector('#puzzle'),fb=document.querySelector('#feedback');
  p.innerHTML=`<div class="whisper-wave-tuner" id="whisperWaveTuner"><div class="whisper-wave-stage" aria-hidden="true"><span id="whisperWaves">· · · · · · · ·</span><i id="whisperBridge"></i><b id="fluffyListener">🐇</b></div><div class="whisper-wave-total" aria-live="polite"><small>ความถี่รวม</small><strong id="whisperTotal">0</strong><b id="whisperEquation">0 × 6 = 0</b></div><div class="whisper-wave-buttons" role="group" aria-label="คลื่นเสียง 8 คลื่น">${Array.from({length:level.groups},(_,index)=>`<button data-whisper-wave="${index}" ${index?'disabled':''} aria-pressed="false"><span>〰️</span><b>คลื่นที่ ${index+1}</b><small>+${level.each} หน่วย</small></button>`).join('')}</div><div class="whisper-wave-history" id="whisperWaveHistory" aria-live="polite">รอปรับคลื่นแรก · เป้าหมาย 48 หน่วย</div></div><div class="garden-actions"><button class="secondary" id="resetWhisperWaves">คืนคลื่นและเริ่มใหม่ ↻</button><button class="primary" id="crossWhisperBridge" disabled>ข้ามสะพานเสียง 48 หน่วย</button></div>`;
  const buttons=[...p.querySelectorAll('[data-whisper-wave]')],total=p.querySelector('#whisperTotal'),equation=p.querySelector('#whisperEquation'),history=p.querySelector('#whisperWaveHistory'),stage=p.querySelector('#whisperWaveTuner'),waveLine=p.querySelector('#whisperWaves'),bridge=p.querySelector('#whisperBridge'),fluffy=p.querySelector('#fluffyListener'),cross=p.querySelector('#crossWhisperBridge');
  const render=()=>{const frequency=waves*level.each;total.textContent=frequency;equation.textContent=`${waves} × ${level.each} = ${frequency}`;buttons.forEach((button,index)=>{button.disabled=index!==waves;button.classList.toggle('tuned',index<waves);button.setAttribute('aria-pressed',String(index<waves))});history.textContent=sequence.length?sequence.join(' → ')+(waves===level.groups?' · ความถี่รวมครบ 48 หน่วย!':''):'รอปรับคลื่นแรก · เป้าหมาย 48 หน่วย';stage.style.setProperty('--waves-tuned',String(waves/level.groups));waveLine.textContent=Array.from({length:level.groups},(_,index)=>index<waves?'〰️':'·').join(' ');bridge.style.width=`${waves/level.groups*100}%`;fluffy.style.left=`${7+waves*10.5}%`;cross.disabled=waves!==level.groups};
  const reset=()=>{waves=0;sequence.splice(0);render();fb.innerHTML=`<div class="star-chance">โอกาสรอบนี้ ${starRating(3)}</div>`};
  buttons.forEach((button,index)=>button.onclick=()=>{if(index!==waves)return;waves++;sequence.push(waves*level.each);render();tone(390+waves*42,.18);fb.innerHTML=`<div class="star-chance">คลื่น ${waves} × ${level.each} หน่วย = ${waves*level.each}${waves===level.groups?' — ม่านน้ำเปิดแล้ว!':''}</div>`});
  p.querySelector('#resetWhisperWaves').onclick=()=>{reset();tone(330)};
  cross.onclick=()=>finish(level,1);
  render();
  return;
  }
  if(level?.type!=='ancient-root-rescue')return;
  let step=0;
  const p=document.querySelector('#puzzle'),fb=document.querySelector('#feedback'),values=[level.start];
  p.innerHTML=`<div class="ancient-root-rescue" id="ancientRootRescue"><div class="ancient-root-stage" aria-hidden="true"><span id="ancientTrees">🌳🌳🌳</span><i id="rootLight"></i><b id="ancientSeedling">🌱</b></div><div class="ancient-root-total" aria-live="polite"><small>ต้นไม้ที่ยังยืนอยู่</small><strong id="ancientRootTotal">710</strong><b id="ancientRootEquation">710 − 376 = ?</b></div><div class="ancient-root-parts" role="group" aria-label="ปลดรอยเงาทีละส่วน">${level.parts.map((part,index)=>`<button data-root-part="${index}" ${index?'disabled':''}><span>${index===0?'รอยเงาหลักร้อย':index===1?'รอยเงาหลักสิบ':'รอยเงาหลักหน่วย'}</span><b>−${part}</b><small>${index===0?'3 ร้อย':index===1?'7 สิบ':'6 หน่วย'}</small></button>`).join('')}</div><div class="ancient-root-history" id="ancientRootHistory" aria-live="polite">710 · รอปลดรอยเงา 376 ต้น</div></div><div class="garden-actions"><button class="secondary" id="resetAncientRoots">พันรากกลับและเริ่มใหม่ ↻</button><button class="primary" id="openAncientPath" disabled>เปิดทางด้วยต้นไม้ 334 ต้น</button></div>`;
  const buttons=[...p.querySelectorAll('[data-root-part]')],total=p.querySelector('#ancientRootTotal'),equation=p.querySelector('#ancientRootEquation'),history=p.querySelector('#ancientRootHistory'),stage=p.querySelector('#ancientRootRescue'),trees=p.querySelector('#ancientTrees'),light=p.querySelector('#rootLight'),seedling=p.querySelector('#ancientSeedling'),open=p.querySelector('#openAncientPath');
  const render=()=>{const current=values.at(-1),removed=level.parts.slice(0,step).reduce((sum,value)=>sum+value,0);total.textContent=current;equation.textContent=step?`${level.start} − ${removed} = ${current}`:'710 − 376 = ?';buttons.forEach((button,index)=>{button.disabled=index!==step;button.classList.toggle('released',index<step)});history.textContent=values.join(' → ')+(step===level.parts.length?' · ต้นไม้เก่าแก่เหลือ 334 ต้น!':'');stage.style.setProperty('--roots-released',String(step/level.parts.length));trees.textContent='🪵'.repeat(3-step)+'🌳'.repeat(step);light.style.width=`${step/level.parts.length*100}%`;seedling.style.transform=`scale(${.65+step*.18})`;open.disabled=step!==level.parts.length};
  const reset=()=>{step=0;values.splice(1);render();fb.innerHTML=`<div class="star-chance">โอกาสรอบนี้ ${starRating(3)}</div>`};
  buttons.forEach((button,index)=>button.onclick=()=>{if(index!==step)return;values.push(values.at(-1)-level.parts[index]);step++;render();tone(560-step*50,.22);fb.innerHTML=`<div class="star-chance">${values.at(-2)} − ${level.parts[index]} = ${values.at(-1)}${step===level.parts.length?' — รากไม้เปิดทางแล้ว!':''}</div>`});
  p.querySelector('#resetAncientRoots').onclick=()=>{reset();tone(330)};
  open.onclick=()=>finish(level,1);
  render();
};

const world13BeginBase=beginLevel;
beginLevel=id=>id===61&&!save.stars[61]?story([...window.WORLD_THIRTEEN_INTRO,...LEVELS[60].dialogue],()=>explore(61)):world13BeginBase(id);

const world13MapBase=map;
map=()=>{world13MapBase();const wrap=document.querySelector('.map-wrap');if(!wrap||wrap.querySelector('.world-map-13'))return;const next=nextAdventure();wrap.insertAdjacentHTML('beforeend',worldMap(13,'World 13 · ป่าเก่าแก่และเสียงกระซิบ','เส้นทางรอบนอกบทใหม่ · ฟื้นฟูต้นไม้พันปี',next?.id));wrap.querySelectorAll('.world-map-13 [data-level]').forEach(button=>button.onclick=()=>beginLevel(+button.dataset.level));if(save.stars[64]){const nextLock=wrap.querySelector('.next-world-lock'),nextMarkup='<span>🌫️</span><div><small>ผ่านอุโมงค์ภาพลวงตาแล้ว</small><strong>ตอนที่ 65 · ป่าแห่งความโศกเศร้า</strong><p>หมอกเศร้ากำลังรอแสงกำลังใจจากทีม</p></div>';if(nextLock)nextLock.innerHTML=nextMarkup;else wrap.insertAdjacentHTML('beforeend',`<section class="next-world-lock world13-next" aria-label="ปลายทางถัดไป">${nextMarkup}</section>`)}};

const world13InventoryBase=showInventory;
showInventory=()=>{world13InventoryBase();const panel=document.querySelector('.collection-panel');if(panel&&!panel.querySelector('.collection-world-13'))panel.insertAdjacentHTML('beforeend',collectionWorld(13,'World 13 · ป่าเก่าแก่'))};

if(PLAYTEST_TARGET==='world13'){save.unlocked=Math.max(save.unlocked,64);for(let id=1;id<=60;id++)save.stars[id]??=3}
else if(save.stars[60]&&save.unlocked<61){save.unlocked=61;persist()}
if(!PLAYTEST_MODE&&save.stars[61]&&save.unlocked<62){save.unlocked=62;persist()}
if(!PLAYTEST_MODE&&save.stars[62]&&save.unlocked<63){save.unlocked=63;persist()}
if(!PLAYTEST_MODE&&save.stars[63]&&save.unlocked<64){save.unlocked=64;persist()}
if(save.player)home();
