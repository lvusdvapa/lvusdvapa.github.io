const months = ['January','February','March','April','May','June','July','August','September','October','November','December'];

// Format common date/time notations without changing the subject, event, or outcome.
function formatDetails(text) {
  return text.trim()
    .replace(/\b(1[0-2]|0?[1-9])(:[0-5]\d)?\s*([ap])\.?m\b\.?/gi,
      (_,h,min,period) => h+(min||'')+' '+period.toLowerCase()+'.m.')
    .replace(/(?<![\d/])(\d{1,2})\/(\d{1,2})\/(\d{4}|\d{2})(?![\d/])/g,
      (original,m,d,y) => {
        if(y.length===2 && Number(y)>39) return original;
        const year=y.length===2?2000+Number(y):Number(y);
        if(+m<1 || +m>12 || +d<1 || +d>new Date(Date.UTC(year,+m,0)).getUTCDate()) return original;
        return months[+m-1]+' '+Number(d)+', '+year;
      }).replace(/[ \t]+/g,' ');
}
const concisePhrases = [
  [/\bin order to\b/gi, 'to'],
  [/\bdue to the fact that\b/gi, 'because'],
  [/\bfor the purpose of\b/gi, 'for'],
  [/\bduring the course of\b/gi, 'during'],
  [/\bat the present time\b/gi, 'now'],
  [/\bin attendance at\b/gi, 'at'],
  [/\b(took part|participated) in\b/gi, 'participated in'],
  [/\bhad the opportunity to\b(?= perform(?:\s|[.,!]))/gi, 'had the chance to'],
  [/\bgave a performance of\b/gi, 'performed'],
  [/\bwere in attendance\b/gi, 'attended']
];
const monthName = months.join('|');
const date = '(?:'+monthName+')\\s+\\d{1,2},\\s+\\d{4}';
const time = '\\d{1,2}(?::\\d{2})?\\s+[ap]\\.m\\.';
const leadTime = new RegExp('^(at '+time+'(?: on '+date+')?|on '+date+'(?: at '+time+')?),\\s+(we|they|our|the)\\b([^;!?]+?)([.!]?)$','i');

function sentences(text) {
  // Keep a clock abbreviation together with its date or following clause.
  const protectedText = text.replace(/\b([ap])\.m\.(?=\s+(?:on|at|in|with|and)\b|,)/gi,'$1\uE000m\uE000');
  const parts = typeof Intl.Segmenter === 'function'
    ? [...new Intl.Segmenter('en',{granularity:'sentence'}).segment(protectedText)].map(part=>part.segment)
    : [protectedText];
  return parts.map(part=>part.replaceAll('\uE000','.').trim()).filter(Boolean);
}

function copyedit(sentence) {
  // Keep quoted language intact.
  if (/["“”]/.test(sentence)) return sentence;
  let text = formatDetails(sentence);
  for (const [pattern,replacement] of concisePhrases) text=text.replace(pattern,replacement);
  const timed = text.match(leadTime);
  if (timed && !/[,;]|[.!?]\s/.test(timed[3])) {
    const [,when,subject,predicate,ending]=timed;
    const end=ending==='!'?'!':when.endsWith('.')?'':'.';
    text=subject+' '+predicate.trim()+' '+when[0].toLowerCase()+when.slice(1)+end;
  }
  return text.replace(/^\p{Ll}/u,c=>c.toUpperCase()).replace(/\s+([,;!?])/g,'$1');
}

function contentWords(text) {
  // Compare clauses in order, keeping subjects, results, numbers, and negations.
  // Permit ordinary equivalents while checking individual sentences independently.
  return copyedit(text).toLowerCase().replaceAll('’',"'")
    .replace(/\bwe're\b/g,'we are').replace(/\bthey're\b/g,'they are')
    .replace(/\bdidn't\b/g,'did not').replace(/\bcouldn't\b/g,'could not')
    .replace(/\bperformed a concert\b|\bgave a concert\b/g,'played a concert')
    .replace(/\bstudents' families\b/g,'families of students')
    .replace(/\bmembers of the audience\b/g,'audience members')
    .replace(/\b(?:began|started)\b/g,'began')
    .replace(/\b(?:received|earned|won) an award\b/g,'received an award')
    .match(/[\p{L}\p{N}]+(?:['-][\p{L}\p{N}]+)*/gu)?.filter(w=>!['a','an','the'].includes(w)).join(' ') || '';
}

export function checkedPreview(source,candidate='') {
  const originals=source.trim().split(/\n\s*\n/);
  const candidates=candidate.trim().split(/\n\s*\n/);
  let usedAI=false;
  const paragraphs=originals.map((paragraph,i)=>{
    const raw=sentences(paragraph);
    const suggested=candidates.length===originals.length?sentences(candidates[i]):[];
    return raw.map((sentence,j)=>{
      const refined=copyedit(sentence);
      const pick=suggested.length===raw.length?copyedit(suggested[j]):'';
      if(pick && !/["“”]/.test(sentence) && contentWords(refined)===contentWords(pick)){
        usedAI ||= refined!==pick;
        return pick;
      }
      return refined;
    }).join(' ');
  });
  return {text:paragraphs.join('\n\n'),usedAI};
}
