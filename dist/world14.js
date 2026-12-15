import { mountLakeEnergy } from './data/lake-energy-view.js?v=142';

const lakeLevel = LEVELS.find(level => level.id === 66);
const caveLevel = LEVELS.find(level => level.id === 67);
const hopeLevel = LEVELS.find(level => level.id === 68);
const meadowLevel = LEVELS.find(level => level.id === 69);
const riverLevel = LEVELS.find(level => level.id === 70);
const fruitLevel = LEVELS.find(level => level.id === 71);
const bellLevel = LEVELS.find(level => level.id === 72);
const quietCave = LEVELS.find(level => level.id === 73);
const secretTrees = LEVELS.find(level => level.id === 74);
const angerLake = LEVELS.find(level => level.id === 75);
const tearValley = LEVELS.find(level => level.id === 76);
const heartForest = LEVELS.find(level => level.id === 77);
const fearLake = LEVELS.find(level => level.id === 78);
const understandingCave = LEVELS.find(level => level.id === 79);
const peaceForest = LEVELS.find(level => level.id === 80);
const sunMeadow = LEVELS.find(level => level.id === 81);
const coldStream = LEVELS.find(level => level.id === 82);
const echoCave = LEVELS.find(level => level.id === 83);
const hiddenForest = LEVELS.find(level => level.id === 84);
const regretValley = LEVELS.find(level => level.id === 85);
const questionStream = LEVELS.find(level => level.id === 86);
const wisdomCave = LEVELS.find(level => level.id === 87);
const energyForest = LEVELS.find(level => level.id === 88);
const lanternLake = LEVELS.find(level => level.id === 89);
const sleepyForest = LEVELS.find(level => level.id === 90);
const excitedValley = LEVELS.find(level => level.id === 91);
const peaceStream = LEVELS.find(level => level.id === 92);
const fearCave = LEVELS.find(level => level.id === 93);
const sadnessForest = LEVELS.find(level => level.id === 94);
const loveLake = LEVELS.find(level => level.id === 95);
const resolveForest = LEVELS.find(level => level.id === 96);
const despairValley = LEVELS.find(level => level.id === 97);
const victoryStream = LEVELS.find(level => level.id === 98);
const castleGate = LEVELS.find(level => level.id === 99);
const castleFinale = LEVELS.find(level => level.id === 100);

function mountLaughingMeadow(panel, level) {
  let step = 0;
  let total = level.start;
  panel.innerHTML = '<p role="status" aria-atomic="true"></p><div class="garden-actions"><button type="button" class="primary" style="min-height:44px"></button><button type="button" class="secondary" style="min-height:44px">เริ่มใหม่ ↻</button></div>';
  const status = panel.querySelector('[role="status"]');
  const [advance, reset] = panel.querySelectorAll('button');
  function render() {
    status.textContent = ['😊', '😊 + 🎵', '😊 + 🎵 − ♪'][step] + ` · ${total} เสียง`;
    advance.textContent = ['เติม 300 เสียง', 'คืน 1 เสียง', 'ยืนยันเสียงหัวเราะ'][step];
  }
  advance.onclick = () => {
    if (step === level.parts.length) {
      if (advance.disabled || total !== level.answer) return;
      advance.disabled = reset.disabled = true;
      finish(level, 1);
      return;
    }
    total += level.parts[step++];
    render();
    tone(step === 1 ? 660 : 520);
  };
  reset.onclick = () => {
    step = 0;
    total = level.start;
    render();
    advance.focus();
  };
  render();
}

