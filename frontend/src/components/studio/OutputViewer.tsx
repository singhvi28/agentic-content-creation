import React, { useState } from 'react';
import { Platform, PLATFORMS_MAP } from '../../types/platform';
import { TwitterPreview } from './SocialPreviews/TwitterPreview';
import { LinkedInPreview } from './SocialPreviews/LinkedInPreview';
import { MediumPreview } from './SocialPreviews/MediumPreview';
import { YouTubePreview } from './SocialPreviews/YouTubePreview';
import { NewsletterPreview } from './SocialPreviews/NewsletterPreview';
import { ComplianceBadge } from './ComplianceBadge';
import { Download, Copy, Check, Eye, Code2, Sparkles } from 'lucide-react';

interface OutputViewerProps {
  content: string;
  platform?: Platform | null;
  jobId: string;
  title?: string;
  criticScore?: number | null;
}

export const OutputViewer: React.FC<OutputViewerProps> = ({
  content,
  platform,
  jobId,
  title = 'Final Generated Content',
  criticScore,
}) => {
  const [viewMode, setViewMode] = useState<'simulator' | 'raw'>('simulator');
  const [copied, setCopied] = useState(false);

  const platformConfig = platform ? PLATFORMS_MAP[platform] : null;

  const handleCopy = () => {
    navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([content], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `post_${platform || 'content'}_${jobId.slice(0, 8)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const renderSimulator = () => {
    if (!platform) {
      return (
        <div className="p-6 bg-zinc-950 rounded-xl border border-zinc-800 whitespace-pre-wrap text-sm text-zinc-200 font-sans leading-relaxed">
          {content}
        </div>
      );
    }

    switch (platform) {
      case 'twitter':
      case 'threads':
        return <TwitterPreview text={content} />;
      case 'linkedin':
      case 'instagram':
        return <LinkedInPreview text={content} />;
      case 'medium':
        return <MediumPreview text={content} />;
      case 'youtube_script':
        return <YouTubePreview text={content} />;
      case 'newsletter':
        return <NewsletterPreview text={content} />;
      default:
        return (
          <div className="p-6 bg-zinc-950 rounded-xl border border-zinc-800 whitespace-pre-wrap text-sm text-zinc-200">
            {content}
          </div>
        );
    }
  };

  return (
    <div className="rounded-2xl bg-zinc-950 border border-zinc-800/80 shadow-2xl overflow-hidden space-y-4 p-5">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-800/80 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-purple-400" />
            <h3 className="text-base font-semibold text-zinc-100">{title}</h3>
            {criticScore !== undefined && criticScore !== null && (
              <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-300 border border-purple-500/20">
                Critic: {criticScore}/10
              </span>
            )}
          </div>
          {platformConfig && (
            <p className="text-xs text-zinc-400 mt-0.5">
              Targeted for <strong>{platformConfig.name}</strong> · {platformConfig.description}
            </p>
          )}
        </div>

        {/* View Mode & Actions */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 bg-zinc-900/80 p-1 rounded-xl border border-zinc-800">
            <button
              onClick={() => setViewMode('simulator')}
              className={`p-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                viewMode === 'simulator'
                  ? 'bg-zinc-800 text-zinc-100 shadow-sm'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
              title="Social Feed Simulator"
            >
              <Eye className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setViewMode('raw')}
              className={`p-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                viewMode === 'raw'
                  ? 'bg-zinc-800 text-zinc-100 shadow-sm'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
              title="Raw Markdown Editor"
            >
              <Code2 className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            onClick={handleCopy}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-xl text-xs font-medium text-zinc-300 transition-colors cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-zinc-400" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>

          <button
            onClick={handleDownload}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white rounded-xl text-xs font-semibold shadow-md shadow-purple-500/20 transition-all cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export .md</span>
          </button>
        </div>
      </div>

      {/* Compliance Meter */}
      <ComplianceBadge text={content} platform={platform} />

      {/* Render Active View */}
      {viewMode === 'simulator' ? (
        renderSimulator()
      ) : (
        <textarea
          readOnly
          value={content}
          rows={16}
          className="w-full p-4 bg-zinc-900/70 border border-zinc-800 rounded-xl text-xs text-zinc-200 font-mono leading-relaxed focus:outline-none"
        />
      )}
    </div>
  );
};
