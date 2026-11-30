import type { Site } from './site';

export const exampleCreator: Site = {
  name: 'Julie',
  headline: 'AI fashion creator | Digital lookbooks',
  bio: '',
  category: 'Fashion',
  theme: 'studio',
  headerLayout: 'full',
  headerPreset: 'sunset',
  discoverable: false,
  contact: 'julie@example.com',
  contactWhatsApp: '12025550101',
  kit: '',
  blocks: [
    { id: 'portfolio', kind: 'link', icon: 'website', title: 'Browse my portfolio', content: '', hidden: false },
    { id: 'instagram', kind: 'link', icon: 'instagram', audienceCount: 12400, title: 'Follow me on Instagram', content: '', hidden: false },
    { id: 'youtube', kind: 'link', icon: 'youtube', audienceCount: 8200, title: 'Watch on YouTube', content: '', hidden: false },
    { id: 'app', kind: 'link', icon: 'playStore', title: 'Find my app on Google Play', content: '', hidden: false },
  ],
};
