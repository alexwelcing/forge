
import React, { useState, useRef, useEffect } from 'react';
import { Bookmark, Trash2, CheckCircle, XCircle } from 'lucide-react';

interface SwipeableCardProps {
  children: React.ReactNode;
  onSave: () => void;
  onDismiss: () => void;
  className?: string;
}

export const SwipeableCard: React.FC<SwipeableCardProps> = ({ children, onSave, onDismiss, className = "" }) => {
  const [offsetX, setOffsetX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [actionTriggered, setActionTriggered] = useState<'save' | 'dismiss' | null>(null);
  
  const startX = useRef(0);
  const currentX = useRef(0);
  const threshold = 80;

  const onTouchStart = (e: React.TouchEvent | React.MouseEvent) => {
    if (actionTriggered) return;
    setIsDragging(true);
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    startX.current = clientX;
    currentX.current = clientX;
  };

  const onTouchMove = (e: React.TouchEvent | React.MouseEvent) => {
    if (!isDragging || actionTriggered) return;
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const diff = clientX - startX.current;
    
    // Resistance clamping
    const clampedDiff = Math.max(-120, Math.min(120, diff));
    setOffsetX(clampedDiff);
    currentX.current = clientX;
  };

  const onTouchEnd = () => {
    if (!isDragging || actionTriggered) return;
    setIsDragging(false);

    if (offsetX > threshold) {
      handleSave();
    } else if (offsetX < -threshold) {
      handleDismiss();
    } else {
      setOffsetX(0);
    }
  };

  const handleSave = () => {
    setOffsetX(400); // Slide out
    setActionTriggered('save');
    setTimeout(() => {
      onSave();
      reset();
    }, 400);
  };

  const handleDismiss = () => {
    setOffsetX(-400); // Slide out
    setActionTriggered('dismiss');
    setTimeout(() => {
      onDismiss();
      reset();
    }, 400);
  };

  const reset = () => {
    setOffsetX(0);
    setActionTriggered(null);
    setIsDragging(false);
  };

  return (
    <div 
      className={`relative overflow-hidden rounded-2xl group select-none ${className} ${actionTriggered ? 'opacity-0 scale-95 pointer-events-none' : 'opacity-100 scale-100'} transition-all duration-300`}
      onMouseDown={onTouchStart}
      onMouseMove={onTouchMove}
      onMouseUp={onTouchEnd}
      onMouseLeave={onTouchEnd}
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
    >
      {/* Background Actions */}
      <div className="absolute inset-0 flex items-center justify-between px-6 z-0 pointer-events-none">
        <div className={`flex flex-col items-center gap-1 transition-opacity duration-200 ${offsetX > 20 ? 'opacity-100' : 'opacity-0'}`}>
          <div className="w-10 h-10 bg-green-500 rounded-full flex items-center justify-center text-white shadow-lg">
            <Bookmark size={20} />
          </div>
          <span className="text-[10px] font-black text-green-600 uppercase tracking-widest">Save</span>
        </div>
        
        <div className={`flex flex-col items-center gap-1 transition-opacity duration-200 ${offsetX < -20 ? 'opacity-100' : 'opacity-0'}`}>
          <div className="w-10 h-10 bg-red-500 rounded-full flex items-center justify-center text-white shadow-lg">
            <Trash2 size={20} />
          </div>
          <span className="text-[10px] font-black text-red-600 uppercase tracking-widest">Dismiss</span>
        </div>
      </div>

      {/* Main Content Layer */}
      <div 
        className="relative z-10 bg-white shadow-soft border border-zinc-200 rounded-2xl h-full transition-transform duration-200 ease-out"
        style={{ 
          transform: `translateX(${offsetX}px)`,
          transition: isDragging ? 'none' : 'transform 0.3s cubic-bezier(0.2, 0.8, 0.2, 1)'
        }}
      >
        {children}
        
        {/* Visual Cue for Swiping (mobile) */}
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-8 h-1 bg-zinc-100 rounded-full opacity-0 group-hover:opacity-100 transition-opacity" />
      </div>

      {/* Trigger Overlay (to prevent clicks during swipe) */}
      {isDragging && <div className="absolute inset-0 z-20" />}
    </div>
  );
};
