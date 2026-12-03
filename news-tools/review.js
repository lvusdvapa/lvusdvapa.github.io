import {schools, setupSchool} from './schools.js';
const get = id => document.getElementById(id);
setupSchool(get('school'), get('logo'));
let downloadUrl;
let storyId;
let approvalTime;
let previews = [];
function invalidate() {
  get('publish').hidden = true;
  get('status').textContent = '';
  if (downloadUrl) URL.revokeObjectURL(downloadUrl);
  downloadUrl = undefined;
}
get('review').addEventListener('input', event => {
  invalidate();
  if (event.target !== get('confirmed')) get('confirmed').checked = false;
});
get('import').onclick = () => {
  const value = get('original').value.trim().replaceAll('\r\n','\n');
  const fields = /^School: ([^\n]+)\n\n(?:Director|Director \/ Teacher): [^\n]*\n\nHeadline: ([^\n]*)\n\nStory:\n([\s\S]+?)\n\nPhoto captions and credits:\n?([\s\S]*)$/.exec(value);
  const slug = fields && Object.keys(schools).find(key => schools[key] === fields[1]);
  if (!slug) { get('import-status').textContent = 'Paste the complete story response, starting with School, or fill the editor manually.'; return; }
  invalidate(); get('review').reset(); previews.forEach(URL.revokeObjectURL); previews=[]; get('images').replaceChildren(); storyId=approvalTime=undefined;
  get('school').value = slug; get('school').dispatchEvent(new Event('change'));
  get('headline').value = fields[2]; get('story').value = fields[3];
  get('import-status').textContent = fields[4] ? 'Director’s caption notes: '+fields[4] : 'Story imported. Review the wording and write a homepage preview.';
};
get('photos').onchange = () => {
  const files = [...get('photos').files];
  const invalid = files.length > 5 || files.some(f => f.size>10*1024*1024 || !['image/jpeg','image/png','image/webp'].includes(f.type));
  get('photos').setCustomValidity(invalid ? 'Use up to five JPG, PNG, or WebP photos, up to 10 MB each.' : '');
  previews.forEach(URL.revokeObjectURL); previews=[];
  get('images').replaceChildren();
  if (invalid) { get('photos').reportValidity(); return; }
  files.forEach((file,i) => {
    const box=document.createElement('figure'), img=new Image(), label=document.createElement('label'), caption=document.createElement('input');
    const url=URL.createObjectURL(file); previews.push(url); img.src=url; img.alt=file.name;
    caption.required=true; caption.maxLength=240; caption.id='caption-'+i;
    label.htmlFor=caption.id; label.textContent='Caption and credit for '+file.name;
    box.append(img,label,caption); get('images').append(box);
  });
};
async function approvedPhoto(file,i) {
  const bitmap=await createImageBitmap(file);
  const scale=Math.min(1,1280/Math.max(bitmap.width,bitmap.height));
  const canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.round(bitmap.width*scale)); canvas.height=Math.max(1,Math.round(bitmap.height*scale));
  const ctx=canvas.getContext('2d'); ctx.fillStyle='#fff'; ctx.fillRect(0,0,canvas.width,canvas.height); ctx.drawImage(bitmap,0,0,canvas.width,canvas.height); bitmap.close();
  return {src:canvas.toDataURL('image/jpeg',0.8),caption:get('caption-'+i).value.trim()};
}
get('review').onsubmit = async event => {
  event.preventDefault(); invalidate();
  const editor=get('review');
  if ([get('headline'),get('teaser'),get('story'),...get('images').querySelectorAll('input')].some(el=>!el.value.trim())) {
    get('status').textContent='Add text to each required field.'; return;
  }
  editor.inert=true;
  try {
    const photos=[];
    for (const [i,file] of Array.from(get('photos').files).entries()) photos.push(await approvedPhoto(file,i));
    storyId ??= 'story-'+crypto.randomUUID();
    approvalTime ??= new Date().toISOString();
    const data={layout:null,story_id:storyId,approved_at:approvalTime,headline:get('headline').value.trim(),
      teaser:get('teaser').value.trim(),school:schools[get('school').value],logo:get('school').value,
      paragraphs:get('story').value.trim().split(/\n\s*\n/),photo_count:photos.length,permalink:'/news-media/'+storyId+'.json'};
    const header=Object.entries(data).map(([key,v])=>key+': '+JSON.stringify(v)).join('\n');
    const media=JSON.stringify(photos).replaceAll('{%', '\\u007b%').replaceAll('{{','\\u007b{');
    const blob=new Blob(['---\n'+header+'\n---\n'+media+'\n'],{type:'text/plain'});
    downloadUrl=URL.createObjectURL(blob); get('download').href=downloadUrl; get('download').download=storyId+'.json';
    get('publish').hidden=false; get('status').textContent='Approved file ready. Complete the publication step below.'; get('publish').scrollIntoView();
  } catch {get('status').textContent='Could not prepare the story. Check that each photo opens and try again.';}
  finally {editor.inert=false;}
};
