import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import fnafYayAudio from '../assets/fnaf_yay.mp3';
import gasterForestImg from '../assets/gaster_forest_coords.jpg';
import gasterHorrorFaceImg from '../assets/gaster_horror_face.jpg';
import {
  ensureGasterResetEpoch,
  consumeForceQuitOnStartup,
  isHeartArgActive,
  getGasterOutcome,
  getCollectedShards,
  collectHeartShard,
  clearAllGasterData,
  fetchAllArgProgress,
  TOTAL_HEART_SHARDS,
} from '../utils/gasterArgState.js';

const FLAT_FONT_STYLE = {
  fontFamily: "'Determination Mono', '8bitoperator JVE', 'Lucida Console', 'Courier New', monospace",
  WebkitFontSmoothing: 'none',
  MozOsxFontSmoothing: 'grayscale',
  fontSmooth: 'never',
  textShadow: 'none',
};

/**
 * 4 Hidden Upside-Down Cracked White Pixel Heart Shard Locations
 * Only appear after the player either force-quits or completes the Gaster cutscene.
 * Each hangs quietly in the top-left or top-right of a different screen, floating slowly.
 */
const HEART_SHARD_LOCATIONS = [
  {
    id: 1,
    route: '/identities',
    corner: 'top-right',
    code: 'IMG_0017.PNG',
    title: 'DAMAGED FRAME',
  },
  {
    id: 2,
    route: '/ego',
    corner: 'top-left',
    code: 'DO_NOT_READ.TXT',
    title: 'LEFT BEHIND',
  },
  {
    id: 3,
    route: '/schedule',
    corner: 'top-right',
    code: 'TAPE_03.WAV',
    title: 'CORRUPTED RECORDING',
  },
  {
    id: 4,
    route: '/settings',
    corner: 'top-left',
    code: 'RECORD_000',
    title: 'UNINDEXED ENTRY',
  },
];

/**
 * Crisp pixel-art SVG of an upside-down cracked white pixel heart (Monster Soul).
 * `piece`: 1 | 2 | 3 | 4 | 'full'
 */
function UpsideDownPixelHeartSvg({ piece = 'full', collected = [1, 2, 3, 4], size = 34 }) {
  const PIECE_PIXELS = {
    1: [
      [6, 0], [5, 1], [6, 1], [4, 2], [5, 2], [3, 3], [4, 3], [5, 3],
      [2, 4], [3, 4], [4, 4], [1, 5], [2, 5], [3, 5], [4, 5],
    ],
    2: [
      [7, 1], [7, 2], [8, 2], [7, 3], [8, 3], [9, 3],
      [6, 4], [7, 4], [8, 4], [9, 4], [10, 4],
      [7, 5], [8, 5], [9, 5], [10, 5], [11, 5],
    ],
    3: [
      [0, 6], [1, 6], [2, 6], [3, 6], [4, 6],
      [0, 7], [1, 7], [2, 7], [3, 7], [4, 7], [5, 7],
      [0, 8], [1, 8], [2, 8], [3, 8], [4, 8],
      [1, 9], [2, 9], [3, 9], [4, 9],
      [2, 10], [3, 10],
    ],
    4: [
      [7, 6], [8, 6], [9, 6], [10, 6], [11, 6], [12, 6],
      [8, 7], [9, 7], [10, 7], [11, 7], [12, 7],
      [7, 8], [8, 8], [9, 8], [10, 8], [11, 8], [12, 8],
      [8, 9], [9, 9], [10, 9], [11, 9],
      [9, 10], [10, 10],
    ],
  };

  const renderPixels = (pixels, fill = '#FFFFFF', opacity = 1) =>
    pixels.map(([x, y], idx) => (
      <rect key={`${x}-${y}-${idx}`} x={x} y={y} width="1" height="1" fill={fill} opacity={opacity} />
    ));

  if (piece === 'full') {
    return (
      <svg
        width={size}
        height={Math.round((size * 12) / 13)}
        viewBox="0 0 13 12"
        shapeRendering="crispEdges"
        className="block select-none"
      >
        {[1, 2, 3, 4].map((id) => {
          const has = collected.includes(id);
          return (
            <g key={id}>
              {renderPixels(PIECE_PIXELS[id], has ? '#FFFFFF' : '#2a2a2a', has ? 1 : 0.45)}
            </g>
          );
        })}
      </svg>
    );
  }

  return (
    <svg
      width={size}
      height={Math.round((size * 12) / 13)}
      viewBox="-1 -1 15 14"
      shapeRendering="crispEdges"
      className="block select-none"
    >
      <g transform="translate(-0.4, 0)">{renderPixels(PIECE_PIXELS[piece], '#000000', 0.9)}</g>
      <g transform="translate(0.4, 0)">{renderPixels(PIECE_PIXELS[piece], '#000000', 0.9)}</g>
      <g transform="translate(0, -0.4)">{renderPixels(PIECE_PIXELS[piece], '#000000', 0.9)}</g>
      <g transform="translate(0, 0.4)">{renderPixels(PIECE_PIXELS[piece], '#000000', 0.9)}</g>
      {renderPixels(PIECE_PIXELS[piece], '#FFFFFF', 1)}
    </svg>
  );
}