function mountHopeFlowers(panel, level) {
  const fruit = level.type === 'joy-fruit';
  const hearts = level.type === 'love-hearts';
  const trees = level.type === 'secret-trees';
  const birds = level.type === 'peace-birds';
  const echo = level.type === 'echo-points';
  const groupLabel = level.type === 'victory-coins' ? 'เหรียญแห่งชัยชนะ' : level.type === 'peace-beams' ? 'แสงแห่งความสงบสุข' : level.type === 'spirit-lanterns' ? 'กลุ่มโคม' : level.type === 'question-cards' ? 'บัตรคำถาม' : echo ? 'จุดสะท้อน' : birds ? 'ฝูงนก' : hearts ? 'หัวใจแห่งความรัก' : trees ? 'ป่าต้นไม้ลับ' : fruit ? 'ตะกร้าผลไม้' : 'แปลงดอกไม้';
  const objectLabel = level.type === 'victory-coins' ? 'เหรียญ' : level.type === 'peace-beams' ? 'ลำแสง' : level.type === 'spirit-lanterns' ? 'โคมดวง' : level.type === 'question-cards' ? 'ใบ' : echo ? 'จุด' : birds ? 'นกตัว' : hearts ? 'ดวง' : trees ? 'ต้น' : fruit ? 'ผล' : 'ดอก';
  const unit = level.type === 'victory-coins' ? 'หน่วย' : level.type === 'peace-beams' ? 'หน่วย' : level.type === 'spirit-lanterns' ? 'หน่วย' : level.type === 'question-cards' ? 'ส่วน' : echo || hearts ? 'หน่วย' : birds ? 'เพลง' : trees ? 'เรื่อง' : fruit ? 'เมล็ด' : 'กลีบ';
  const finishLabel = level.type === 'victory-coins' ? 'บันทึกมูลค่ารวม' : level.type === 'peace-beams' ? 'บันทึกพลังแสง' : level.type === 'spirit-lanterns' ? 'บันทึกแสงรวม' : level.type === 'question-cards' ? 'บันทึกยอดรวม' : echo ? 'บันทึกพลังเสียง' : birds ? 'บันทึกเพลงทั้งหมด' : hearts ? 'รวมแสงหัวใจ' : trees ? 'บันทึกความลับ' : fruit ? 'เก็บเมล็ดไปปลูก' : 'เก็บแสงจากดอกไม้';
  const icons = level.type === 'victory-coins' ? ['🪙','✨'] : level.type === 'peace-beams' ? ['💧','✨'] : level.type === 'spirit-lanterns' ? ['🏮','✨'] : level.type === 'question-cards' ? ['🃏','🧩'] : echo ? ['🪨','🎵'] : birds ? ['🐦','🐦🎵'] : hearts ? ['🤍','💗'] : trees ? ['🌳','✨'] : fruit ? ['🍎','🌱'] : ['🌱','🌷'];
  panel.innerHTML = `<p role="status" aria-atomic="true"></p>
    <div role="group" aria-label="${groupLabel}" style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.5rem">
      ${Array.from({length:level.groups}, (_, index) => `<button type="button" class="secondary" data-flower="${index}" aria-label="${objectLabel}ที่ ${index + 1}" aria-pressed="false" style="min-height:44px"></button>`).join('')}
    </div><div class="garden-actions"><button type="button" class="secondary" data-reset-flowers>เริ่มใหม่ ↻</button><button type="button" class="primary" data-finish-flowers disabled>${finishLabel}</button></div>`;
  const status = panel.querySelector('[role="status"]');
  const flowers = [...panel.querySelectorAll('[data-flower]')];
  const reset = panel.querySelector('[data-reset-flowers]');
  const done = panel.querySelector('[data-finish-flowers]');
  const bloomed = new Set();
  function render() {
    status.textContent = `${bloomed.size} × ${level.each} = ${bloomed.size * level.each} ${unit}`;
    done.disabled = bloomed.size !== level.groups;
    flowers.forEach((button, index) => {
      const open = bloomed.has(index);
      button.setAttribute('aria-pressed', String(open));
      button.textContent = `${icons[Number(open)]} ${index + 1}`;
    });
  }
  flowers.forEach((button, index) => {
    button.onclick = () => { bloomed.add(index); render(); };
  });
  reset.onclick = () => { bloomed.clear(); render(); flowers[0].focus(); };
  done.onclick = () => {
    if (done.disabled || bloomed.size * level.each !== level.answer) return;
    done.disabled = true;
    reset.disabled = true;
    flowers.forEach(button => { button.disabled = true; });
    finish(level, 1);
  };
  render();
}

