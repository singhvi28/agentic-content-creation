import { Platform, PLATFORMS_MAP } from '../types/platform';

export interface TweetCheck {
  index: number;
  text: string;
  charCount: number;
  isOverLimit: boolean;
  excess: number;
}

export interface ComplianceResult {
  chars: number;
  words: number;
  maxChars?: number;
  maxWords?: number;
  percentage: number;
  isOverLimit: boolean;
  diff: number;
  statusText: string;
  badgeType: 'success' | 'warning' | 'error' | 'neutral';
  tweets?: TweetCheck[];
  threadCount?: number;
}

export function calculateCompliance(text: string, platformKey?: Platform | string | null): ComplianceResult {
  if (!text) {
    return {
      chars: 0,
      words: 0,
      percentage: 0,
      isOverLimit: false,
      diff: 0,
      statusText: '0 chars · 0 words',
      badgeType: 'neutral',
    };
  }

  const chars = text.length;
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  const config = platformKey ? PLATFORMS_MAP[platformKey as Platform] : undefined;

  if (!config) {
    return {
      chars,
      words,
      percentage: 0,
      isOverLimit: false,
      diff: 0,
      statusText: `${chars.toLocaleString()} chars · ${words.toLocaleString()} words`,
      badgeType: 'neutral',
    };
  }

  // Special handling for Twitter / X Threads (280 char per tweet validation)
  if (config.key === 'twitter' || config.type === 'thread') {
    const rawTweets = text.split(/\n\s*\n/).map(t => t.trim()).filter(Boolean);
    const tweets: TweetCheck[] = rawTweets.map((t, idx) => {
      const c = t.length;
      const limit = config.maxChars || 280;
      return {
        index: idx + 1,
        text: t,
        charCount: c,
        isOverLimit: c > limit,
        excess: Math.max(0, c - limit),
      };
    });

    const hasErrors = tweets.some(t => t.isOverLimit);
    const limit = config.maxChars || 280;
    const maxTweetLen = Math.max(...tweets.map(t => t.charCount), 0);
    const pct = Math.round((maxTweetLen / limit) * 100);

    return {
      chars,
      words,
      maxChars: limit,
      percentage: pct,
      isOverLimit: hasErrors,
      diff: Math.max(...tweets.map(t => t.excess), 0),
      statusText: hasErrors
        ? `⚠️ ${tweets.filter(t => t.isOverLimit).length} tweet(s) exceed ${limit} chars`
        : `✓ Valid thread (${tweets.length} tweets, all within ${limit} chars)`,
      badgeType: hasErrors ? 'error' : 'success',
      tweets,
      threadCount: tweets.length,
    };
  }

  if (config.maxChars) {
    const limit = config.maxChars;
    const pct = Math.round((chars / limit) * 100);
    const isOver = chars > limit;
    const diff = Math.abs(chars - limit);

    return {
      chars,
      words,
      maxChars: limit,
      percentage: pct,
      isOverLimit: isOver,
      diff,
      statusText: isOver
        ? `⚠️ ${chars.toLocaleString()} / ${limit.toLocaleString()} chars (+${diff.toLocaleString()} over)`
        : `✓ ${chars.toLocaleString()} / ${limit.toLocaleString()} chars (${pct}%)`,
      badgeType: isOver ? 'error' : pct > 90 ? 'warning' : 'success',
    };
  }

  if (config.maxWords) {
    const limit = config.maxWords;
    const pct = Math.round((words / limit) * 100);
    const isOver = words > limit;
    const diff = Math.abs(words - limit);

    return {
      chars,
      words,
      maxWords: limit,
      percentage: pct,
      isOverLimit: isOver,
      diff,
      statusText: isOver
        ? `⚠️ ${words.toLocaleString()} / ${limit.toLocaleString()} words (+${diff.toLocaleString()} over)`
        : `✓ ${words.toLocaleString()} / ${limit.toLocaleString()} words (${pct}%)`,
      badgeType: isOver ? 'error' : pct > 90 ? 'warning' : 'success',
    };
  }

  return {
    chars,
    words,
    percentage: 0,
    isOverLimit: false,
    diff: 0,
    statusText: `${chars.toLocaleString()} chars · ${words.toLocaleString()} words`,
    badgeType: 'neutral',
  };
}
