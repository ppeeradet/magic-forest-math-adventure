import { mountLakeEnergy } from './data/lake-energy-view.js';

const lakeLevel = LEVELS.find(level => level.id === 66);
const caveLevel = LEVELS.find(level => level.id === 67);

function mountCaveEnergy(panel, level) {
  let step = 0;
  let remaining = level.start;
  panel.innerHTML = '<p role="status" aria-atomic="true"></p><div class="garden-actions"><button type="button" class="primary" style="min-height:44px"></button><button type="button" class="secondary" style="min-height:44px">เริ่มใหม่ ↻</button></div>';
  const status = panel.querySelector('[role="status"]');
  const [advance, reset] = panel.querySelectorAll('button');
  function render(equation = '') {
    status.textContent = `${equation ? equation + ' · ' : ''}พลังเหลือ ${remaining} หน่วย`;
    advance.textContent = step === level.parts.length ? 'เปิดทางออกจากถ้ำ' : `ลบ ${level.parts[step]} หน่วย`;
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
    render(`${before} − ${amount} = ${remaining}`);
  };
  reset.onclick = () => {
    step = 0;
    remaining = level.start;
    render();
    advance.focus();
  };
  render();
}
const previousPlay = play;
play = id => {
  previousPlay(id);
  if (id === caveLevel.id) mountCaveEnergy(document.querySelector('#puzzle'), caveLevel);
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
  grid.innerHTML = [lakeLevel, caveLevel].map(level => stageCard(level, recommended)).join('');
  grid.querySelectorAll('button').forEach(button => {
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
