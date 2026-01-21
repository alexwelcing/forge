
import React from 'react';
import { OODAStage } from '../types';
import { Activity, Target, Search, Zap } from 'lucide-react';

interface HUDProps {
  currentStage: OODAStage;
}

const STAGES = [
  { key: OODAStage.OBSERVE, label: 'SCAN', icon: Search },
  { key: OODAStage.ORIENT, label: 'MAP', icon: Target },
  { key: OODAStage.DECIDE, label: 'PLAN', icon: Activity },
  { key: OODAStage.ACT, label: 'RUN', icon: Zap },
];

export const LegendHUD: React.FC<HUDProps> = ({ currentStage }) => {
  const currentIdx = STAGES.findIndex(s => s.key === currentStage);
  
  return (
    <div className="flex items-center gap-6">
      <div className="flex gap-2">
          {STAGES.map((s, i) => {
            const Icon = s.icon;
            const isActive = currentIdx >= i;
            const isCurrent = currentIdx === i;
            
            return (
              <div key={s.key} className="flex flex-col items-center gap-1">
                <div className={`p-1.5 rounded transition-all duration-300 border ${
                  isCurrent ? 'bg-zinc-900 text-white border-zinc-900 shadow-soft' : 
                  isActive ? 'bg-zinc-100 text-zinc-900 border-zinc-200' : 
                  'bg-transparent text-zinc-300 border-zinc-100'
                }`}>
                  <Icon size={12} className={isCurrent ? 'animate-pulse' : ''} />
                </div>
              </div>
            );
          })}
      </div>

      {currentStage !== OODAStage.IDLE && (
          <div className="flex items-center gap-2 pl-4 border-l border-zinc-200">
             <div className="w-1.5 h-1.5 rounded-full bg-zinc-900 animate-pulse" />
             <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">
               PIPELINE: <span className="text-zinc-900">{STAGES[currentIdx]?.label}</span>
             </span>
          </div>
      )}
    </div>
  );
};
