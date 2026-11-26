import React, { useEffect, useMemo, useRef, useState } from 'react';
import { gameStore, useGameStore } from '../game/store.js';

export function getSkyPhase(gameHour) {
  const h = ((Number(gameHour) || 0) % 24 + 24) % 24;
  if (h >= 5.5 && h < 7.0) return 'sunrise';
  if (h >= 7.0 && h < 16.5) return 'day';
  if (h >= 16.5 && h < 18.25) return 'sunset';
  return 'night';
}

const STARS = Array.from({ length: 32 }, (_, idx) => ({
  id: idx,
  left: `${((idx * 37 + 11) % 94) + 3}%`,
  top: `${((idx * 23 + 7) % 44) + 3}%`,
  size: idx % 4 === 0 ? 3.5 : idx % 2 === 0 ? 2.5 : 1.8,
  delay: `${((idx * 0.43) % 3.2).toFixed(2)}s`,
  duration: `${(2.6 + (idx % 5) * 0.55).toFixed(2)}s`,
}));

const CLOUDS = [
  { id: 0, top: '9%', width: 138, height: 34, duration: 64, delay: -8 },
  { id: 1, top: '16%', width: 174, height: 42, duration: 78, delay: -34 },
  { id: 2, top: '24%', width: 112, height: 28, duration: 54, delay: -21 },
  { id: 3, top: '13%', width: 152, height: 36, duration: 72, delay: -51 },
  { id: 4, top: '29%', width: 126, height: 30, duration: 62, delay: -14 },
  { id: 5, top: '20%', width: 164, height: 38, duration: 84, delay: -64 },
];

const FIREFLIES = Array.from({ length: 24 }, (_, idx) => ({
  id: idx,
  left: `${((idx * 41 + 5) % 92) + 4}%`,
  top: `${48 + ((idx * 19 + 7) % 40)}%`,
  delay: `${((idx * 0.37) % 4.5).toFixed(2)}s`,
  duration: `${(3.8 + (idx % 5) * 0.85).toFixed(2)}s`,
  size: idx % 3 === 0 ? 7 : 5,
}));

const CONFETTI_COLORS = ['#2a6b4e', '#e89b2d', '#38bdf8', '#f43f5e', '#a855f7', '#fde047'];

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e) => setReduced(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return reduced;
}

function getSkyGradient(phase, weather, visualHD) {
  const isStorm = weather === 'hujan';
  const isCloudy = weather === 'mendung';

  if (!visualHD) {
    if (phase === 'night') return 'linear-gradient(180deg, #13203d 0%, #243b66 100%)';
    if (isStorm) return 'linear-gradient(180deg, #7f9bb0 0%, #b8cad6 100%)';
    return 'linear-gradient(180deg, #a8d8ea 0%, #e4f4fa 100%)';
  }

  if (phase === 'sunrise') {
    return isStorm
      ? 'linear-gradient(180deg, #8798a8 0%, #b5c3cf 55%, #d6dee4 100%)'
      : 'linear-gradient(180deg, #a6dcf7 0%, #bfe7fb 62%, #ebf6fd 100%)';
  }
  if (phase === 'sunset') {
    return isStorm
      ? 'linear-gradient(180deg, #5e728a 0%, #8a95a6 55%, #b8b6bc 100%)'
      : 'linear-gradient(180deg, #86bfe8 0%, #c9dff2 48%, #f6dfbf 100%)';
  }
  if (phase === 'night') {
    return isStorm
      ? 'linear-gradient(180deg, #0e192e 0%, #192944 60%, #243857 100%)'
      : 'linear-gradient(180deg, #13223b 0%, #1e3557 54%, #2b4770 100%)';
  }
  // Daytime: crisp bright PapiKos sky #bfe7fb
  if (isStorm) return 'linear-gradient(180deg, #748da3 0%, #a5bacb 60%, #d4e0e8 100%)';
  if (isCloudy) return 'linear-gradient(180deg, #98c7de 0%, #c7e2f0 62%, #e8f3f9 100%)';
  return 'linear-gradient(180deg, #b2e2fa 0%, #bfe7fb 65%, #d8f1fc 100%)';
}

function getCloudColor(phase, weather) {
  if (weather === 'hujan') return 'rgba(130, 148, 166, 0.78)';
  if (phase === 'sunrise') return 'rgba(255, 232, 206, 0.85)';
  if (phase === 'sunset') return 'rgba(255, 202, 162, 0.82)';
  if (phase === 'night') return 'rgba(65, 92, 138, 0.35)';
  if (weather === 'mendung') return 'rgba(222, 233, 242, 0.88)';
  return 'rgba(255, 255, 255, 0.88)';
}

