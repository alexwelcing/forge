
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Trophy, Timer, Target, Zap, Activity, Minimize2 } from 'lucide-react';

interface Balloon {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  type: 'red' | 'blue' | 'gold';
  size: number;
}

interface GameStats {
  clicks: number;
  hits: number;
  misses: number;
  maxCombo: number;
  currentCombo: number;
}

interface BalloonFantasyProps {
  onComplete: (score: number, rank: 'A' | 'B' | 'C' | 'D') => void;
  onMinimize: () => void;
}

export const BalloonFantasy: React.FC<BalloonFantasyProps> = ({ onComplete, onMinimize }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(30);
  const [balloons, setBalloons] = useState<Balloon[]>([]);
  const [stats, setStats] = useState<GameStats>({ clicks: 0, hits: 0, misses: 0, maxCombo: 0, currentCombo: 0 });
  
  const gameRef = useRef<HTMLDivElement>(null);
  const requestRef = useRef<number | undefined>(undefined);
  const lastSpawnRef = useRef<number>(0);

  const spawnBalloon = useCallback(() => {
    if (!gameRef.current) return;
    const { width, height } = gameRef.current.getBoundingClientRect();
    
    const typeRoll = Math.random();
    let type: 'red' | 'blue' | 'gold' = 'red';
    if (typeRoll < 0.15) type = 'blue';
    else if (typeRoll > 0.95) type = 'gold';

    const newBalloon: Balloon = {
      id: Date.now() + Math.random(),
      x: Math.random() * (width - 60),
      y: height + 20,
      vx: (Math.random() - 0.5) * 4,
      vy: -(3 + Math.random() * 5),
      type,
      size: type === 'gold' ? 30 : (40 + Math.random() * 20),
    };
    setBalloons(prev => [...prev, newBalloon]);
  }, []);

  const startGame = () => {
    setIsPlaying(true);
    setScore(0);
    setTimeLeft(30);
    setBalloons([]);
    setStats({ clicks: 0, hits: 0, misses: 0, maxCombo: 0, currentCombo: 0 });
  };

  const popBalloon = (e: React.MouseEvent, id: number, type: 'red' | 'blue' | 'gold') => {
    e.stopPropagation();
    let points = 0;
    
    if (type === 'red') {
      points = 100 * (1 + Math.floor(stats.currentCombo / 5));
      setStats(s => ({ ...s, hits: s.hits + 1, clicks: s.clicks + 1, currentCombo: s.currentCombo + 1, maxCombo: Math.max(s.maxCombo, s.currentCombo + 1) }));
    } else if (type === 'blue') {
      setTimeLeft(t => Math.max(0, t - 3));
      setStats(s => ({ ...s, clicks: s.clicks + 1, currentCombo: 0 }));
    } else if (type === 'gold') {
      points = 1000;
      setTimeLeft(t => t + 2);
      setStats(s => ({ ...s, hits: s.hits + 1, clicks: s.clicks + 1, currentCombo: s.currentCombo + 1 }));
    }
    
    setScore(s => s + points);
    setBalloons(prev => prev.filter(b => b.id !== id));
  };

  const handleMiss = () => {
    if (!isPlaying) return;
    setStats(s => ({ ...s, clicks: s.clicks + 1, misses: s.misses + 1, currentCombo: 0 }));
  };

  useEffect(() => {
    if (isPlaying && timeLeft > 0) {
      const timer = setInterval(() => setTimeLeft(t => t - 1), 1000);
      return () => clearInterval(timer);
    } else if (timeLeft <= 0 && isPlaying) {
      setIsPlaying(false);
      let rank: 'A' | 'B' | 'C' | 'D' = 'D';
      if (score >= 5000) rank = 'A';
      else if (score >= 3000) rank = 'B';
      else if (score >= 1500) rank = 'C';
      onComplete(score, rank);
    }
  }, [isPlaying, timeLeft, score, onComplete]);

  const update = useCallback((time: number) => {
    if (isPlaying) {
      if (time - lastSpawnRef.current > 600) {
        spawnBalloon();
        lastSpawnRef.current = time;
      }

      setBalloons(prev => 
        prev
          .map(b => ({ 
            ...b, 
            x: b.x + b.vx,
            y: b.y + b.vy,
            vy: b.vy + 0.02 
          }))
          .filter(b => b.y > -100 && b.x > -50 && b.x < 2000)
      );
    }
    requestRef.current = requestAnimationFrame(update);
  }, [isPlaying, spawnBalloon]);

  useEffect(() => {
    requestRef.current = requestAnimationFrame(update);
    return () => cancelAnimationFrame(requestRef.current!);
  }, [update]);

  return (
    <div 
      ref={gameRef}
      onClick={handleMiss}
      className="w-full h-full flex flex-col items-center justify-center bg-zinc-950 rounded-2xl border border-zinc-800 relative overflow-hidden cursor-crosshair group shadow-2xl"
    >
      <div className="absolute inset-0 opacity-10 pointer-events-none" 
           style={{ backgroundImage: 'linear-gradient(#3b82f6 1px, transparent 1px), linear-gradient(90deg, #3b82f6 1px, transparent 1px)', backgroundSize: '40px 40px' }} />

      {/* Minimize Button */}
      <div className="absolute top-4 right-4 z-50 flex items-center gap-2">
         <button onClick={(e) => { e.stopPropagation(); onMinimize(); }} className="p-2 bg-zinc-900 text-white border border-zinc-700 rounded-lg hover:bg-zinc-800 transition-colors"><Minimize2 size={16} /></button>
      </div>

      {!isPlaying && timeLeft === 30 && (
        <div className="z-20 text-center space-y-8 animate-in fade-in zoom-in duration-500">
          <div className="w-20 h-20 bg-blue-600 rounded-3xl flex items-center justify-center mx-auto shadow-heavy border border-blue-400">
             <Trophy size={40} className="text-white" />
          </div>
          
          <h3 className="text-4xl font-black text-white tracking-tighter italic">BALLOON <span className="text-blue-500">EX</span></h3>

          <button 
            onClick={(e) => { e.stopPropagation(); startGame(); }}
            className="px-12 py-4 bg-white text-black rounded-2xl font-black text-sm uppercase tracking-[0.3em] shadow-heavy hover:bg-blue-500 hover:text-white transition-all active:scale-95"
          >
            START
          </button>
        </div>
      )}

      {isPlaying && (
        <>
          <div className="absolute top-0 inset-x-0 p-8 flex items-start justify-between z-20 pointer-events-none">
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">SCORE</span>
              <div className="text-4xl font-black text-white tabular-nums tracking-tighter">{score.toLocaleString()}</div>
            </div>
            <div className="space-y-1 text-right">
              <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">TIME</span>
              <div className={`text-4xl font-black tabular-nums tracking-tighter ${timeLeft < 10 ? 'text-red-500 animate-pulse' : 'text-zinc-300'}`}>
                {timeLeft}
              </div>
            </div>
          </div>

          <div className="absolute inset-0 z-10 overflow-hidden">
            {balloons.map(b => (
              <button
                key={b.id}
                onClick={(e) => popBalloon(e, b.id, b.type)}
                className={`absolute rounded-full transition-transform active:scale-125 flex items-center justify-center shadow-2xl border-2 hover:brightness-125 ${
                  b.type === 'red' ? 'bg-gradient-to-br from-red-500 to-red-600 border-red-400' : 
                  b.type === 'blue' ? 'bg-gradient-to-br from-blue-500 to-blue-600 border-blue-400' :
                  'bg-gradient-to-br from-yellow-400 to-yellow-600 border-yellow-200 animate-pulse'
                }`}
                style={{
                  left: b.x,
                  top: b.y,
                  width: b.size,
                  height: b.size,
                  boxShadow: `0 0 ${b.size/2}px -5px ${b.type === 'red' ? 'rgba(239,68,68,0.5)' : b.type === 'blue' ? 'rgba(59,130,246,0.5)' : 'rgba(234,179,8,0.8)'}`
                }}
              >
                <div className="w-1/3 h-1/3 bg-white/30 rounded-full absolute top-1/4 left-1/4 blur-[2px]" />
                {b.type === 'gold' && <Zap size={14} className="text-white fill-white" />}
              </button>
            ))}
          </div>
        </>
      )}

      {timeLeft <= 0 && !isPlaying && score > 0 && (
        <div className="z-20 text-center space-y-8 animate-in zoom-in duration-500 bg-black/80 backdrop-blur-md p-12 rounded-3xl border border-zinc-800 shadow-heavy">
          <div className="text-center space-y-1">
            <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest block">RANK</span>
            <span className={`text-8xl font-black italic tracking-tighter ${score >= 5000 ? 'text-yellow-500' : 'text-blue-500'}`}>
              {score >= 5000 ? 'A' : score >= 3000 ? 'B' : score >= 1500 ? 'C' : 'D'}
            </span>
          </div>
          <button 
            onClick={(e) => { e.stopPropagation(); startGame(); }}
            className="w-full py-4 bg-white text-black rounded-2xl font-black text-xs uppercase tracking-[0.2em] hover:bg-zinc-200 transition-all"
          >
            AGAIN
          </button>
        </div>
      )}
    </div>
  );
};
