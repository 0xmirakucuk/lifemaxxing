export interface NoteTemplate {
  key: string;
  name: string;
  icon: string;
  category: string;
  title: (date: string) => string;
  body: string;
}

export const NOTE_TEMPLATES: NoteTemplate[] = [
  {
    key: 'daily',
    name: 'Daily Journal',
    icon: 'sunny-outline',
    category: 'Journal',
    title: (d) => `Journal — ${d}`,
    body: '## How am I feeling?\n\n\n## Three things I’m grateful for\n1. \n2. \n3. \n\n## Today’s intention\n\n\n## Evening reflection\n',
  },
  {
    key: 'weekly',
    name: 'Weekly Reflection',
    icon: 'calendar-outline',
    category: 'Reflection',
    title: (d) => `Week of ${d}`,
    body: '## What went well?\n\n\n## What was hard?\n\n\n## What did I learn?\n\n\n## Focus for next week\n- [ ] \n- [ ] \n',
  },
  {
    key: 'museum',
    name: 'Museum Reflection',
    icon: 'color-palette-outline',
    category: 'Reflection',
    title: () => 'Museum reflection',
    body: '## What did I see?\n\n\n## What did I learn?\n\n\n## What surprised me?\n\n\n## What would I like to explore further?\n- [ ] \n',
  },
  {
    key: 'book',
    name: 'Book Notes',
    icon: 'book-outline',
    category: 'Reading',
    title: () => 'Book notes',
    body: '**Author:** \n**Started:** \n\n## Key ideas\n- \n\n## Favorite quotes\n> \n\n## How I’ll apply this\n',
  },
  {
    key: 'study',
    name: 'Study Notes',
    icon: 'school-outline',
    category: 'Study',
    title: () => 'Study notes',
    body: '## Topic\n\n\n## Key concepts\n- \n\n## Questions\n- [ ] \n\n## Summary in my own words\n',
  },
  {
    key: 'ideas',
    name: 'Project Ideas',
    icon: 'bulb-outline',
    category: 'Ideas',
    title: () => 'Project ideas',
    body: '## The idea\n\n\n## Why it matters\n\n\n## First steps\n- [ ] \n- [ ] \n\n## Resources\n- [Link](https://)\n',
  },
];
