import {schools, setupSchool} from './schools.js?v=2';
const get = id => document.getElementById(id);
setupSchool(get('school'), get('logo'));
get('draft').onsubmit = event => {
  event.preventDefault();
  const text = ['School: '+schools[get('school').value], 'Director / Teacher: '+get('name').value.trim(), 'Headline: '+get('headline').value.trim(), 'Story:\n'+get('story').value.trim(), 'Photo captions and credits:\n'+get('captions').value.trim()].join('\n\n');
  const url = new URL('https://docs.google.com/forms/d/e/1FAIpQLSdAnZ3Bn0hgjLaVFvYe0liGK6SLJhpUmQbmZSh0ja2BM9WRJQ/viewform');
  url.searchParams.set('usp','pp_url');
  url.searchParams.set('entry.1058892976',text);
  location.assign(url);
};