/**
 * SkyBackdrop - ditempatkan tepat di belakang PixiJS canvas (z-index: 0).
 */
export function SkyBackdrop() {
  const gameHour = useGameStore((s) => s.gameHour);
  const weather = useGameStore((s) => s.weather);
  const visualHD = useGameStore((s) => s.visualHD);
  const reducedMotion = usePrefersReducedMotion();

  const phase = getSkyPhase(gameHour);
  const background = useMemo(() => getSkyGradient(phase, weather, visualHD), [phase, weather, visualHD]);
  const cloudColor = useMemo(() => getCloudColor(phase, weather), [phase, weather]);

  const showMoon = phase === 'night' && weather !== 'hujan';
  const showStars = visualHD && phase === 'night' && weather !== 'hujan';
  const showSun = visualHD && phase !== 'night' && weather !== 'hujan';

  // Position sun cleanly along sky arc
  const sunProgress = Math.max(0, Math.min(1, (gameHour - 5.5) / 12.75));
  const sunLeft = `${12 + sunProgress * 76}%`;
  const sunTop = `${28 - Math.sin(sunProgress * Math.PI) * 20}%`;
  const sunStyle = {
    left: sunLeft,
    top: sunTop,
    background:
      phase === 'sunset' || phase === 'sunrise'
        ? 'radial-gradient(circle, rgba(255,235,176,0.95) 0%, rgba(244,162,97,0.55) 45%, transparent 72%)'
        : 'radial-gradient(circle, rgba(255,252,224,0.95) 0%, rgba(254,240,138,0.42) 48%, transparent 72%)',
  };

  return (
    <div className="sky-backdrop" style={{ background }} aria-hidden="true">
      {showSun && <div className="sky-sun-orb" style={sunStyle} />}

      {showMoon && <div className="sky-moon" />}

      {showStars &&
        STARS.map((star) => (
          <span
            key={star.id}
            className="sky-star"
            style={{
              left: star.left,
              top: star.top,
              width: `${star.size}px`,
              height: `${star.size}px`,
              animationDelay: star.delay,
              animationDuration: star.duration,
              animationPlayState: reducedMotion ? 'paused' : 'running',
            }}
          />
        ))}

      {visualHD &&
        CLOUDS.map((cloud) => (
          <div
            key={cloud.id}
            className="sky-cloud"
            style={{
              top: cloud.top,
              width: `${cloud.width}px`,
              height: `${cloud.height}px`,
              backgroundColor: cloudColor,
              animationDuration: `${cloud.duration}s`,
              animationDelay: `${cloud.delay}s`,
              animationPlayState: reducedMotion ? 'paused' : 'running',
            }}
          />
        ))}
    </div>
  );
}

/**
 * VisualAtmosphere - overlay pencahayaan, hujan, kunang-kunang malam, dan juicy particles
 * ditempatkan di atas PixiJS canvas dengan pointer-events: none.
 */