function mountSubtraction(panel, level) {
  const unit = level.unit ?? 'หน่วย';
  let step = 0;
  let remaining = level.start;
  panel.innerHTML = '<p role="status" aria-atomic="true"></p><div class="garden-actions"><button type="button" class="primary" style="min-height:44px"></button><button type="button" class="secondary" style="min-height:44px">เริ่มใหม่ ↻</button></div>';
  const status = panel.querySelector('[role="status"]');
  const [advance, reset] = panel.querySelectorAll('button');
  function render(equation = '') {
    status.textContent = `${equation ? equation + ' · ' : ''}${level.remainingLabel ?? (level.unit ? 'ความทรงจำเหลือ' : 'พลังเหลือ')} ${remaining} ${unit}`;
    const amount = level.parts[step];
    advance.textContent = step === level.parts.length ? (level.finishLabel ?? 'เปิดทางออกจากถ้ำ') : `${amount < 0 ? 'คืน' : 'ลบ'} ${Math.abs(amount)} ${unit}`;
  }
  advance.onclick = () => {
    if (step === level.parts.length) {
      advance.disabled = true;
      reset.disabled = true;
      if (remaining === level.answer) finish(level, 1);
      return;
    }
    const before = remaining;
    const amount = level.parts[step++];
    remaining -= amount;
    render(`${before} ${amount < 0 ? '+' : '−'} ${Math.abs(amount)} = ${remaining}`);
  };
  reset.onclick = () => {
    step = 0;
    remaining = level.start;
    render();
    advance.focus();
  };
  render();
}
const previousFinish = finish;
finish = (level, tries) => {
  previousFinish(level, tries);
  if (level.id === castleFinale.id) {
    const next = document.querySelector('#next');
    next.textContent = 'ดูฉากจบ';
    next.onclick = () => story(window.WORLD_TWENTY_ENDING, map);
  }
};

