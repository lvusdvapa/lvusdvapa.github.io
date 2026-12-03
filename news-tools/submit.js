import {schools, setupSchool} from './schools.js';
const get = id => document.getElementById(id);
setupSchool(get('school'), get('logo'));
const guidance = 'Edit the following director-provided notes into a concise arts news story for district families. Preserve facts. Do not invent names, quotes, awards, dates, or details. Use school or ensemble names in place of student identifiers.';
get('copy').onclick = async () => {
  const prompt = guidance + '\n\n' + get('story').value;
  get('prompt').value = prompt;
  get('prompt').hidden = false;
  try { await navigator.clipboard.writeText(prompt); get('feedback').textContent = 'Prompt copied. Paste it into Gemini when ready.'; }
  catch { get('prompt').select(); get('feedback').textContent = 'Select and copy the prompt above.'; }
};
if ('Rewriter' in window) {
  Rewriter.availability({outputLanguage:'en'}).then(state => { get('rewrite').hidden = state === 'unavailable'; }).catch(() => {});
}
get('rewrite').onclick = async () => {
  if (!get('story').value.trim()) { get('feedback').textContent = 'Enter a few story details first.'; return; }
  get('rewrite').disabled = true;
  get('use').hidden = get('suggestion').hidden = true;
  get('feedback').textContent = 'Preparing a wording suggestion…';
  let session;
  try {
    session = await Rewriter.create({outputLanguage:'en',format:'plain-text'});
    get('suggestion').textContent = await session.rewrite(get('story').value,{context:guidance});
    get('use').hidden = get('suggestion').hidden = false;
    get('feedback').textContent = 'Review the suggestion below.';
  } catch { get('feedback').textContent = 'On-device editing is unavailable. You can use the editing prompt with Gemini.'; }
  finally { session?.destroy(); get('rewrite').disabled = false; }
};
get('use').onclick = () => { get('story').value = get('suggestion').textContent; get('story').focus(); };
get('draft').onsubmit = event => {
  event.preventDefault();
  const text = ['School: '+schools[get('school').value], 'Director: '+get('name').value.trim(), 'Headline: '+get('headline').value.trim(), 'Story:\n'+get('story').value.trim(), 'Photo captions and credits:\n'+get('captions').value.trim()].join('\n\n');
  const url = new URL('https://docs.google.com/forms/d/e/1FAIpQLSdAnZ3Bn0hgjLaVFvYe0liGK6SLJhpUmQbmZSh0ja2BM9WRJQ/viewform');
  url.searchParams.set('usp','pp_url');
  url.searchParams.set('entry.1058892976',text);
  location.assign(url);
};
