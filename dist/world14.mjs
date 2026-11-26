import { mountLakeEnergy } from './data/lake-energy-view.mjs';

const lakeLevel = LEVELS.find(level => level.id === 66);
const previousPlay = play;
play = id => {
  previousPlay(id);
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
  grid.innerHTML = stageCard(lakeLevel, nextAdventure()?.id);
  grid.querySelector('button').onclick = () => beginLevel(lakeLevel.id);
};

if (save.stars[65] && save.unlocked < lakeLevel.id) {
  save.unlocked = lakeLevel.id;
  persist();
}