const previousPlay = play;
play = id => {
  previousPlay(id);
  if (id === castleFinale.id) {
    mountLakeEnergy(document.querySelector('#puzzle'), total => {
      if (total !== castleFinale.answer) return;
      finish(castleFinale, 1);
    }, {
      actions:['คำนวณพลังที่ใช้', 'หักจากพลังเดิม', 'ปลดม่านเวท'],
      status:['มีพลังเดิม 600 หน่วย · สัตว์ 125 ตัว ตัวละ 4 ชั้น', '125 × 4 × 1 = 500 หน่วยที่ใช้ไป', '600 − 500 = 100 หน่วยที่เหลือ'],
      total:600 - 125 * 4,
    });
  }
  if (id === castleGate.id) {
    mountLakeEnergy(document.querySelector('#puzzle'), total => {
      if (total === castleGate.answer) finish(castleGate, 1);
    }, {
      actions:['คิดพลัง 100 กรง', 'เพิ่มพลังอีก 50 กรง', 'เปิดประตูปราสาท'],
      status:['150 กรง = 100 กรง + 50 กรง · กรงละ 3 หน่วย', '100 × 3 = 300 หน่วย · เหลืออีก 50 กรง', '50 × 3 = 150 หน่วย · รวม 300 + 150 = 450 หน่วย'],
      total:100 * 3 + 50 * 3,
    });
  }
  if (id === victoryStream.id) mountHopeFlowers(document.querySelector('#puzzle'), victoryStream);
  if (id === resolveForest.id) {
    mountLakeEnergy(document.querySelector('#puzzle'), total => {
      if (total === resolveForest.answer) finish(resolveForest, 1);
    }, {
      actions:['ย้ายพลัง 3 หน่วย', 'รวมพลังสองกอง', 'บันทึกพลังรวม'],
      status:['กองแรก 524 หน่วย · กองที่สอง 397 หน่วย', 'กองแรก 521 หน่วย · กองที่สอง 400 หน่วย', '524 + 397 = 521 + 400 = 921 หน่วย'],
      total:(524 - 3) + (397 + 3),
    });
  }
  if (id === fearCave.id) {
    mountLakeEnergy(document.querySelector('#puzzle'), total => {
      if (total === fearCave.answer) finish(fearCave, 1);
    }, {
      actions:['ย้ายพลัง 31 หน่วย', 'รวมพลังสองกอง', 'บันทึกพลังรวม'],
      status:['กองแรก 369 หน่วย · กองที่สอง 285 หน่วย', 'กองแรก 400 หน่วย · กองที่สอง 254 หน่วย', '369 + 285 = 400 + 254 = 654 หน่วย'],
      total:(369 + 31) + (285 - 31),
    });
  }
  if (id === peaceStream.id) mountHopeFlowers(document.querySelector('#puzzle'), peaceStream);
  if (id === sleepyForest.id) {
    mountLakeEnergy(document.querySelector('#puzzle'), total => {
      if (total === sleepyForest.answer) finish(sleepyForest, 1);
    }, {
      actions:['ย้ายพลัง 42 หน่วย', 'รวมพลังสองกอง', 'บันทึกยอดแล้วพัก'],
      status:['กองแรก 458 หน่วย · กองที่สอง 276 หน่วย', 'กองแรก 500 หน่วย · กองที่สอง 234 หน่วย', '458 + 276 = 500 + 234 = 734 หน่วย'],
      total:(458 + 42) + (276 - 42),
    });
  }
  if (id === lanternLake.id) mountHopeFlowers(document.querySelector('#puzzle'), lanternLake);
  if (id === wisdomCave.id) {
    mountLakeEnergy(document.querySelector('#puzzle'), total => {
      if (total === wisdomCave.answer) finish(wisdomCave, 1);
    }, {
      actions:['ย้ายตำรา 13 เล่ม', 'รวมตำราสองกอง', 'บันทึกจำนวนตำรา'],
      status:['กองแรก 256 เล่ม · กองที่สอง 387 เล่ม', 'กองแรก 243 เล่ม · กองที่สอง 400 เล่ม', '256 + 387 = 243 + 400 = 643 เล่ม'],
      total:(256 - 13) + (387 + 13),
    });
  }
  if (id === questionStream.id) mountHopeFlowers(document.querySelector('#puzzle'), questionStream);
  if (id === hiddenForest.id) {
    mountLakeEnergy(document.querySelector('#puzzle'), total => {
      if (total === hiddenForest.answer) finish(hiddenForest, 1);
    }, {
      actions:['ย้ายบัตร 12 ใบ', 'รวมบัตรสองกอง', 'บันทึกผลสำรวจ'],
      status:['กองแรก 188 ใบ · กองที่สอง 357 ใบ', 'กองแรก 200 ใบ · กองที่สอง 345 ใบ', '188 + 357 = 200 + 345 = 545 ใบ'],
      total:(188 + 12) + (357 - 12),
    });
  }
  if (id === sunMeadow.id) {
    mountLakeEnergy(document.querySelector('#puzzle'), total => {
      if (total === sunMeadow.answer) finish(sunMeadow, 1);
    }, {
      actions:['ย้ายพลังแสง 11 หน่วย', 'รวมพลังสองกอง', 'บันทึกพลังรวม'],
      status:['แสง 476 หน่วย · ความร้อน 289 หน่วย', 'แสง 465 หน่วย · ความร้อน 300 หน่วย', '476 + 289 = 465 + 300 = 765 หน่วย'],
      total:(476 - 11) + (289 + 11),
    });
  }
  if (id === fearLake.id) {
    mountLakeEnergy(document.querySelector('#puzzle'), total => {
      if (total === fearLake.answer) finish(fearLake, 1);
    }, {
      actions:['ย้ายพลัง 11 หน่วย', 'รวมพลังสองกลุ่ม', 'ข้ามทะเลสาบ'],
      status:['กลุ่มแรก 189 หน่วย · กลุ่มที่สอง 276 หน่วย', 'กลุ่มแรก 200 หน่วย · กลุ่มที่สอง 265 หน่วย', '189 + 276 = 200 + 265 = 465 หน่วย'],
      total:(189 + 11) + (276 - 11),
    });
  }
  if (id === angerLake.id) {
    mountLakeEnergy(document.querySelector('#puzzle'), total => {
      if (total === angerLake.answer) finish(angerLake, 1);
    }, {
      actions:['ย้ายพลัง 1 หน่วย', 'รวมพลังทั้งสองกลุ่ม', 'ทำให้ผิวน้ำสงบ'],
      status:['พลังความโกรธ 549 หน่วย · พลังความเกลียดชัง 376 หน่วย', 'พลังความโกรธ 550 หน่วย · พลังความเกลียดชัง 375 หน่วย', '549 + 376 = 550 + 375 = 925 หน่วย'],
      total: (549 + 1) + (376 - 1),
    });
  }
  if (id === bellLevel.id) {
    mountLakeEnergy(document.querySelector('#puzzle'), total => {
      if (total === bellLevel.answer) finish(bellLevel, 1);
    }, {
      actions:['ย้ายกระดิ่งลม 12 อัน', 'รวมกระดิ่งสองกอง', 'บันทึกยอดกระดิ่ง'],
      status:['กระดิ่งลม 345 อัน · กระดิ่งเงิน 288 อัน', 'กระดิ่งลม 333 อัน · กระดิ่งเงิน 300 อัน', '345 + 288 = 333 + 300 = 633 อัน'],
      total: (345 - 12) + (288 + 12),
    });
  }
  if ([fruitLevel.id, heartForest.id, peaceForest.id, echoCave.id].includes(id)) mountHopeFlowers(document.querySelector('#puzzle'), LEVELS[id-1]);
  if (id === secretTrees.id) mountHopeFlowers(document.querySelector('#puzzle'), secretTrees);
  if (id === meadowLevel.id) mountLaughingMeadow(document.querySelector('#puzzle'), meadowLevel);
  if (id === hopeLevel.id || id === loveLake.id) mountHopeFlowers(document.querySelector('#puzzle'), LEVELS[id-1]);
  if ([caveLevel.id, riverLevel.id, quietCave.id, tearValley.id, understandingCave.id, coldStream.id, regretValley.id, energyForest.id, excitedValley.id, sadnessForest.id, despairValley.id].includes(id)) mountSubtraction(document.querySelector('#puzzle'), LEVELS[id-1]);
  if (id === lakeLevel.id) {
    mountLakeEnergy(document.querySelector('#puzzle'), total => {
      if (total === lakeLevel.answer) finish(lakeLevel, 1);
    });
  }
};