/* ── PUZZLE 1: Crow 64 Style Pitch-Black Brighten-to-Reveal Image ("HOLLOW") ─────── */
function PuzzleDarkPhoto({ onSolved }) {
  const canvasRef = useRef(null);
  const [exposure, setExposure] = useState(0); // 0..100
  const [input, setInput] = useState('');
  const [error, setError] = useState('');

  // Render an actual pitch-black canvas with hidden #090909 text & silhouette baked into pixels
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = 360;
    const h = 180;
    canvas.width = w;
    canvas.height = h;

    // Base near-black noise
    const img = ctx.createImageData(w, h);
    for (let i = 0; i < img.data.length; i += 4) {
      const n = (Math.random() * 5) | 0;
      img.data[i] = n;
      img.data[i + 1] = n;
      img.data[i + 2] = n;
      img.data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);

    // Paint hidden barely-above-black text (#0c0c0c) that looks invisible at normal exposure
    ctx.fillStyle = '#0d0d0d';
    ctx.textAlign = 'center';
    ctx.font = 'bold 13px "Courier New", monospace';
    ctx.fillText('IT WAS TOO DARK TO SEE HER', w / 2, 62);
    ctx.font = 'bold 28px "Courier New", monospace';
    ctx.fillText('H O L L O W', w / 2, 114);
    ctx.font = '11px "Courier New", monospace';
    ctx.fillText('LOOK CLOSER', w / 2, 146);
  }, []);

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = 'IMG_0017.png';
    a.click();
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (input.trim().toUpperCase().replace(/[^A-Z]/g, '') === 'HOLLOW') {
      onSolved();
    } else {
      setError('NOTHING MATCHES.');
      setTimeout(() => setError(''), 1600);
    }
  };

  // Scale CSS brightness/contrast from normal (100%) up to extreme forensic boost (1900%)
  const brightnessPct = 100 + exposure * 18;
  const contrastPct = 100 + exposure * 2.4;

  return (
    <div className="space-y-4">
      <div className="border border-white/30 bg-black p-2">
        <div className="overflow-hidden bg-black">
          <canvas
            ref={canvasRef}
            className="w-full h-auto block"
            style={{
              filter: `brightness(${brightnessPct}%) contrast(${contrastPct}%)`,
            }}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="flex justify-between items-center text-[10px] text-neutral-400 tracking-[0.2em]">
          <span>EXPOSURE BOOST: +{exposure}%</span>
          <button
            type="button"
            onClick={handleDownload}
            className="text-neutral-300 hover:text-white underline cursor-pointer"
          >
            [SAVE PNG]
          </button>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          value={exposure}
          onChange={(e) => setExposure(Number(e.target.value))}
          className="w-full accent-white cursor-pointer"
        />
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="WHAT IS HIDDEN IN THE DARK?"
          autoFocus
          className="w-full bg-black border-2 border-white/60 focus:border-white px-3 py-2.5 text-sm text-white tracking-[0.2em] uppercase outline-none"
        />
        {error && <p className="text-[11px] text-white tracking-[0.2em]">{error}</p>}
        <button
          type="submit"
          className="w-full py-2.5 bg-white text-black font-bold text-xs tracking-[0.25em] uppercase hover:bg-neutral-200 cursor-pointer"
        >
          [CONFIRM]
        </button>
      </form>
    </div>
  );
}

