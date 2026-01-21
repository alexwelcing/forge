
import React from 'react';
import { Cpu, Layers } from 'lucide-react';

interface LoaderProps {
  message: string;
}

export const RitualLoader: React.FC<LoaderProps> = ({ message }) => {
  return (
    <div className="flex flex-col items-center justify-center p-10 text-center space-y-6 animate-in fade-in zoom-in-95 duration-500">
      <div className="relative">
        <div className="w-20 h-20 border border-zinc-200 rounded-2xl flex items-center justify-center bg-white shadow-heavy relative z-10">
          <Layers size={32} className="text-zinc-900 animate-pulse" />
        </div>
        <div className="absolute inset-0 bg-zinc-100 rounded-2xl -rotate-6 animate-pulse" />
        <div className="absolute inset-0 bg-zinc-50 rounded-2xl rotate-3" />
      </div>
      
      <div className="space-y-2">
        <h3 className="text-sm font-bold uppercase tracking-[0.3em] text-zinc-900">
          {message.replace('_', ' ')}
        </h3>
        <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-[0.5em] animate-pulse">
            Synthesizing logic layers...
        </p>
      </div>

      <div className="w-32 h-1 bg-zinc-100 rounded-full overflow-hidden">
        <div className="h-full bg-zinc-900 w-1/2 animate-[shimmer_1.5s_infinite]" />
      </div>
      
      <style>{`
        @keyframes shimmer { 0% { transform: translateX(-150%); } 100% { transform: translateX(150%); } }
      `}</style>
    </div>
  );
};
