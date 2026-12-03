import {schools, setupSchool} from './schools.js?v=2';
import {checkedPreview} from './wording.js';
const get = id => document.getElementById(id);
setupSchool(get('school'), get('logo'));
const notes = get('story');
const checkbox = get('ai');
let generation = 0;
let worker;
let session;
let timer;

function clearPreview() {
  generation++;
  clearTimeout(timer);
  worker?.terminate();
  worker = undefined;
  session?.destroy();
  session = undefined;
  get('result').hidden = get('retry').hidden = true;
  get('suggestion').value = '';
}

function showResult(text) {
  const {text:suggestion, limited} = checkedPreview(notes.value, text);
  if (!suggestion) { showFailure(); return; }
  get('suggestion').value = suggestion;
  get('result').hidden = false;
  get('feedback').textContent = limited ? 'Light edit of your original. The AI rewrite changed details, so it was discarded.' : 'Check the facts and edit the preview. Choose “Use this wording” to put it in your story.';
}

function showFailure(reason) {
  get('feedback').textContent = 'The AI preview could not load on this device. Retry when connected, or continue with your own draft.';
  if (reason) get('feedback').textContent += ' Details: ' + reason;
  get('retry').hidden = false;
}

async function preview() {
  clearPreview();
  const current = generation;
  const source = notes.value.trim();
  if (!checkbox.checked) return;
  if (!source) { get('feedback').textContent = 'Enter your rough draft above to see a preview.'; return; }
  get('feedback').textContent = 'Preparing your on-device AI preview…';
  if (window.Rewriter) {
    try {
      const local = await Rewriter.create({outputLanguage:'en', format:'plain-text'});
      if (current !== generation) { local.destroy(); return; }
      session = local;
      const text = await local.rewrite(source, {context:'Copyedit only. Keep the writer’s point of view and every time, date, name, program, event and outcome. Do not add opinions or generalize.'});
      if (current === generation) { local.destroy(); session = undefined; showResult(text); }
      return;
    } catch {
      if (current !== generation) return;
      session?.destroy(); session = undefined;
    }
  }
  try {
    worker = new Worker(new URL('./preview-worker.js?v=5', import.meta.url), {type:'module'});
    worker.onmessage = ({data}) => {
      if (current !== generation) return;
      if (data.status) { get('feedback').textContent = data.status; return; }
      worker.terminate(); worker = undefined;
      if (data.error) showFailure(data.error); else showResult(data.text);
    };
    worker.onerror = event => { if (current === generation) { worker?.terminate(); worker = undefined; showFailure(event.message); } };
    worker.postMessage(source);
  } catch { showFailure(); }
}

checkbox.onchange = () => {
  get('ai-panel').hidden = !checkbox.checked;
  if (checkbox.checked) preview(); else clearPreview();
};
notes.addEventListener('input', () => {
  if (!checkbox.checked) return;
  clearPreview();
  get('feedback').textContent = 'The preview will update when you pause typing.';
  timer = setTimeout(preview, 1200);
});
get('retry').onclick = preview;
get('use').onclick = () => {
  const value = get('suggestion').value.trim();
  if (!value || value.length > notes.maxLength) {
    get('feedback').textContent = 'Keep the suggested story between 1 and 6,000 characters.';
    return;
  }
  notes.value = value;
  checkbox.checked = false; checkbox.onchange(); notes.focus();
};
get('draft').onsubmit = event => {
  event.preventDefault();
  const text = ['School: '+schools[get('school').value], 'Director / Teacher: '+get('name').value.trim(), 'Headline: '+get('headline').value.trim(), 'Story:\n'+get('story').value.trim(), 'Photo captions and credits:\n'+get('captions').value.trim()].join('\n\n');
  const url = new URL('https://docs.google.com/forms/d/e/1FAIpQLSdAnZ3Bn0hgjLaVFvYe0liGK6SLJhpUmQbmZSh0ja2BM9WRJQ/viewform');
  url.searchParams.set('usp','pp_url');
  url.searchParams.set('entry.1058892976',text);
  location.assign(url);
};