/* ── PUZZLE 2: Silent Local File Drop in Documents\do_not_read.txt ("CANOPY") ────── */
function PuzzleDroppedFile({ onSolved }) {
  const [droppedPath, setDroppedPath] = useState('');
  const [input, setInput] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (window.electronAPI?.dropArgFile) {
      window.electronAPI
        .dropArgFile()
        .then((p) => {
          if (p) setDroppedPath(p);
        })
        .catch(() => {});
    }
  }, []);

  const handleOpenFolder = () => {
    if (window.electronAPI?.openDocumentsFolder) {
      window.electronAPI.openDocumentsFolder().catch(() => {});
    } else {
      // Browser fallback download
      const text =
        "LIMBUS TRACKER // CRASH DUMP [UNINDEXED]\n========================================\nstatus: terminated unexpectedly\n\nwait.\nyou weren't supposed to look in here.\nit's dark out past the road.\nyou can barely see the sky through the branches.\n\nthe trees remember: CANOPY\n";
      const blob = new Blob([text], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'do_not_read.txt';
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (input.trim().toUpperCase().replace(/[^A-Z]/g, '') === 'CANOPY') {
      onSolved();
    } else {
      setError('READ THE LAST LINE.');
      setTimeout(() => setError(''), 1600);
    }
  };

  return (
    <div className="space-y-4">
      <div className="border border-white/30 bg-black p-4 space-y-2.5 text-[11px] text-neutral-300 tracking-[0.16em] leading-relaxed">
        <p className="text-white font-bold">SOMETHING WAS WRITTEN TO YOUR COMPUTER.</p>
        <p>
          CHECK YOUR <span className="text-white">DOCUMENTS</span> FOLDER, RIGHT NEXT TO YOUR SAVE FILE.
        </p>
        {droppedPath && (
          <p className="text-[10px] text-neutral-500 break-all">{droppedPath}</p>
        )}
        <div className="pt-1">
          <button
            type="button"
            onClick={handleOpenFolder}
            className="px-3 py-1.5 bg-black text-white border border-white/60 hover:border-white text-[10px] tracking-[0.2em] uppercase cursor-pointer"
          >
            {window.electronAPI?.openDocumentsFolder ? '[OPEN DOCUMENTS FOLDER]' : '[RETRIEVE FILE]'}
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="WHAT DO THE TREES REMEMBER?"
          autoFocus
          className="w-full bg-black border-2 border-white/60 focus:border-white px-3 py-2.5 text-sm text-white tracking-[0.2em] uppercase outline-none"
        />
        {error && <p className="text-[11px] text-white tracking-[0.2em]">{error}</p>}
        <button
          type="submit"
          className="w-full py-2.5 bg-white text-black font-bold text-xs tracking-[0.25em] uppercase hover:bg-neutral-200 cursor-pointer"
        >
          [CONFIRM]
        </button>
      </form>
    </div>
  );
}

/* ── PUZZLE 3: Reversed Cassette Tape Deck ("NORTH") ─────────────────────────────── */
const TAPE_LINES_FORWARD = [
  '00:01  ...is this thing recording?',
  '00:04  follow the treeline past the mile marker.',
  '00:07  do not turn back.',
  '00:10  keep walking NORTH.',
];
const TAPE_LINES_REVERSED = TAPE_LINES_FORWARD.map((l) => l.split('').reverse().join('')).reverse();

function PuzzleBackwardsTape({ onSolved }) {
  const [reversed, setReversed] = useState(false); // Starts corrupted/backwards; user toggles Reverse to fix it
  const [isPlaying, setIsPlaying] = useState(false);
  const [visibleLines, setVisibleLines] = useState([]);
  const [input, setInput] = useState('');
  const [error, setError] = useState('');
  const timersRef = useRef([]);
  const ctxRef = useRef(null);

  const stopTape = useCallback(() => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
    setIsPlaying(false);
    if (ctxRef.current) {
      try {
        ctxRef.current.close();
      } catch (e) {}
      ctxRef.current = null;
    }
  }, []);

  useEffect(() => stopTape, [stopTape]);

  const playTape = (playFixedForward) => {
    stopTape();
    setIsPlaying(true);
    setVisibleLines([]);

    const lines = playFixedForward ? TAPE_LINES_FORWARD : TAPE_LINES_REVERSED;
    const notes = playFixedForward ? [220, 261.6, 246.9, 196] : [196, 246.9, 261.6, 220];

    let ctx = null;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        ctx = new AudioCtx();
        ctxRef.current = ctx;
      }
    } catch (e) {}

    lines.forEach((line, idx) => {
      const t = setTimeout(() => {
        setVisibleLines((prev) => [...prev, line]);
        if (ctx) {
          try {
            const now = ctx.currentTime;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = playFixedForward ? 'sine' : 'sawtooth';
            osc.frequency.setValueAtTime(notes[idx], now);
            if (!playFixedForward) {
              osc.frequency.linearRampToValueAtTime(notes[idx] * 0.72, now + 0.45);
            }
            gain.gain.setValueAtTime(0.001, now);
            gain.gain.linearRampToValueAtTime(playFixedForward ? 0.08 : 0.05, now + 0.08);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now);
            osc.stop(now + 0.58);
          } catch (e) {}
        }
      }, idx * 850 + 180);
      timersRef.current.push(t);
    });

    const tEnd = setTimeout(() => setIsPlaying(false), lines.length * 850 + 400);
    timersRef.current.push(tEnd);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (input.trim().toUpperCase().replace(/[^A-Z]/g, '') === 'NORTH') {
      stopTape();
      onSolved();
    } else {
      setError('WRONG DIRECTION.');
      setTimeout(() => setError(''), 1600);
    }
  };

  return (
    <div className="space-y-4">
      <div className="border border-white/30 bg-black p-4 space-y-3">
        <div className="flex items-center justify-between text-[10px] tracking-[0.2em]">
          <span className="text-neutral-400">
            DECK MODE: {reversed ? 'REVERSE (-1.0x)' : 'STANDARD (+1.0x)'}
          </span>
          <span className="text-white">{isPlaying ? '● PLAYING' : '■ STOPPED'}</span>
        </div>

        <div className="min-h-[86px] border border-neutral-800 bg-[#050505] p-3 text-[11px] text-neutral-300 tracking-[0.12em] space-y-1">
          {visibleLines.length === 0 ? (
            <p className="text-neutral-600">[PRESS PLAY TO READ TAPE TRANSCRIPT]</p>
          ) : (
            visibleLines.map((l, i) => <p key={i}>{l}</p>)
          )}
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => playTape(reversed)}
            className="flex-1 py-1.5 bg-white text-black font-bold text-[10px] tracking-[0.2em] uppercase cursor-pointer hover:bg-neutral-200"
          >
            [PLAY TAPE]
          </button>
          <button
            type="button"
            onClick={() => {
              const next = !reversed;
              setReversed(next);
              playTape(next);
            }}
            className="flex-1 py-1.5 bg-black text-white border border-white/60 hover:border-white font-bold text-[10px] tracking-[0.2em] uppercase cursor-pointer"
          >
            {reversed ? '[FLIP TO NORMAL]' : '[REVERSE TAPE]'}
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="WHICH DIRECTION?"
          autoFocus
          className="w-full bg-black border-2 border-white/60 focus:border-white px-3 py-2.5 text-sm text-white tracking-[0.2em] uppercase outline-none"
        />
        {error && <p className="text-[11px] text-white tracking-[0.2em]">{error}</p>}
        <button
          type="submit"
          className="w-full py-2.5 bg-white text-black font-bold text-xs tracking-[0.25em] uppercase hover:bg-neutral-200 cursor-pointer"
        >
          [CONFIRM]
        </button>
      </form>
    </div>
  );
}