export function VisualAtmosphere() {
  const gameHour = useGameStore((s) => s.gameHour);
  const weather = useGameStore((s) => s.weather);
  const visualHD = useGameStore((s) => s.visualHD);
  const reducedMotion = usePrefersReducedMotion();

  const [floatingChips, setFloatingChips] = useState([]);
  const confettiCanvasRef = useRef(null);
  const confettiPiecesRef = useRef([]);
  const rafRef = useRef(null);
  const visualHdRef = useRef(visualHD);
  const reducedMotionRef = useRef(reducedMotion);

  visualHdRef.current = visualHD;
  reducedMotionRef.current = reducedMotion;

  const phase = getSkyPhase(gameHour);

  // Confetti physics loop (runs only while pieces > 0)
  useEffect(() => {
    function stepConfetti() {
      const canvas = confettiCanvasRef.current;
      const pieces = confettiPiecesRef.current;
      if (!canvas || pieces.length === 0) {
        rafRef.current = null;
        return;
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth || window.innerWidth;
      const h = canvas.clientHeight || window.innerHeight;
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        rafRef.current = null;
        return;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      const alive = [];
      for (const p of pieces) {
        p.vy += 0.24; // gravity
        p.vx *= 0.985; // gentle air drag
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vRot;
        p.life -= 0.014;
        if (p.life > 0 && p.y < h + 30) {
          alive.push(p);
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
          ctx.restore();
        }
      }
      ctx.restore();

      confettiPiecesRef.current = alive;
      if (alive.length > 0) {
        rafRef.current = window.requestAnimationFrame(stepConfetti);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        rafRef.current = null;
      }
    }

    function spawnConfettiBurst() {
      if (!visualHdRef.current || reducedMotionRef.current) return;
      const w = typeof window !== 'undefined' ? window.innerWidth : 960;
      const h = typeof window !== 'undefined' ? window.innerHeight : 640;
      const originX = w * 0.5;
      const originY = h * 0.36;

      for (let i = 0; i < 36; i += 1) {
        const angle = -Math.PI * 0.85 + Math.random() * Math.PI * 0.7;
        const speed = 4.2 + Math.random() * 6.8;
        confettiPiecesRef.current.push({
          x: originX + (Math.random() - 0.5) * 60,
          y: originY + (Math.random() - 0.5) * 24,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 2.2,
          w: 7 + Math.random() * 5,
          h: 4 + Math.random() * 4,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.28,
          color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
          life: 1.0 + Math.random() * 0.35,
        });
      }

      if (rafRef.current === null && typeof window !== 'undefined') {
        rafRef.current = window.requestAnimationFrame(stepConfetti);
      }
    }

    const chipTimers = new Set();

    const unsubscribe = gameStore.subscribeParticles((evt) => {
      if (!evt) return;
      if (evt.type === 'confetti') {
        spawnConfettiBurst();
      }

      const iconMap = {
        coin: '🪙',
        confetti: '🎉',
        heart: '💖',
        courier: '📦',
        xp: '✨',
      };
      const label = evt.label || (evt.type === 'coin' ? '+Rp' : '');
      if (!label) return;

      const chip = {
        id: evt.id,
        type: evt.type || 'coin',
        icon: iconMap[evt.type] || '✨',
        label,
        left: `${38 + Math.random() * 24}%`,
        top: `${34 + Math.random() * 14}%`,
      };

      setFloatingChips((prev) => [...prev.slice(-10), chip]);
      const tid = setTimeout(() => {
        chipTimers.delete(tid);
        setFloatingChips((prev) => prev.filter((item) => item.id !== chip.id));
      }, 1520);
      chipTimers.add(tid);
    });

    return () => {
      unsubscribe();
      for (const tid of chipTimers) {
        clearTimeout(tid);
      }
      chipTimers.clear();
      if (rafRef.current !== null && typeof window !== 'undefined') {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, []);

  const tintClass =
    phase === 'sunrise'
      ? 'dawn'
      : phase === 'sunset'
        ? 'dusk'
        : phase === 'night'
          ? 'night'
          : 'day';

  const showFireflies = visualHD && phase === 'night' && weather !== 'hujan' && !reducedMotion;

  return (
    <div className="atmosphere-layer" aria-hidden="true">
      {/* Subtle Golden Hour / Sunrise / Dusk / Night Wash */}
      {visualHD && <div className={`atmosphere-tint ${tintClass}`} />}

      {/* Subtle Golden Hour Sunlight Wash */}
      {visualHD && (phase === 'sunset' || phase === 'sunrise') && weather !== 'hujan' && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background:
              phase === 'sunset'
                ? 'radial-gradient(circle at 82% 20%, rgba(255, 206, 138, 0.11), transparent 56%)'
                : 'radial-gradient(circle at 18% 20%, rgba(255, 232, 186, 0.06), transparent 52%)',
          }}
        />
      )}

      {/* Tropical Rain Effect */}
      {weather === 'hujan' && (
        <>
          <div className="atmosphere-rain" />
          {visualHD && <div className="atmosphere-rain-far" />}
        </>
      )}

      {/* Cozy Night Fireflies */}
      {showFireflies &&
        FIREFLIES.map((fly) => (
          <span
            key={fly.id}
            className="atmosphere-firefly"
            style={{
              left: fly.left,
              top: fly.top,
              width: `${fly.size}px`,
              height: `${fly.size}px`,
              animationDelay: fly.delay,
              animationDuration: fly.duration,
            }}
          />
        ))}

      {/* 60fps Canvas Confetti Burst */}
      <canvas ref={confettiCanvasRef} className="confetti-canvas" />

      {/* Juicy Floating Coin / Heart / Celebration Chips */}
      {floatingChips.map((chip) => (
        <div
          key={chip.id}
          className={`floating-particle ${chip.type}`}
          style={{ left: chip.left, top: chip.top }}
        >
          <span>{chip.icon}</span>
          <span>{chip.label}</span>
        </div>
      ))}
    </div>
  );
}

export default VisualAtmosphere;
