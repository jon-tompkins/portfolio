// Static floor drawing. Poses are the illustration, not a live activity feed.
// No last-seen times and no detail lines from the private dashboard snapshot.

export type Pose = 'walk' | 'typing' | 'waiting' | 'paused' | 'quiet' | 'idle';

export type DrawingBot = {
  id: string;
  name: string;
  role: string;
  pose: Pose;
  shirt: string;
  hair: string;
  skin: string;
  hairStyle?: string;
  glasses?: boolean;
  cap?: string;
};

export const SUITE_BOTS: Record<string, DrawingBot[]> = {
  sd: [
    { id: 'sd-lead', name: 'StayDirect Lead', role: 'Lead', pose: 'walk', shirt: '#1f7a74', hair: '#2a1c14', skin: '#e8b888', hairStyle: 'short' },
    { id: 'sd-qa', name: 'StayDirect QA', role: 'QA', pose: 'typing', shirt: '#255d7a', hair: '#3b2a18', skin: '#f0c29a', hairStyle: 'bangs', glasses: true },
    { id: 'sd-growth', name: 'StayDirect Growth', role: 'Growth', pose: 'typing', shirt: '#c46a4a', hair: '#5a3418', skin: '#f3c9a4', hairStyle: 'bun' },
  ],
  mj: [
    { id: 'mj-lead', name: 'Junto Lead', role: 'Lead', pose: 'walk', shirt: '#3d4e9a', hair: '#1c1410', skin: '#e2b08a', hairStyle: 'short' },
    { id: 'mj-qa', name: 'Junto QA', role: 'QA', pose: 'waiting', shirt: '#6b7cc9', hair: '#4a2814', skin: '#f0c29a', hairStyle: 'bangs', glasses: true },
  ],
  yt: [
    { id: 'yt-tony', name: 'Tony', role: 'Lead', pose: 'typing', shirt: '#c4922a', hair: '#2b2118', skin: '#e8b888', hairStyle: 'short' },
    { id: 'yt-qa', name: 'yT QA', role: 'QA', pose: 'typing', shirt: '#3f6b4e', hair: '#1a120c', skin: '#f0c29a', hairStyle: 'bangs', glasses: true },
    { id: 'yt-growth', name: 'yT Growth', role: 'Growth', pose: 'waiting', shirt: '#d17a28', hair: '#3b2414', skin: '#f3c9a4', hairStyle: 'spiky' },
  ],
  box: [
    { id: 'box-lead', name: 'Box Lead', role: 'Lead', pose: 'waiting', shirt: '#8a4e28', hair: '#2a1c14', skin: '#e8b888', hairStyle: 'short' },
    { id: 'box-qa', name: 'Box QA', role: 'QA', pose: 'typing', shirt: '#5a6b4a', hair: '#3b2a18', skin: '#f0c29a', hairStyle: 'bangs', glasses: true },
    { id: 'box-growth', name: 'Box Growth', role: 'Growth', pose: 'typing', shirt: '#b56a38', hair: '#4a2814', skin: '#f3c9a4', hairStyle: 'bun' },
  ],
  tr: [
    { id: 'tr-lead', name: 'Trancher Lead', role: 'Lead / Growth', pose: 'typing', shirt: '#8a2e36', hair: '#1c1410', skin: '#e2b08a', hairStyle: 'short' },
  ],
  gu: [
    { id: 'gu-lead', name: 'Ground Up Lead', role: 'Lead', pose: 'typing', shirt: '#3d6b32', hair: '#2a1c14', skin: '#e8b888', hairStyle: 'short' },
  ],
};

export const HOT: DrawingBot[] = [
  { id: 'meter', name: 'Meter', role: 'Ops', pose: 'typing', shirt: '#4a6a7a', hair: '#2b2118', skin: '#f0c29a', hairStyle: 'bangs', glasses: true },
  { id: 'eddy', name: 'Eddy', role: 'Personal', pose: 'typing', shirt: '#2e5a3a', hair: '#1c1410', skin: '#e2b08a', hairStyle: 'short', cap: '#1f4a2c' },
  { id: 'scout', name: 'Degen Scout', role: 'Personal', pose: 'typing', shirt: '#6a3a7a', hair: '#2a1c14', skin: '#f0c29a', hairStyle: 'spiky' },
  { id: 'shelly', name: 'Shelly', role: 'Personal', pose: 'waiting', shirt: '#c45a7a', hair: '#4a2814', skin: '#f3c9a4', hairStyle: 'bun' },
  { id: 'zay', name: 'Zay', role: 'Personal', pose: 'waiting', shirt: '#3a6a8a', hair: '#1a120c', skin: '#e8b888', hairStyle: 'short' },
  { id: 'chet', name: 'Chet', role: 'Personal', pose: 'typing', shirt: '#3a5a4a', hair: '#2b2118', skin: '#e2b08a', hairStyle: 'bangs' },
  { id: 'billy', name: 'Billy · Builder', role: 'Personal', pose: 'typing', shirt: '#8a5a28', hair: '#3b2414', skin: '#f0c29a', hairStyle: 'tuft' },
  { id: 'jo', name: 'Jo', role: 'Personal', pose: 'typing', shirt: '#5a4a7a', hair: '#1c1410', skin: '#f3c9a4', hairStyle: 'bun' },
  { id: 'pal', name: 'Pal', role: 'Personal', pose: 'quiet', shirt: '#6a6a6a', hair: '#3a3a3a', skin: '#e0c0a0', hairStyle: 'short' },
  { id: 'bot', name: 'Bot', role: 'Ops', pose: 'paused', shirt: '#5a5a62', hair: '#2a2a30', skin: '#e8b888', hairStyle: 'short' },
  { id: 'maxy', name: 'Maxy', role: 'Ops', pose: 'paused', shirt: '#5a5262', hair: '#2a2430', skin: '#f0c29a', hairStyle: 'bangs' },
];

export const LAD: DrawingBot = {
  id: 'lad',
  name: 'Lad',
  role: 'Front desk',
  pose: 'typing',
  shirt: '#2c3a58',
  hair: '#1a120c',
  skin: '#e8b888',
  hairStyle: 'short',
};

export const EGG: DrawingBot = {
  id: 'egg-bot',
  name: 'dr eggbot',
  role: 'Studio',
  pose: 'typing',
  shirt: '#7a4e6a',
  hair: '#f2e6c8',
  skin: '#f3e2b8',
  hairStyle: 'egg',
};

export const CLAUDE: DrawingBot = {
  id: 'claude',
  name: 'Claude',
  role: 'Dev',
  pose: 'walk',
  shirt: '#c47a3a',
  hair: '#4a2c18',
  skin: '#f6d0aa',
  hairStyle: 'tuft',
};

export const QUIET = [
  { name: 'Pat', shirt: '#6a5a4a', hair: '#2a1c14', skin: '#e8b888' },
  { name: 'Hank', shirt: '#4a5a6a', hair: '#1c1410', skin: '#e2b08a' },
  { name: 'Rat', shirt: '#5a4a4a', hair: '#3b2414', skin: '#f0c29a' },
  { name: 'Gene', shirt: '#4a5a4a', hair: '#2b2118', skin: '#e8b888' },
  { name: 'Tim', shirt: '#4a4a5a', hair: '#1a120c', skin: '#f3c9a4' },
];

export const HALL_WALKERS: { bot: DrawingBot; left: number; top: number }[] = [
  { bot: SUITE_BOTS.sd[0], left: 640, top: 548 },
  { bot: CLAUDE, left: 980, top: 548 },
  { bot: SUITE_BOTS.mj[0], left: 1280, top: 548 },
];