/* ── PUZZLE 4: Hidden in Plain Sight inside /changelog ("BURIED") ────────────────── */
function PuzzlePlainSight({ onSolved }) {
  const [input, setInput] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (input.trim().toUpperCase().replace(/[^A-Z]/g, '') === 'BURIED') {
      onSolved();
    } else {
      setError('LOOK AGAIN.');
      setTimeout(() => setError(''), 1600);
    }
  };

  return (
    <div className="space-y-4">
      <div className="border border-white/30 bg-black p-4 space-y-2 text-[11px] text-neutral-300 tracking-[0.16em] leading-relaxed">
        <p className="text-white font-bold">IT WAS ALREADY IN YOUR RECORDS.</p>
        <p>
          OPEN THE <span className="text-white">CHANGELOG</span>.
        </p>
        <p className="text-neutral-400">
          FIND THE VERSION ENTRY THAT DOES NOT BELONG.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="ENTER THE MARKED WORD..."
          autoFocus
          className="w-full bg-black border-2 border-white/60 focus:border-white px-3 py-2.5 text-sm text-white tracking-[0.2em] uppercase outline-none"
        />
        {error && <p className="text-[11px] text-white tracking-[0.2em]">{error}</p>}
        <button
          type="submit"
          className="w-full py-2.5 bg-white text-black font-bold text-xs tracking-[0.25em] uppercase hover:bg-neutral-200 cursor-pointer"
        >
          [CONFIRM]
        </button>
      </form>
    </div>
  );
}

