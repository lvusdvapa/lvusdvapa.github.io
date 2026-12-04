// This workbook contains only publication copies. The staff app reads the private intake separately.
const feedId = '10Nz38doUkalwJ4E6QR89Hz-wkArqjM2hyVulugxPkiE';
let requestNumber = 0;
function readApproved(sheet, query) {
  return new Promise((resolve, reject) => {
    const callback = 'lvusdApprovedNews' + (++requestNumber);
    const url = new URL('https://docs.google.com/spreadsheets/d/' + feedId + '/gviz/tq');
    url.search = new URLSearchParams({sheet,headers:'1',tq:query,tqx:'out:json;responseHandler:'+callback}).toString();
    const tag = document.createElement('script');
    function finish() { clearTimeout(timer); tag.remove(); delete window[callback]; }
    const timer = setTimeout(() => { finish(); reject(Error('Feed timed out')); },20000);
    window[callback] = result => {
      finish();
      if (result.status !== 'ok' || !result.table) { reject(Error('Feed unavailable')); return; }
      resolve(result.table.rows.map(row => row.c.map(cell => cell ? String(cell.f ?? cell.v ?? '') : '')));
    };
    tag.onerror = () => {finish();reject(Error('Feed unavailable'));};
    tag.src=url.href; document.head.append(tag);
  });
}
function element(tag, cls, text) {
  const el=document.createElement(tag); if(cls)el.className=cls;if(text)el.textContent=text;return el;
}
async function photos(key,box) {
  try {
    const rows=await readApproved('Photos',"select B,C,D,E where A = '"+key+"'");
    const groups=new Map();
    for(const [index,part,chunk,caption] of rows) {
      if(!groups.has(index))groups.set(index,{chunks:[],caption:''});
      const group=groups.get(index);group.chunks[Number(part)]=chunk.slice(1);if(caption)group.caption=caption;
    }
    for(const group of groups.values()){
      const fig=element('figure'),img=new Image();img.alt=group.caption;
      img.src='data:image/jpeg;base64,'+group.chunks.join('');
      fig.append(img,element('figcaption','',group.caption));box.append(fig);
    }
  } catch {
    const retry=element('button','','Load story photos');retry.onclick=()=>{retry.remove();photos(key,box);};box.append(retry);
  }
}
function storyUrl(key) {
  return 'arts-news.html?story=' + encodeURIComponent(key);
}
function makeCard([key,,school,logo,title,teaser,,,cardTitle]) {
  const card=element('a','pc-newsitem');card.href=storyUrl(key);
  const thumb=element('span','pc-newsthumb');thumb.style.backgroundImage="url('assets/news/"+logo+".webp')";
  const body=element('span','pc-newsbody');body.append(element('span','pc-newsdate',school),element('span','pc-newstitle',cardTitle||title),element('span','pc-newsblurb',teaser));card.append(thumb,body);return card;
}
function makeStory([key,,school,logo,title,,body,count,,formatted]) {
  const article=element('article');article.id=key;
  const heading=element('h2','',title);heading.id=key+'-title';article.setAttribute('aria-labelledby',heading.id);
  const mark=element('div','school'),img=new Image(64,64);img.alt='';img.src='assets/news/'+logo+'.webp';mark.append(img,school);article.append(mark,heading);
  if(formatted){
    const parsed=new DOMParser().parseFromString(formatted,'text/html');
    function copy(node){
      if(node.nodeType===3)return document.createTextNode(node.textContent);
      const dest=['P','H3','EM'].includes(node.nodeName)?document.createElement(node.nodeName.toLowerCase()):document.createDocumentFragment();
      for(const child of node.childNodes)dest.append(copy(child));
      return dest;
    }
    article.append(copy(parsed.body));
  } else for(const part of body.split(/\n\s*\n/))article.append(element('p','',part));
  if(Number(count)>0){
    const box=element('div','news-photos');article.append(box);
    if('IntersectionObserver' in window){const observer=new IntersectionObserver(entries=>{if(entries.some(x=>x.isIntersecting)){observer.disconnect();photos(key,box);}},{rootMargin:'450px'});observer.observe(box);}
    else photos(key,box);
  }
  const top=element('a','','All arts news ↑');top.href='arts-news.html#top';article.append(top);return article;
}
async function refresh(){
  const cards=document.querySelector('.pc-artsright .pc-news'), nav=document.querySelector('nav[aria-label="Jump to a story"]');
  if(!cards&&!nav)return;
  const rows=(await readApproved('Published','select A,B,C,D,E,F,G,H,I,J'))
    .filter(row=>/^(?:news-[a-f0-9]{32}|discover-the-stage|calabasas-arts|wright-all-state)$/.test(row[0])&&/^[a-z-]+$/.test(row[3]))
    .sort((a,b)=>b[1].localeCompare(a[1]));
  if(cards&&rows.length){
    cards.replaceChildren(...rows.slice(0,3).map(makeCard));
  }
  if(nav&&rows.length){
    for(const row of rows){
      const link=element('a','',row[8]||row[4]);
      link.href=storyUrl(row[0]);
      nav.append(link);
    }
    const requested=new URLSearchParams(location.search).get('story') || location.hash.slice(1);
    const selected=rows.find(row=>row[0]===requested);
    const articles=document.createDocumentFragment();
    const orderedRows=selected ? [selected,...rows.filter(row=>row!==selected)] : rows;
    for(const row of orderedRows) articles.append(makeStory(row));
    nav.after(articles);
    if(selected){
      if(!new URLSearchParams(location.search).has('story')) history.replaceState(null,'',storyUrl(selected[0]));
      document.title=selected[4]+' | LVUSD Arts News';
      document.getElementById(selected[0]).scrollIntoView();
    }
  }
  (cards||nav).dataset.approvedFeed='ready';
}
refresh().catch(()=>{const nav=document.querySelector('nav[aria-label="Jump to a story"]');if(nav){const retry=element('button','','Reload recent stories');retry.onclick=()=>location.reload();nav.after(retry);}});
