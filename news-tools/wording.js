const months = ['January','February','March','April','May','June','July','August','September','October','November','December'];

// Format common date/time notations without changing the subject, event, or outcome.
export function lightEdit(text) {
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
function signature(text) {
  return (lightEdit(text).normalize('NFKC').replace(/[’‘]/g,"'").toLowerCase()
    .match(/[\p{L}\p{N}]+(?:['-][\p{L}\p{N}]+)*/gu)||[]).filter(w=>!['a','an','the'].includes(w)).join(' ');
}
export function checkedPreview(source,candidate) {
  const fallback=lightEdit(source);
  const edited=lightEdit(candidate||'');
  if(!edited || signature(source)!==signature(edited))return {text:fallback,limited:true};
  return {text:edited,limited:false};
}