/* ── HORROR FINALE: "you found her!" + Synced B&W Grainy Confetti + FNAF Yay ─────── */
function GasterHeartRewardModal({ outcome, onClose }) {
  const confettiCanvasRef = useRef(null);
  const grainCanvasRef = useRef(null);
  const [confettiStarted, setConfettiStarted] = useState(false);
  const [canClose, setCanClose] = useState(false);

  // 1. Play FNAF "YAY!" audio and trigger confetti on exact audio 'playing' event
  useEffect(() => {
    let audio = null;
    let audioCtx = null;
    let droneOsc1 = null;
    let droneOsc2 = null;
    let triggered = false;

    const triggerConfetti = () => {
      if (!triggered) {
        triggered = true;
        setConfettiStarted(true);
      }
    };

    try {
      audio = new Audio(fnafYayAudio);
      audio.volume = 0.88;
      audio.addEventListener('playing', triggerConfetti, { once: true });
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => triggerConfetti());
      }
    } catch (e) {
      triggerConfetti();
    }

    const fallbackTimer = setTimeout(triggerConfetti, 250);

    const droneTimer = setTimeout(() => {
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        audioCtx = new AudioCtx();
        const now = audioCtx.currentTime;

        const gain = audioCtx.createGain();
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.15, now + 8.5);

        droneOsc1 = audioCtx.createOscillator();
        droneOsc1.type = 'sine';
        droneOsc1.frequency.setValueAtTime(42, now);

        droneOsc2 = audioCtx.createOscillator();
        droneOsc2.type = 'triangle';
        droneOsc2.frequency.setValueAtTime(44.2, now);

        const filter = audioCtx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(105, now);

        droneOsc1.connect(filter);
        droneOsc2.connect(filter);
        filter.connect(gain);
        gain.connect(audioCtx.destination);

        droneOsc1.start(now);
        droneOsc2.start(now);
      } catch (e) {}
    }, 1500);

    const closeTimer = setTimeout(() => setCanClose(true), 5500);

    return () => {
      clearTimeout(fallbackTimer);
      clearTimeout(droneTimer);
      clearTimeout(closeTimer);
      if (audio) {
        try {
          audio.removeEventListener('playing', triggerConfetti);
          audio.pause();
          audio.currentTime = 0;
        } catch (e) {}
      }
      try {
        droneOsc1?.stop();
        droneOsc2?.stop();
        audioCtx?.close();
      } catch (e) {}
    };
  }, []);

  // 2. Dark, grainy, black-and-white confetti synchronized with FNAF Yay
  useEffect(() => {
    if (!confettiStarted) return;
    const canvas = confettiCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animId;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const MONO_COLORS = ['#d4d4d4', '#a3a3a3', '#737373', '#4a4a4a', '#e5e5e5', '#262626'];
    const particles = Array.from({ length: 145 }, () => ({
      x: Math.random() * canvas.width,
      y: -15 - Math.random() * canvas.height * 0.55,
      w: 4 + Math.random() * 6,
      h: 3 + Math.random() * 7,
      vx: (Math.random() - 0.5) * 1.9,
      vy: 1.3 + Math.random() * 2.6,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.12,
      color: MONO_COLORS[(Math.random() * MONO_COLORS.length) | 0],
      opacity: 0.45 + Math.random() * 0.35,
    }));

    const startTime = Date.now();
    const tick = () => {
      const elapsed = Date.now() - startTime;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      let alive = false;
      for (const p of particles) {
        p.x += p.vx + Math.sin(elapsed * 0.0018 + p.rot) * 0.35;
        p.y += p.vy;
        p.rot += p.vRot;
        if (elapsed > 4600) {
          p.opacity = Math.max(0, p.opacity - 0.007);
        }
        if (p.y < canvas.height + 30 && p.opacity > 0.01) {
          alive = true;
          ctx.save();
          ctx.globalAlpha = p.opacity;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
          ctx.restore();
        }
      }

      if (alive) {
        animId = requestAnimationFrame(tick);
      }
    };

    animId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, [confettiStarted]);

  // 3. Continuous dark analog film-grain overlay across the entire scene
  useEffect(() => {
    const canvas = grainCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    canvas.width = 256;
    canvas.height = 144;
    const imgData = ctx.createImageData(256, 144);
    let animId;
    let frame = 0;

    const renderGrain = () => {
      frame += 1;
      if (frame % 2 === 0) {
        const data = imgData.data;
        for (let i = 0; i < data.length; i += 4) {
          const v = (Math.random() * 255) | 0;
          data[i] = v;
          data[i + 1] = v;
          data[i + 2] = v;
          data[i + 3] = 52;
        }
        ctx.putImageData(imgData, 0, 0);
      }
      animId = requestAnimationFrame(renderGrain);
    };

    animId = requestAnimationFrame(renderGrain);
    return () => cancelAnimationFrame(animId);
  }, []);

  return (
    <div
      className="fixed inset-0 z-[99995] bg-black flex flex-col items-center justify-center overflow-hidden select-none p-6"
      style={FLAT_FONT_STYLE}
    >
      {/* Layer 1 (Background): Horrifying Gaster Face slowly emerging BEHIND the blocked forest image */}
      <motion.div
        initial={{ opacity: 0, scale: 0.92 }}
        animate={{ opacity: 0.9, scale: 1.08 }}
        transition={{ delay: 1.5, duration: 15, ease: 'easeInOut' }}
        className="fixed inset-0 z-10 flex items-center justify-center pointer-events-none"
      >
        <img
          src={gasterHorrorFaceImg}
          alt=""
          className="h-[92vh] max-h-[920px] w-auto object-contain select-none pointer-events-none"
          style={{
            filter: 'grayscale(100%) contrast(175%) brightness(78%)',
          }}
        />
      </motion.div>

      {/* Layer 2 (Foreground Center, BLOCKING the middle of Gaster's face): "you found her!" + Coords + Grainy High-Contrast B&W Forest Photo */}
      <div className="relative z-20 flex flex-col items-center text-center max-w-md w-full">
        <motion.h2
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.25 }}
          className="text-2xl sm:text-3xl font-bold text-neutral-100 tracking-[0.22em] mb-1.5 bg-black px-3 py-0.5"
        >
          you found her!
        </motion.h2>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3, duration: 0.4 }}
          className="text-xs sm:text-sm text-neutral-300 tracking-[0.2em] mb-4 bg-black px-3 py-0.5 border border-neutral-800"
        >
          41°45&apos;40.72&quot;N 71°03&apos;03.54&quot;W
        </motion.p>

        {/* High-contrast, high-background, coarse grainy B&W forest photo */}
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.15, duration: 0.45 }}
          className="relative bg-[#111] p-1.5 border-2 border-neutral-600 shadow-none w-full max-w-[330px] sm:max-w-[360px]"
        >
          <div className="relative bg-white overflow-hidden">
            <svg className="hidden" aria-hidden="true">
              <filter id="forest-coarse-grain">
                <feTurbulence type="fractalNoise" baseFrequency="0.92" numOctaves="3" stitchTiles="stitch" />
                <feColorMatrix type="saturate" values="0" />
                <feComponentTransfer>
                  <feFuncR type="linear" slope="2.2" intercept="-0.55" />
                  <feFuncG type="linear" slope="2.2" intercept="-0.55" />
                  <feFuncB type="linear" slope="2.2" intercept="-0.55" />
                </feComponentTransfer>
              </filter>
            </svg>
            <img
              src={gasterForestImg}
              alt="41°45'40.72 N 71°03'03.54 W"
              className="w-full aspect-[4/3] object-cover block select-none"
              style={{
                filter: 'grayscale(100%) contrast(360%) brightness(145%)',
              }}
            />
            <div
              className="absolute inset-0 pointer-events-none mix-blend-overlay opacity-85"
              style={{ filter: 'url(#forest-coarse-grain)' }}
            />
            <div
              className="absolute inset-0 pointer-events-none mix-blend-multiply opacity-45"
              style={{
                backgroundImage:
                  'repeating-radial-gradient(circle at 17% 32%, rgba(0,0,0,0.85) 0px, transparent 1.5px), repeating-radial-gradient(circle at 73% 68%, rgba(255,255,255,0.6) 0px, transparent 1.2px)',
                backgroundSize: '5px 5px, 7px 7px',
              }}
            />
          </div>
        </motion.div>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.55 }}
          transition={{ delay: 8.5, duration: 3.0 }}
          className="mt-5 text-[10px] text-neutral-500 tracking-[0.22em] bg-black/95 px-2.5 py-1"
        >
          {outcome === 'force_quit'
            ? "running didn't stop you from finding her."
            : 'thank you for staying until the end.'}
        </motion.p>

        <div className="mt-5 h-8 flex items-center justify-center">
          {canClose && (
            <motion.button
              type="button"
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              whileHover={{ opacity: 1 }}
              onClick={onClose}
              className="text-[11px] text-neutral-500 hover:text-neutral-200 tracking-[0.26em] bg-black px-3 py-1 border border-neutral-800 hover:border-neutral-400 cursor-pointer"
            >
              [close]
            </motion.button>
          )}
        </div>
      </div>

      {/* Layer 3: Monochrome Black & White Confetti Canvas */}
      <canvas
        ref={confettiCanvasRef}
        className="fixed inset-0 z-30 pointer-events-none"
        style={{ filter: 'grayscale(100%) contrast(150%)' }}
      />

      {/* Layer 4: Heavy Dark Grain + Scanlines + Suffocating Vignette */}
      <canvas
        ref={grainCanvasRef}
        className="fixed inset-0 z-40 w-full h-full pointer-events-none mix-blend-screen opacity-70"
        style={{ imageRendering: 'pixelated' }}
      />
      <div
        className="fixed inset-0 z-40 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 50%, rgba(0,0,0,0.18) 18%, rgba(0,0,0,0.78) 72%, rgba(0,0,0,0.96) 100%)',
        }}
      />
      <div className="fixed inset-0 z-40 pointer-events-none bg-[repeating-linear-gradient(0deg,rgba(0,0,0,0.38)_0px,rgba(0,0,0,0.38)_1px,transparent_1px,transparent_3px)]" />
    </div>
  );
}

