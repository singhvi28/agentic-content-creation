export type Platform =
  | 'linkedin'
  | 'twitter'
  | 'medium'
  | 'youtube_script'
  | 'newsletter'
  | 'instagram'
  | 'threads';

export type JobType = 'single' | 'campaign';
export type JobStatus =
  | 'queued'
  | 'planning'
  | 'drafting'
  | 'critiquing'
  | 'revising'
  | 'awaiting_choice'
  | 'done'
  | 'failed';

export interface PlatformConfig {
  key: Platform;
  name: string;
  maxChars?: number;
  maxWords?: number;
  type: 'single' | 'thread';
  description: string;
  iconName: string;
  badgeColor: string;
  gradient: string;
}

export const PLATFORMS_MAP: Record<Platform, PlatformConfig> = {
  linkedin: {
    key: 'linkedin',
    name: 'LinkedIn',
    maxChars: 1300,
    type: 'single',
    description: 'Professional insights, thought leadership & strong hook lines',
    iconName: 'Linkedin',
    badgeColor: 'text-blue-400 bg-blue-500/10 border-blue-500/20',
    gradient: 'from-blue-600 to-cyan-600',
  },
  twitter: {
    key: 'twitter',
    name: 'X / Twitter Thread',
    maxChars: 280,
    type: 'thread',
    description: 'Bite-sized punchy thread with 280-char per tweet constraint',
    iconName: 'Twitter',
    badgeColor: 'text-sky-400 bg-sky-500/10 border-sky-500/20',
    gradient: 'from-sky-500 to-blue-500',
  },
  medium: {
    key: 'medium',
    name: 'Medium Article',
    maxWords: 1500,
    type: 'single',
    description: 'In-depth longform narrative, actionable takeaways & headers',
    iconName: 'BookOpen',
    badgeColor: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
    gradient: 'from-emerald-500 to-teal-600',
  },
  youtube_script: {
    key: 'youtube_script',
    name: 'YouTube Script',
    maxWords: 1200,
    type: 'single',
    description: 'Audio/visual cue markers [Hook], [Visual], [CTA], spoken pacing',
    iconName: 'Youtube',
    badgeColor: 'text-red-400 bg-red-500/10 border-red-500/20',
    gradient: 'from-red-500 to-rose-600',
  },
  newsletter: {
    key: 'newsletter',
    name: 'Newsletter Issue',
    maxWords: 900,
    type: 'single',
    description: 'Editorial digest, personal commentary, and curated link callouts',
    iconName: 'Mail',
    badgeColor: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
    gradient: 'from-amber-500 to-orange-500',
  },
  instagram: {
    key: 'instagram',
    name: 'Instagram Caption',
    maxChars: 2200,
    type: 'single',
    description: 'Engaging visual hook, structured bullet points & clean hashtag bank',
    iconName: 'Instagram',
    badgeColor: 'text-pink-400 bg-pink-500/10 border-pink-500/20',
    gradient: 'from-pink-500 to-rose-500',
  },
  threads: {
    key: 'threads',
    name: 'Threads Stream',
    maxChars: 500,
    type: 'thread',
    description: 'Conversational, fast-paced micro-threads up to 500 chars/post',
    iconName: 'MessageSquareQuote',
    badgeColor: 'text-violet-400 bg-violet-500/10 border-violet-500/20',
    gradient: 'from-purple-500 to-indigo-600',
  },
};
