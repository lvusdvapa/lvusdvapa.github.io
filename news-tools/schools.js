export const schools = {
  agoura: 'Agoura High School', calabasas: 'Calabasas High School',
  stelle: 'A.C. Stelle Middle School', wright: 'A.E. Wright Middle School', lindero: 'Lindero Canyon Middle School',
  'bay-laurel': 'Bay Laurel Elementary School', chaparral: 'Chaparral Elementary School',
  'lupin-hill': 'Lupin Hill Elementary School', mariposa: 'Mariposa School of Global Education',
  'round-meadow': 'Round Meadow Elementary School', sumac: 'Sumac Elementary School',
  'white-oak': 'White Oak Elementary School', willow: 'Willow Elementary School',
  'yerba-buena': 'Yerba Buena Elementary School', buttercup: 'Buttercup Preschool',
  independent: 'LVUSD @ Home Virtual Learning Academy'
};
export function setupSchool(select, image) {
  for (const [slug, name] of Object.entries(schools)) select.add(new Option(name, slug));
  function refresh() {
    image.hidden = !select.value;
    if (select.value) image.src = 'assets/news/' + select.value + '.webp';
    else image.removeAttribute('src');
  }
  select.addEventListener('change', refresh);
  refresh();
}