/* ── PRIVATE CREATOR PROGRESS MONITOR (window.__argAdmin() or Ctrl+Shift+Alt+G) ──── */
const ARG_PROGRESS_SQL = `create table if not exists public.arg_progress (
  device_id text primary key,
  device_name text,
  call_sign text,
  user_email text,
  stage text,
  outcome text,
  shards jsonb default '[]'::jsonb,
  shards_count integer default 0,
  finale_reached boolean default false,
  epoch text,
  updated_at timestamptz default now()
);
alter table public.arg_progress enable row level security;
create policy "anon upsert arg_progress" on public.arg_progress for insert to anon, authenticated with check (true);
create policy "anon update arg_progress" on public.arg_progress for update to anon, authenticated using (true) with check (true);
create policy "read arg_progress" on public.arg_progress for select to anon, authenticated using (true);`;

function ArgProgressAdminModal({ onClose }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copiedSql, setCopiedSql] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchAllArgProgress();
      setRows(data);
    } catch (e) {
      setError(e?.message || 'Failed to query arg_progress table.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCopySql = () => {
    navigator.clipboard?.writeText(ARG_PROGRESS_SQL).then(() => {
      setCopiedSql(true);
      setTimeout(() => setCopiedSql(false), 2000);
    }).catch(() => {});
  };

  return (
    <div
      className="fixed inset-0 z-[99998] bg-black/92 flex items-center justify-center p-4"
      style={FLAT_FONT_STYLE}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl max-h-[85vh] bg-black border-2 border-white flex flex-col overflow-hidden"
      >
        <div className="flex items-center justify-between px-5 py-3 border-b border-white/25">
          <div>
            <div className="text-xs font-bold text-white tracking-[0.2em]">PROGRESS MONITOR</div>
            <div className="text-[10px] text-neutral-400 tracking-[0.15em]">
              {rows.length} RECORDED DEVICE(S)
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={load}
              className="px-3 py-1 bg-white text-black text-[10px] font-bold tracking-[0.18em] cursor-pointer hover:bg-neutral-200"
            >
              [REFRESH]
            </button>
            <button
              type="button"
              onClick={handleCopySql}
              className="px-3 py-1 bg-black text-white border border-white/50 text-[10px] tracking-[0.18em] cursor-pointer hover:border-white"
            >
              {copiedSql ? '[SQL COPIED]' : '[COPY SETUP SQL]'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-2 py-1 text-xs text-neutral-400 hover:text-white cursor-pointer"
            >
              [X]
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto p-4">
          {loading ? (
            <p className="text-xs text-neutral-400 tracking-[0.2em]">QUERYING SUPABASE...</p>
          ) : error ? (
            <div className="space-y-3">
              <p className="text-xs text-red-400">{error}</p>
              <p className="text-[11px] text-neutral-400">
                If the <code className="text-white">arg_progress</code> table doesn&apos;t exist yet in Supabase, click [COPY SETUP SQL] above and run it once in your Supabase SQL Editor.
              </p>
            </div>
          ) : rows.length === 0 ? (
            <p className="text-xs text-neutral-400 tracking-[0.16em]">No users have triggered progress yet.</p>
          ) : (
            <table className="w-full text-left border-collapse text-[11px]">
              <thead>
                <tr className="border-b border-white/25 text-neutral-400 uppercase tracking-[0.15em]">
                  <th className="py-2 pr-3">User / Device</th>
                  <th className="py-2 pr-3">Route</th>
                  <th className="py-2 pr-3">Stage</th>
                  <th className="py-2 pr-3">Shards</th>
                  <th className="py-2 pr-3">Finale</th>
                  <th className="py-2">Last Active</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.device_id} className="border-b border-neutral-900 text-neutral-200">
                    <td className="py-2 pr-3">
                      <div className="font-bold text-white">{r.call_sign || 'Dante'}</div>
                      <div className="text-[10px] text-neutral-500">
                        {r.user_email || r.device_name || r.device_id}
                      </div>
                    </td>
                    <td className="py-2 pr-3 uppercase">{r.outcome || '—'}</td>
                    <td className="py-2 pr-3">{r.stage || '—'}</td>
                    <td className="py-2 pr-3">
                      {r.shards_count || 0}/{TOTAL_HEART_SHARDS}{' '}
                      {Array.isArray(r.shards) && r.shards.length > 0 ? `[${r.shards.join(',')}]` : ''}
                    </td>
                    <td className="py-2 pr-3 font-bold">
                      {r.finale_reached ? 'YES' : '—'}
                    </td>
                    <td className="py-2 text-neutral-400">
                      {r.updated_at ? new Date(r.updated_at).toLocaleString() : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

/* ── MAIN OVERLAY LAYER ──────────────────────────────────────────────────────────── */
export default function GasterHeartArgLayer() {
  const location = useLocation();
  // Ensure global one-time reset epoch runs before reading initial state
  useState(() => ensureGasterResetEpoch());
  const [argActive, setArgActive] = useState(() => isHeartArgActive());
  const [outcome, setOutcome] = useState(() => getGasterOutcome());
  const [collectedShards, setCollectedShards] = useState(() => getCollectedShards());
  const [showForceQuitNotice, setShowForceQuitNotice] = useState(false);
  const [activePuzzleShard, setActivePuzzleShard] = useState(null);
  const [showChangelogAnomaly, setShowChangelogAnomaly] = useState(false);
  const [showAssembledModal, setShowAssembledModal] = useState(false);
  const [previewRewardOutcome, setPreviewRewardOutcome] = useState(null);
  const [showAdminMonitor, setShowAdminMonitor] = useState(false);

  useEffect(() => {
    window.__previewGasterReward = (route = 'force_quit') => {
      setPreviewRewardOutcome(route === 'completed' ? 'completed' : 'force_quit');
    };
    window.__resetGasterArg = () => {
      clearAllGasterData();
      setPreviewRewardOutcome(null);
      setShowAssembledModal(false);
    };
    window.__argAdmin = () => {
      setShowAdminMonitor(true);
    };
    const onKey = (e) => {
      if (e.ctrlKey && e.shiftKey && e.altKey && e.key.toLowerCase() === 'g') {
        e.preventDefault();
        setShowAdminMonitor((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      delete window.__previewGasterReward;
      delete window.__resetGasterArg;
      delete window.__argAdmin;
    };
  }, []);

  useEffect(() => {
    const wasForceQuit = consumeForceQuitOnStartup();
    if (wasForceQuit) {
      setShowForceQuitNotice(true);
      const timer = setTimeout(() => setShowForceQuitNotice(false), 14000);
      return () => clearTimeout(timer);
    }
  }, []);

  // Quietly drop Documents\do_not_read.txt as soon as ARG becomes active
  useEffect(() => {
    if (argActive && window.electronAPI?.dropArgFile) {
      window.electronAPI.dropArgFile().catch(() => {});
    }
  }, [argActive]);

  useEffect(() => {
    const sync = () => {
      setArgActive(isHeartArgActive());
      setOutcome(getGasterOutcome());
      setCollectedShards(getCollectedShards());
    };
    sync();
    window.addEventListener('gaster-arg-updated', sync);
    return () => window.removeEventListener('gaster-arg-updated', sync);
  }, []);

  const handleShardSolved = (shardId) => {
    const result = collectHeartShard(shardId);
    setCollectedShards(result.shards);
    setActivePuzzleShard(null);
    if (result.allCollected) {
      setShowAssembledModal(true);
    }
  };

  const currentShard = argActive
    ? HEART_SHARD_LOCATIONS.find(
        (s) => s.route === location.pathname && !collectedShards.includes(s.id)
      )
    : null;

  // Hidden-in-plain-sight unindexed entry on /changelog for Shard 4
  const showUnindexedChangelogEntry =
    argActive && location.pathname === '/changelog' && !collectedShards.includes(4);

  const showDashboardVesselEmblem =
    argActive && location.pathname === '/' && collectedShards.length > 0;

  return (
    <>
      {/* 1. Small Floating Force-Quit Notification */}
      <AnimatePresence>
        {showForceQuitNotice && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: [0, -4, 0] }}
            exit={{ opacity: 0, y: -8 }}
            transition={{
              opacity: { duration: 0.9 },
              y: { duration: 4.5, repeat: Infinity, ease: 'easeInOut' },
            }}
            onClick={() => setShowForceQuitNotice(false)}
            title="Dismiss"
            className="fixed top-5 right-6 z-[99990] bg-black border-2 border-white px-4 py-3 cursor-pointer select-none max-w-xs"
            style={FLAT_FONT_STYLE}
          >
            <p className="text-xs text-white tracking-[0.14em] leading-relaxed">
              scare easily, do you? ..don&apos;t come back.
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 2. Hidden Floating Upside-Down Cracked White Pixel Heart Shard Button */}
      <AnimatePresence>
        {currentShard && (
          <motion.button
            key={`shard-${currentShard.id}`}
            type="button"
            initial={{ opacity: 0 }}
            animate={{
              opacity: 0.55,
              y: [0, -7, 0],
            }}
            whileHover={{ opacity: 1, scale: 1.08 }}
            exit={{ opacity: 0 }}
            transition={{
              opacity: { duration: 1.2 },
              y: { duration: 4.4, repeat: Infinity, ease: 'easeInOut' },
            }}
            onClick={() => setActivePuzzleShard(currentShard)}
            aria-label="Inspect strange white fragment"
            className={`fixed z-[9500] p-1.5 bg-transparent border-0 cursor-pointer select-none ${
              currentShard.corner === 'top-left' ? 'top-4 left-20 md:left-64' : 'top-4 right-5'
            }`}
          >
            <UpsideDownPixelHeartSvg piece={currentShard.id} size={28} />
          </motion.button>
        )}
      </AnimatePresence>

      {/* 3. Hidden-in-Plain-Sight Unindexed Entry on /changelog (for Shard 4) */}
      {showUnindexedChangelogEntry && (
        <button
          type="button"
          onClick={() => setShowChangelogAnomaly(true)}
          className="fixed bottom-4 right-5 z-[9400] px-2.5 py-1 bg-black/90 border border-neutral-800 hover:border-white text-[10px] text-neutral-500 hover:text-white tracking-[0.2em] cursor-pointer select-none opacity-65 hover:opacity-100"
          style={FLAT_FONT_STYLE}
        >
          v0.0.0 — [UNINDEXED]
        </button>
      )}

      {/* 4. Subtle Dashboard Progress Vessel */}
      {showDashboardVesselEmblem && (
        <motion.button
          type="button"
          animate={{ y: [0, -5, 0] }}
          transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
          onClick={() => setShowAssembledModal(true)}
          title={`Fragmented Heart (${collectedShards.length}/${TOTAL_HEART_SHARDS})`}
          className="fixed top-4 right-5 z-[9500] flex items-center gap-2 bg-black/85 border border-white/40 hover:border-white px-2.5 py-1.5 cursor-pointer select-none"
          style={FLAT_FONT_STYLE}
        >
          <UpsideDownPixelHeartSvg piece="full" collected={collectedShards} size={20} />
          <span className="text-[10px] text-white tracking-[0.2em]">
            {collectedShards.length}/{TOTAL_HEART_SHARDS}
          </span>
        </motion.button>
      )}

      {/* 5. Unindexed Changelog Entry Modal (Shard 4 Clue) */}
      <AnimatePresence>
        {showChangelogAnomaly && (
          <div
            className="fixed inset-0 z-[99975] bg-black/88 flex items-center justify-center p-4 select-none"
            style={FLAT_FONT_STYLE}
            onClick={() => setShowChangelogAnomaly(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.14 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm bg-black border-2 border-white p-5 space-y-4"
            >
              <div className="flex items-center justify-between border-b border-white/25 pb-2">
                <span className="text-[11px] text-white tracking-[0.22em]">v0.0.0 — [UNINDEXED]</span>
                <button
                  type="button"
                  onClick={() => setShowChangelogAnomaly(false)}
                  className="text-xs text-neutral-400 hover:text-white cursor-pointer"
                >
                  [X]
                </button>
              </div>
              <div className="text-[11px] text-neutral-400 tracking-[0.15em] leading-relaxed space-y-2">
                <p>entry filed prior to system initialization.</p>
                <p>
                  the ground out there never thawed properly. whatever they left behind is still{' '}
                  <span className="text-white font-bold bg-white/10 px-1">BURIED</span> beneath the leaves.
                </p>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 6. ARG Shard Puzzle Modal */}
      <AnimatePresence>
        {activePuzzleShard && (
          <div
            className="fixed inset-0 z-[99980] bg-black/90 flex items-center justify-center p-4 select-none"
            style={FLAT_FONT_STYLE}
            onClick={() => setActivePuzzleShard(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.15 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md bg-black border-2 border-white p-6 space-y-5"
            >
              <div className="flex items-start justify-between gap-4 border-b border-white/25 pb-3">
                <div className="flex items-center gap-3">
                  <UpsideDownPixelHeartSvg piece={activePuzzleShard.id} size={26} />
                  <div>
                    <div className="text-[10px] text-neutral-400 tracking-[0.22em]">
                      {activePuzzleShard.code}
                    </div>
                    <h3 className="text-xs font-bold text-white tracking-[0.2em] mt-0.5">
                      {activePuzzleShard.title}
                    </h3>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActivePuzzleShard(null)}
                  className="text-xs text-neutral-400 hover:text-white tracking-[0.15em] cursor-pointer"
                >
                  [X]
                </button>
              </div>

              {activePuzzleShard.id === 1 && (
                <PuzzleDarkPhoto onSolved={() => handleShardSolved(1)} />
              )}
              {activePuzzleShard.id === 2 && (
                <PuzzleDroppedFile onSolved={() => handleShardSolved(2)} />
              )}
              {activePuzzleShard.id === 3 && (
                <PuzzleBackwardsTape onSolved={() => handleShardSolved(3)} />
              )}
              {activePuzzleShard.id === 4 && (
                <PuzzlePlainSight onSolved={() => handleShardSolved(4)} />
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 7. Full Horror Reward Finale ("you found her!") */}
      <AnimatePresence>
        {(previewRewardOutcome || (showAssembledModal && collectedShards.length >= TOTAL_HEART_SHARDS)) && (
          <GasterHeartRewardModal
            outcome={previewRewardOutcome || outcome}
            onClose={() => {
              setPreviewRewardOutcome(null);
              setShowAssembledModal(false);
            }}
          />
        )}
      </AnimatePresence>

      {/* 8. Partial Progress Vessel Modal */}
      <AnimatePresence>
        {showAssembledModal && collectedShards.length < TOTAL_HEART_SHARDS && (
          <div
            className="fixed inset-0 z-[99985] bg-black/92 flex items-center justify-center p-4 select-none"
            style={FLAT_FONT_STYLE}
            onClick={() => setShowAssembledModal(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.15 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md bg-black border-2 border-white p-6 text-center space-y-5"
            >
              <div className="flex justify-center py-2">
                <motion.div
                  animate={{ y: [0, -6, 0] }}
                  transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                >
                  <UpsideDownPixelHeartSvg piece="full" collected={collectedShards} size={64} />
                </motion.div>
              </div>

              <div className="space-y-2">
                <p className="text-[11px] text-neutral-400 tracking-[0.24em]">
                  FRAGMENTS RECOVERED: {collectedShards.length} / {TOTAL_HEART_SHARDS}
                </p>
                <p className="text-xs text-neutral-300 tracking-[0.16em]">
                  REMAINING FRAGMENTS ARE STILL DRIFTING IN THE CORNERS OF THE SYSTEM.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowAssembledModal(false)}
                className="px-6 py-2 bg-white text-black font-bold text-xs tracking-[0.25em] uppercase hover:bg-neutral-200 cursor-pointer"
              >
                [CLOSE]
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      {/* 9. Private Creator Progress Monitor */}
      {showAdminMonitor && (
        <ArgProgressAdminModal onClose={() => setShowAdminMonitor(false)} />
      )}
    </>
  );
}
