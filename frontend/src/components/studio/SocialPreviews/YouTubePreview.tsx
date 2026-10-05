import React from 'react';
import { Play, Mic, Video, Clock } from 'lucide-react';
import { calculateCompliance } from '../../../utils/compliance';

interface YouTubePreviewProps {
  text: string;
}

export const YouTubePreview: React.FC<YouTubePreviewProps> = ({ text }) => {
  const compliance = calculateCompliance(text, 'youtube_script');
  const estSpeakingMinutes = (compliance.words / 140).toFixed(1);

  // Parse text into formatted blocks (highlighting [Hook], [Visual], [Audio], [CTA], [Intro])
  const lines = (text || '').split('\n');

  return (
    <div className="max-w-2xl mx-auto py-2">
      <div className="flex items-center justify-between px-2 mb-2">
        <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
          YouTube Teleprompter & Script Studio
        </span>
        <span className="text-xs font-mono text-zinc-400">
          ~{estSpeakingMinutes} min spoken duration (@ 140 wpm)
        </span>
      </div>

      <div className="p-6 rounded-2xl bg-zinc-950 border border-zinc-800/80 shadow-2xl space-y-4">
        {/* Teleprompter Top Meta */}
        <div className="grid grid-cols-3 gap-3 p-3 bg-zinc-900/60 rounded-xl border border-zinc-800/60 text-xs text-zinc-300">
          <div className="flex items-center gap-2">
            <Clock className="w-3.5 h-3.5 text-amber-400" />
            <span>Duration: {estSpeakingMinutes} mins</span>
          </div>
          <div className="flex items-center gap-2">
            <Mic className="w-3.5 h-3.5 text-red-400" />
            <span>Words: {compliance.words.toLocaleString()}</span>
          </div>
          <div className="flex items-center gap-2">
            <Video className="w-3.5 h-3.5 text-sky-400" />
            <span>Format: 16:9 Longform</span>
          </div>
        </div>

        {/* Formatted Script Lines */}
        <div className="space-y-2.5 font-mono text-xs leading-relaxed max-h-[480px] overflow-y-auto custom-scrollbar p-1">
          {lines.map((line, idx) => {
            const isVisualTag = line.includes('[Visual') || line.includes('[Scene') || line.includes('[B-Roll');
            const isHookTag = line.includes('[Hook') || line.includes('[Intro') || line.includes('[CTA');
            const isSectionHeader = line.startsWith('#') || line.startsWith('###');

            if (isVisualTag) {
              return (
                <div key={idx} className="p-2.5 rounded-lg bg-sky-950/30 border border-sky-800/40 text-sky-300 flex items-center gap-2">
                  <Video className="w-3.5 h-3.5 shrink-0 text-sky-400" />
                  <span>{line}</span>
                </div>
              );
            }

            if (isHookTag) {
              return (
                <div key={idx} className="p-2.5 rounded-lg bg-purple-950/30 border border-purple-800/40 text-purple-300 flex items-center gap-2 font-semibold">
                  <Play className="w-3.5 h-3.5 shrink-0 text-purple-400 fill-purple-400" />
                  <span>{line}</span>
                </div>
              );
            }

            if (isSectionHeader) {
              return (
                <div key={idx} className="pt-2 text-sm font-bold text-amber-400 font-sans">
                  {line}
                </div>
              );
            }

            return (
              <p key={idx} className="text-zinc-200 font-sans text-sm py-0.5 whitespace-pre-wrap">
                {line}
              </p>
            );
          })}
        </div>
      </div>
    </div>
  );
};
