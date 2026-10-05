import React, { useState } from 'react';
import { Search, ArrowRight } from 'lucide-react';

interface JobQuickLookupProps {
  onLoadJob: (jobId: string) => void;
}

export const JobQuickLookup: React.FC<JobQuickLookupProps> = ({ onLoadJob }) => {
  const [uuid, setUuid] = useState('');

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    if (uuid.trim()) {
      onLoadJob(uuid.trim());
    }
  };

  return (
    <form
      onSubmit={handleLookup}
      className="p-4 bg-zinc-950 rounded-2xl border border-zinc-800/80 flex flex-col sm:flex-row items-center gap-3"
    >
      <div className="relative flex-1 w-full">
        <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={uuid}
          onChange={(e) => setUuid(e.target.value)}
          placeholder="Look up job directly by UUID (e.g. 296d882c-855e-418e-9061-4f7dd52e7998)..."
          className="w-full pl-10 pr-4 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-purple-500 font-mono"
        />
      </div>
      <button
        type="submit"
        disabled={!uuid.trim()}
        className="w-full sm:w-auto px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
      >
        <span>Inspect Job</span>
        <ArrowRight className="w-3.5 h-3.5" />
      </button>
    </form>
  );
};
