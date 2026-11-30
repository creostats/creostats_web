import type { Site } from './site';

export const exampleCreator: Site = {
  name: 'Aanya Sharma',
  headline: 'Tech & finance creator | Bengaluru',
  bio: '',
  category: 'Technology',
  theme: 'studio',
  headerLayout: 'full',
  headerPreset: 'sunset',
  discoverable: false,
  contact: 'aanya@example.com',
  contactWhatsApp: '12025550101',
  kit: '',
  blocks: [
    { id: 'portfolio', kind: 'link', icon: 'website', title: 'Browse my portfolio', content: '', hidden: false },
    { id: 'instagram', kind: 'link', icon: 'instagram', title: 'Follow me on Instagram', content: '', hidden: false },
    { id: 'youtube', kind: 'link', icon: 'youtube', title: 'Watch on YouTube', content: '', hidden: false },
    { id: 'app', kind: 'link', icon: 'playStore', title: 'Explore my app on Google Play', content: '', hidden: false },
  ],
};
