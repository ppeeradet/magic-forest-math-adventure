import {challenges, chapters} from './data/math-trail.js?v=2';

const progressKey = 'magicForestMathTrailV1';
let completed = 0;
try {
  const stored = Number(localStorage.getItem(progressKey));
  if (Number.isInteger(stored) && stored >= 0 && stored <= challenges.length) completed = stored;
} catch {}

function renderTrail(index, returnToHome) {
  const isComplete = index === challenges.length;
  const chapter = chapters.find(({start, end}) => index >= start && index < end);
  const [title, prompt, answer, distractors, solution] = challenges[index] ?? [];
  const choices = distractors ? [...distractors] : [];
  if (distractors) choices.splice(index % 4, 0, answer);
  app.innerHTML = `<section class="play">${topbar(true)}
    <div class="play-area"><article class="mission">
      <div class="eyebrow">เส้นทางคณิตท้าทาย · ${completed}/${challenges.length} ข้อ</div>
      <h1 id="trail-title" tabindex="-1">${isComplete ? 'ผ่านเส้นทางคณิตท้าทายแล้ว!' : title}</h1>
      ${isComplete ? '<button type="button" class="primary" id="trail-replay">เล่นซ้ำตั้งแต่ข้อแรก</button>' : `
        <p class="story">${chapter.title} · ข้อ ${index + 1}</p>
        <p class="prompt">${prompt}</p>
        ${distractors ? `<div class="puzzle" role="group" aria-label="ตัวเลือกคำตอบ">
          ${choices.map(value => `<button type="button" class="choice" data-trail-answer="${value}">${value}</button>`).join('')}
        </div>` : `<form class="puzzle" id="trail-answer-form">
          <label class="name-field" for="trail-number">พิมพ์คำตอบเป็นตัวเลข
            <input id="trail-number" inputmode="decimal" autocomplete="off" required>
          </label>
          <button type="submit" class="choice" id="trail-submit">ตรวจคำตอบ</button>
        </form>`}
        <div class="feedback" id="trail-feedback" role="status"></div>
        <button type="button" class="primary" id="trail-next" hidden>ข้อต่อไป</button>`}
    </article></div></section>`;
  common(returnToHome);
  app.querySelector('#trail-title').focus();
  if (isComplete) {
    app.querySelector('#trail-replay').onclick = () => renderTrail(0, returnToHome);
    return;
  }
  const buttons = app.querySelectorAll('[data-trail-answer]');
  const form = app.querySelector('#trail-answer-form');
  const feedback = app.querySelector('#trail-feedback');
  const next = app.querySelector('#trail-next');
  next.onclick = () => renderTrail(index + 1, returnToHome);
  function checkAnswer(value) {
    if (value !== String(answer)) {
      feedback.textContent = 'ลองอีกครั้ง อ่านโจทย์แล้วดูว่าต้องหาอะไร';
      return;
    }
    completed = Math.max(completed, index + 1);
    feedback.textContent = `ถูกต้อง! ${solution}`;
    try {
      localStorage.setItem(progressKey, String(completed));
    } catch {
      feedback.textContent += ' เบราว์เซอร์บันทึกความคืบหน้าไม่ได้ในรอบนี้';
    }
    buttons.forEach(choice => { choice.disabled = true; });
    if (form) {
      form.querySelector('input').disabled = true;
      form.querySelector('button').disabled = true;
    }
    next.hidden = false;
    next.focus();
  }
  buttons.forEach(button => {
    button.onclick = () => checkAnswer(button.dataset.trailAnswer);
  });
  if (form) form.onsubmit = event => {
    event.preventDefault();
    const input = form.querySelector('input').value.trim().replace(/[๐-๙]/g, digit => String('๐๑๒๓๔๕๖๗๘๙'.indexOf(digit)));
    checkAnswer(/^[0-9]+(?:\.[0-9]+)?$/.test(input) ? String(Number(input)) : '');
  };
}

document.addEventListener('click', event => {
  if (event.target.closest('#mathTrailBtn')) renderTrail(completed, home);
});
document.documentElement.dataset.mathTrailReady = 'true';