const previousMap = map;
map = () => {
  previousMap();
  const wrap = document.querySelector('.map-wrap');
  if (!wrap) return;
  wrap.insertAdjacentHTML('beforeend', '<section class="world-map world-map-14"><h2>World 14 · ทะเลสาบแห่งความเงียบ</h2><div class="stage-grid"></div></section>');
  const grid = wrap.querySelector('.world-map-14 .stage-grid');
  const recommended = nextAdventure()?.id;
  grid.innerHTML = [lakeLevel, caveLevel, hopeLevel, meadowLevel, riverLevel].map(level => stageCard(level, recommended)).join('');
  grid.querySelectorAll('button').forEach(button => {
    button.onclick = () => beginLevel(Number(button.dataset.level));
  });
  wrap.insertAdjacentHTML('beforeend', '<section class="world-map world-map-15"><h2>World 15 · ป่าแห่งความสุข</h2><div class="stage-grid"></div></section>');
  const fruitGrid = wrap.querySelector('.world-map-15 .stage-grid');
  wrap.insertAdjacentHTML('beforeend', '<section class="world-map world-map-16"><h2>World 16 · จากความเศร้าสู่ความสงบ</h2><div class="stage-grid"></div></section>');
  const valleyGrid = wrap.querySelector('.world-map-16 .stage-grid');
  wrap.insertAdjacentHTML('beforeend', '<section class="world-map world-map-17"><h2>World 17 · ทุ่งหญ้าแห่งแสงอาทิตย์</h2><div class="stage-grid"></div></section>');
  const sunGrid = wrap.querySelector('.world-map-17 .stage-grid');
  wrap.insertAdjacentHTML('beforeend', '<section class="world-map world-map-18"><h2>World 18 · ลำธารแห่งความสงสัย</h2><div class="stage-grid"></div></section>');
  const questionGrid = wrap.querySelector('.world-map-18 .stage-grid');
  wrap.insertAdjacentHTML('beforeend', '<section class="world-map world-map-19"><h2>World 19 · หุบเขาแห่งความตื่นเต้น</h2><div class="stage-grid"></div></section>');
  const excitedGrid = wrap.querySelector('.world-map-19 .stage-grid');
  wrap.insertAdjacentHTML('beforeend', '<section class="world-map world-map-20"><h2>World 20 · ทางสู่ปราสาท</h2><div class="stage-grid"></div></section>');
  const castleGrid = wrap.querySelector('.world-map-20 .stage-grid');
  castleGrid.innerHTML = [resolveForest, despairValley, victoryStream, castleGate, castleFinale].map(level => stageCard(level, recommended)).join('');
  castleGrid.querySelectorAll('button').forEach(button => {
    button.onclick = () => beginLevel(Number(button.dataset.level));
  });
  excitedGrid.innerHTML = [excitedValley, peaceStream, fearCave, sadnessForest, loveLake].map(level => stageCard(level, recommended)).join('');
  excitedGrid.querySelectorAll('button').forEach(button => {
    button.onclick = () => beginLevel(Number(button.dataset.level));
  });
  questionGrid.innerHTML = [questionStream, wisdomCave, energyForest, lanternLake, sleepyForest].map(level => stageCard(level, recommended)).join('');
  questionGrid.querySelectorAll('button').forEach(button => {
    button.onclick = () => beginLevel(Number(button.dataset.level));
  });
  sunGrid.innerHTML = [sunMeadow, coldStream, echoCave, hiddenForest, regretValley].map(level => stageCard(level, recommended)).join('');
  sunGrid.querySelectorAll('button').forEach(button => {
    button.onclick = () => beginLevel(Number(button.dataset.level));
  });
  valleyGrid.innerHTML = [tearValley, heartForest, fearLake, understandingCave, peaceForest].map(level => stageCard(level, recommended)).join('');
  valleyGrid.querySelectorAll('button').forEach(button => {
    button.onclick = () => beginLevel(Number(button.dataset.level));
  });
  fruitGrid.innerHTML = [fruitLevel, bellLevel, quietCave, secretTrees, angerLake].map(level => stageCard(level, recommended)).join('');
  fruitGrid.querySelectorAll('button').forEach(button => {
    button.onclick = () => beginLevel(Number(button.dataset.level));
  });
};

