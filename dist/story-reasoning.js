import {reasoningByLevel} from './data/story-reasoning.js';

const finishStoryLevel = finish;
finish = (level, tries) => {
  const reasoning = reasoningByLevel.get(level.id);
  if (!reasoning) {
    finishStoryLevel(level, tries);
    return;
  }

  const puzzle = document.querySelector('#puzzle');
  const feedback = document.querySelector('#feedback');
  if (puzzle.querySelector('.story-reasoning')) return;
  feedback.textContent = '';
  puzzle.innerHTML = `
    <section class="story-reasoning" aria-labelledby="reasoning-title">
      <h2 id="reasoning-title" tabindex="-1">ใช้คำตอบช่วยทีม</h2>
      <p class="prompt">${reasoning.prompt}</p>
      <div class="puzzle" role="group" aria-label="ตัวเลือกโจทย์ตีความ">
        ${reasoning.choices.map(choice => `<button type="button" class="choice" data-reasoning-answer="${choice}">${choice}</button>`).join('')}
      </div>
      <p id="reasoning-feedback" role="status"></p>
      <button type="button" class="primary" id="reasoning-finish" hidden>รับรางวัลและไปต่อ</button>
    </section>`;
  puzzle.querySelector('#reasoning-title').focus();
  const answers = puzzle.querySelectorAll('[data-reasoning-answer]');
  const result = puzzle.querySelector('#reasoning-feedback');
  const next = puzzle.querySelector('#reasoning-finish');
  let attempts = tries;
  answers.forEach(button => {
    button.onclick = () => {
      if (Number(button.dataset.reasoningAnswer) !== reasoning.answer) {
        attempts++;
        result.textContent = 'ลองอีกครั้ง แยกสิ่งที่โจทย์บอกออกจากสิ่งที่โจทย์ถาม แล้วคิดทีละขั้น';
        return;
      }
      result.textContent = `ถูกต้อง! ${reasoning.solution}`;
      answers.forEach(choice => { choice.disabled = true; });
      next.hidden = false;
      next.focus();
    };
  });
  next.onclick = () => {
    next.disabled = true;
    finishStoryLevel(level, attempts);
  };
};
document.documentElement.dataset.storyReasoningReady = 'true';
