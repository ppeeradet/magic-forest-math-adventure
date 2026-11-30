import { lakeEnergy, lakeEnergyAt } from './lake-energy.js';

// Mount inside the game's puzzle panel. The caller owns rewards and saving.
export function mountLakeEnergy(panel, onComplete, variant) {
  let step = 0;
  let completed = false;
  const actions = variant?.actions ?? [
    'โอนพลังความมืด 1 หน่วย',
    'รวมพลังทั้งสองกลุ่ม',
    'เปิดทางข้ามทะเลสาบ',
  ];
  panel.innerHTML = `
    <p role="status" aria-atomic="true"></p>
    <div style="display:flex;flex-wrap:wrap;gap:.75rem">
      <button type="button" class="primary" style="min-height:44px;max-width:100%"></button>
      <button type="button" class="secondary" style="min-height:44px;max-width:100%">เริ่มใหม่ ↻</button>
    </div>`;
  const status = panel.querySelector('[role="status"]');
  const [advance, reset] = panel.querySelectorAll('button');
  function render() {
    const { silence, darkness, combined } = lakeEnergyAt(step);
    status.textContent = variant ? variant.status[step] : combined === null
      ? `พลังความเงียบ ${silence} หน่วย · พลังความมืด ${darkness} หน่วย`
      : `${lakeEnergy.silence} + ${lakeEnergy.darkness} = ${silence} + ${darkness} = ${combined} หน่วย`;
    advance.textContent = actions[step];
  }
  advance.addEventListener('click', () => {
    if (completed) return;
    if (step === 2) {
      completed = true;
      advance.disabled = true;
      reset.disabled = true;
      onComplete(variant?.total ?? lakeEnergyAt(step).combined);
      return;
    }
    step += 1;
    render();
  });
  reset.addEventListener('click', () => {
    if (completed) return;
    step = 0;
    render();
    advance.focus();
  });
  render();
}