if (save.stars[65] && save.unlocked < lakeLevel.id) {
  save.unlocked = lakeLevel.id;
  persist();
}
if (save.stars[66] && save.unlocked < caveLevel.id) {
  save.unlocked = caveLevel.id;
  persist();
}
if (save.stars[67] && save.unlocked < hopeLevel.id) {
  save.unlocked = hopeLevel.id;
  persist();
}
if (save.stars[68] && save.unlocked < meadowLevel.id) {
  save.unlocked = meadowLevel.id;
  persist();
}
if (save.stars[69] && save.unlocked < riverLevel.id) {
  save.unlocked = riverLevel.id;
  persist();
}
if (save.stars[70] && save.unlocked < fruitLevel.id) {
  save.unlocked = fruitLevel.id;
  persist();
}
if (save.stars[71] && save.unlocked < bellLevel.id) {
  save.unlocked = bellLevel.id;
  persist();
}
if (save.stars[72] && save.unlocked < quietCave.id) {
  save.unlocked = quietCave.id;
  persist();
}
if (save.stars[73] && save.unlocked < secretTrees.id) {
  save.unlocked = secretTrees.id;
  persist();
}
if (save.stars[74] && save.unlocked < angerLake.id) {
  save.unlocked = angerLake.id;
  persist();
}
if (save.stars[75] && save.unlocked < tearValley.id) {
  save.unlocked = tearValley.id;
  persist();
}
if (save.stars[76] && save.unlocked < heartForest.id) {
  save.unlocked = heartForest.id;
  persist();
}
if (save.stars[77] && save.unlocked < fearLake.id) {
  save.unlocked = fearLake.id;
  persist();
}
if (save.stars[78] && save.unlocked < understandingCave.id) {
  save.unlocked = understandingCave.id;
  persist();
}
if (save.stars[79] && save.unlocked < peaceForest.id) {
  save.unlocked = peaceForest.id;
  persist();
}
if (save.stars[80] && save.unlocked < sunMeadow.id) {
  save.unlocked = sunMeadow.id;
  persist();
}
if (save.stars[81] && save.unlocked < coldStream.id) {
  save.unlocked = coldStream.id;
  persist();
}
if (save.stars[82] && save.unlocked < echoCave.id) {
  save.unlocked = echoCave.id;
  persist();
}
if (save.stars[83] && save.unlocked < hiddenForest.id) {
  save.unlocked = hiddenForest.id;
  persist();
}
if (save.stars[84] && save.unlocked < regretValley.id) {
  save.unlocked = regretValley.id;
  persist();
}
if (save.stars[85] && save.unlocked < questionStream.id) {
  save.unlocked = questionStream.id;
  persist();
}
if (save.stars[86] && save.unlocked < wisdomCave.id) {
  save.unlocked = wisdomCave.id;
  persist();
}
if (save.stars[87] && save.unlocked < energyForest.id) {
  save.unlocked = energyForest.id;
  persist();
}
if (save.stars[88] && save.unlocked < lanternLake.id) {
  save.unlocked = lanternLake.id;
  persist();
}
if (save.stars[89] && save.unlocked < sleepyForest.id) {
  save.unlocked = sleepyForest.id;
  persist();
}
if (save.stars[90] && save.unlocked < excitedValley.id) {
  save.unlocked = excitedValley.id;
  persist();
}
if (save.stars[91] && save.unlocked < peaceStream.id) {
  save.unlocked = peaceStream.id;
  persist();
}
if (save.stars[92] && save.unlocked < fearCave.id) {
  save.unlocked = fearCave.id;
  persist();
}
if (save.stars[93] && save.unlocked < sadnessForest.id) {
  save.unlocked = sadnessForest.id;
  persist();
}
if (save.stars[94] && save.unlocked < loveLake.id) {
  save.unlocked = loveLake.id;
  persist();
}
if (save.stars[95] && save.unlocked < resolveForest.id) {
  save.unlocked = resolveForest.id;
  persist();
}
if (save.stars[96] && save.unlocked < despairValley.id) {
  save.unlocked = despairValley.id;
  persist();
}
if (save.stars[97] && save.unlocked < victoryStream.id) {
  save.unlocked = victoryStream.id;
  persist();
}
if (save.stars[98] && save.unlocked < castleGate.id) {
  save.unlocked = castleGate.id;
  persist();
}
if (save.stars[99] && save.unlocked < castleFinale.id) {
  save.unlocked = castleFinale.id;
  persist();
}
document.documentElement.dataset.worldMapsReady = 'true';
