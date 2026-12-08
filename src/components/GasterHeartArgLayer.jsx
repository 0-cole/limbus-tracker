import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import fnafYayAudio from '../assets/fnaf_yay.mp3';
import gasterForestImg from '../assets/gaster_forest_coords.jpg';
import gasterHorrorFaceImg from '../assets/gaster_horror_face.jpg';
import {
  consumeForceQuitOnStartup,
  isHeartArgActive,
  getGasterOutcome,
  getCollectedShards,
  collectHeartShard,
  clearAllGasterData,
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
    code: 'FRAGMENT_01 // DEAD_DROP',
    title: '01 — SHIFTED ARCHIVE',
  },
  {
    id: 2,
    route: '/ego',
    corner: 'top-left',
    code: 'FRAGMENT_02 // TRIANGULATION',
    title: '02 — DEAD ZONE LOCK',
  },
  {
    id: 3,
    route: '/schedule',
    corner: 'top-right',
    code: 'FRAGMENT_03 // BITMASK',
    title: '03 — OVERLAY RECONSTRUCTION',
  },
  {
    id: 4,
    route: '/settings',
    corner: 'top-left',
    code: 'FRAGMENT_04 // INTERCEPT',
    title: '04 — CARRIER WAVE',
  },
];

// 4x4 bitmasks for Puzzle 3 (LAYER_A XOR LAYER_B = target)
const XOR_LAYER_A = [
  1, 0, 0, 1,
  0, 1, 1, 0,
  0, 1, 0, 0,
  1, 0, 0, 1,
];
const XOR_LAYER_B = [
  1, 1, 0, 0,
  0, 1, 0, 1,
  0, 0, 1, 0,
  0, 0, 1, 1,
];
const XOR_TARGET = XOR_LAYER_A.map((v, i) => v ^ XOR_LAYER_B[i]);

/**
 * Cross-page ARG clues planted quietly in corners of other tabs.
 * Only visible once the ARG is active, and clicking one opens a tiny stark inspection card.
 */
const HIDDEN_ROUTE_CLUES = [
  {
    id: 'clue-1a',
    route: '/changelog',
    corner: 'bottom-right',
    tag: '01 // I R',
    detail: 'ARCHIVE RESIDUE [PART I OF III]\nSEGMENT: I R\nSHIFT: -3',
  },
  {
    id: 'clue-1b',
    route: '/inventory',
    corner: 'bottom-left',
    tag: '02 // U H',
    detail: 'ARCHIVE RESIDUE [PART II OF III]\nSEGMENT: U H\nSHIFT: -3',
  },
  {
    id: 'clue-1c',
    route: '/want-list',
    corner: 'bottom-right',
    tag: '03 // V W',
    detail: 'ARCHIVE RESIDUE [PART III OF III]\nSEGMENT: V W\nSHIFT: -3',
  },
  {
    id: 'clue-2a',
    route: '/',
    corner: 'bottom-left',
    tag: 'DRIFT // N:41°',
    detail: 'TELEMETRY DRIFT LOG\nLATITUDE DEGREE (α) = 41',
  },
  {
    id: 'clue-2b',
    route: '/deckbuilder',
    corner: 'bottom-right',
    tag: 'DRIFT // W:71°',
    detail: 'TELEMETRY DRIFT LOG\nLONGITUDE DEGREE (β) = 71',
  },
  {
    id: 'clue-3a',
    route: '/mirror-grinder',
    corner: 'bottom-left',
    tag: 'MASK_A [4x4]',
    grid: XOR_LAYER_A,
    detail: 'OVERLAY LAYER_A (USE WITH LAYER_B ON /identities)',
  },
  {
    id: 'clue-3b',
    route: '/identities',
    corner: 'bottom-left',
    tag: 'MASK_B [4x4]',
    grid: XOR_LAYER_B,
    detail: 'OVERLAY LAYER_B (USE WITH LAYER_A ON /mirror-grinder)',
  },
  {
    id: 'clue-4a',
    route: '/ego',
    corner: 'bottom-right',
    tag: 'SIG // MORSE-5',
    detail: 'INTERCEPT METADATA\nENCODING: INTERNATIONAL MORSE\nLENGTH: 5 LETTERS\nTERMINAL: /settings',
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

/* ── PUZZLE 1: Multi-Page Dead-Drop Caesar(-3) Cipher ("FOREST") ─────────────────── */
function PuzzleDeadDropCipher({ onSolved }) {
  const [input, setInput] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleaned = input.trim().toUpperCase().replace(/[^A-Z]/g, '');
    if (cleaned === 'FOREST') {
      onSolved();
    } else {
      setError('KEY REJECTED.');
      setTimeout(() => setError(''), 1800);
    }
  };

  return (
    <div className="space-y-4">
      <div className="border border-white/30 bg-black p-4 space-y-2 text-[11px] text-neutral-300 tracking-[0.16em] leading-relaxed">
        <p className="text-white font-bold">MISSING 6-LETTER RECORD:</p>
        <p>I. &nbsp;&nbsp;WHERE PAST VERSIONS ARE LOGGED &nbsp;→ [? ?]</p>
        <p>II. &nbsp;WHERE SUPPLIES ARE COUNTED &nbsp;&nbsp;&nbsp;&nbsp;→ [? ?]</p>
        <p>III. WHERE UNOWNED TARGETS WAIT &nbsp;&nbsp;&nbsp;&nbsp;→ [? ?]</p>
        <p className="text-neutral-500 pt-1 text-[10px]">
          CONCATENATE I + II + III, THEN SHIFT EACH LETTER BACK BY 3.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="DECODED 6-LETTER KEY..."
          autoFocus
          className="w-full bg-black border-2 border-white/60 focus:border-white px-3 py-2.5 text-sm text-white tracking-[0.22em] uppercase outline-none"
        />
        {error && <p className="text-[11px] text-white tracking-[0.2em]">{error}</p>}
        <button
          type="submit"
          className="w-full py-2.5 bg-white text-black font-bold text-xs tracking-[0.25em] uppercase hover:bg-neutral-200 cursor-pointer"
        >
          [VERIFY KEY]
        </button>
      </form>
    </div>
  );
}

/* ── PUZZLE 2: Multi-Page Coordinate Triangulation (α=41, β=71, γ=74) ────────────── */
function PuzzleTriangulation({ onSolved }) {
  const [alpha, setAlpha] = useState(0);
  const [beta, setBeta] = useState(0);
  const [gamma, setGamma] = useState(0);

  const isSolved = alpha === 41 && beta === 71 && gamma === 74;

  return (
    <div className="space-y-4">
      <div className="border border-white/30 bg-black p-4 space-y-1.5 text-[11px] text-neutral-300 tracking-[0.16em]">
        <p className="text-white font-bold">TRIANGULATE DEAD ZONE:</p>
        <p>α = NORTH DRIFT (CHECK DASHBOARD)</p>
        <p>β = WEST DRIFT (CHECK DECK BUILDER)</p>
        <p>γ = α + β − 38</p>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'α (N)', val: alpha, set: setAlpha },
          { label: 'β (W)', val: beta, set: setBeta },
          { label: 'γ (CALC)', val: gamma, set: setGamma },
        ].map(({ label, val, set }) => (
          <div key={label} className="border border-neutral-700 bg-black p-3 text-center space-y-2">
            <div className="text-[10px] text-neutral-400 tracking-[0.2em]">{label}</div>
            <input
              type="number"
              min={0}
              max={99}
              value={val}
              onChange={(e) => set(Math.max(0, Math.min(99, parseInt(e.target.value, 10) || 0)))}
              className="w-full bg-black border border-white/50 focus:border-white text-center text-lg text-white py-1 outline-none"
            />
          </div>
        ))}
      </div>

      <button
        type="button"
        disabled={!isSolved}
        onClick={onSolved}
        className={`w-full py-2.5 text-xs font-bold tracking-[0.25em] uppercase border-2 ${
          isSolved
            ? 'bg-white text-black border-white cursor-pointer hover:bg-neutral-200'
            : 'bg-black text-neutral-600 border-neutral-800 cursor-not-allowed'
        }`}
      >
        {isSolved ? '[LOCK COORDINATES]' : '[COORDINATES UNRESOLVED]'}
      </button>
    </div>
  );
}

/* ── PUZZLE 3: Multi-Page 4x4 Binary XOR Mask Reconstruction ─────────────────────── */
function PuzzleXorBitmask({ onSolved }) {
  const [cells, setCells] = useState(() => Array(16).fill(0));
  const [error, setError] = useState('');

  const toggleCell = (idx) => {
    setCells((prev) => {
      const next = [...prev];
      next[idx] = next[idx] ? 0 : 1;
      return next;
    });
  };

  const handleCheck = () => {
    const match = cells.every((v, i) => v === XOR_TARGET[i]);
    if (match) {
      onSolved();
    } else {
      setError('BITMASK MISMATCH.');
      setTimeout(() => setError(''), 1800);
    }
  };

  return (
    <div className="space-y-4">
      <div className="border border-white/30 bg-black p-3.5 space-y-1 text-[10px] text-neutral-300 tracking-[0.16em]">
        <p className="text-white font-bold">RECONSTRUCT OVERLAY: LAYER_A XOR LAYER_B</p>
        <p className="text-neutral-400">LAYER_A: /mirror-grinder &nbsp;|&nbsp; LAYER_B: /identities</p>
      </div>

      <div className="grid grid-cols-4 gap-1.5 max-w-[208px] mx-auto">
        {cells.map((val, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => toggleCell(idx)}
            className={`w-12 h-12 border-2 cursor-pointer transition-none ${
              val ? 'bg-white border-white' : 'bg-black border-neutral-700 hover:border-neutral-400'
            }`}
          />
        ))}
      </div>

      {error && <p className="text-center text-[11px] text-white tracking-[0.2em]">{error}</p>}

      <button
        type="button"
        onClick={handleCheck}
        className="w-full py-2.5 bg-white text-black font-bold text-xs tracking-[0.25em] uppercase hover:bg-neutral-200 cursor-pointer"
      >
        [COMMIT MASK]
      </button>
    </div>
  );
}

/* ── PUZZLE 4: Real Morse Code Audio + Signal Lamp Intercept ("TREES") ───────────── */
// T: -   R: .-.   E: .   E: .   S: ...
const MORSE_TREES = ['-', '.-.', '.', '.', '...'];

function PuzzleMorseIntercept({ onSolved }) {
  const [input, setInput] = useState('');
  const [error, setError] = useState('');
  const [lampOn, setLampOn] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const timersRef = useRef([]);
  const ctxRef = useRef(null);

  const stopPlayback = useCallback(() => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
    setLampOn(false);
    setIsPlaying(false);
    if (ctxRef.current) {
      try {
        ctxRef.current.close();
      } catch (e) {}
      ctxRef.current = null;
    }
  }, []);

  useEffect(() => stopPlayback, [stopPlayback]);

  const playMorse = (unitMs = 155) => {
    stopPlayback();
    setIsPlaying(true);

    let ctx = null;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        ctx = new AudioCtx();
        ctxRef.current = ctx;
      }
    } catch (e) {}

    let cursorMs = 150;
    const scheduleTone = (startMs, durMs) => {
      const tOn = setTimeout(() => {
        setLampOn(true);
        if (ctx) {
          try {
            const now = ctx.currentTime;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(512, now);
            gain.gain.setValueAtTime(0.001, now);
            gain.gain.linearRampToValueAtTime(0.11, now + 0.01);
            gain.gain.setValueAtTime(0.11, now + Math.max(0.02, durMs / 1000 - 0.015));
            gain.gain.linearRampToValueAtTime(0.0001, now + durMs / 1000);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now);
            osc.stop(now + durMs / 1000 + 0.01);
          } catch (e) {}
        }
      }, startMs);
      const tOff = setTimeout(() => setLampOn(false), startMs + durMs);
      timersRef.current.push(tOn, tOff);
    };

    MORSE_TREES.forEach((letter, lIdx) => {
      letter.split('').forEach((sym, sIdx) => {
        const dur = sym === '-' ? unitMs * 3 : unitMs;
        scheduleTone(cursorMs, dur);
        cursorMs += dur;
        if (sIdx < letter.length - 1) cursorMs += unitMs;
      });
      if (lIdx < MORSE_TREES.length - 1) cursorMs += unitMs * 3.5;
    });

    const tEnd = setTimeout(() => setIsPlaying(false), cursorMs + 250);
    timersRef.current.push(tEnd);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleaned = input.trim().toUpperCase().replace(/[^A-Z]/g, '');
    if (cleaned === 'TREES') {
      stopPlayback();
      onSolved();
    } else {
      setError('TRANSCRIPTION INVALID.');
      setTimeout(() => setError(''), 1800);
    }
  };

  return (
    <div className="space-y-4">
      <div className="border border-white/30 bg-black p-4 flex flex-col items-center gap-3">
        <div className="flex items-center gap-3">
          <div
            className={`w-4 h-4 border border-white ${lampOn ? 'bg-white' : 'bg-black'}`}
          />
          <span className="text-[11px] text-neutral-300 tracking-[0.2em]">
            {isPlaying ? 'TRANSMITTING CARRIER...' : 'UNIDENTIFIED SHORTWAVE SIGNAL'}
          </span>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => playMorse(155)}
            className="px-3 py-1.5 bg-white text-black text-[10px] font-bold tracking-[0.2em] uppercase cursor-pointer hover:bg-neutral-200"
          >
            [PLAY 1.0x]
          </button>
          <button
            type="button"
            onClick={() => playMorse(230)}
            className="px-3 py-1.5 bg-black text-white border border-white/60 text-[10px] font-bold tracking-[0.2em] uppercase cursor-pointer hover:border-white"
          >
            [PLAY 0.7x]
          </button>
        </div>

        <p className="text-[10px] text-neutral-500 tracking-[0.16em]">
          METADATA FILED IN /ego
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="ENTER TRANSCRIPTION..."
          autoFocus
          className="w-full bg-black border-2 border-white/60 focus:border-white px-3 py-2.5 text-sm text-white tracking-[0.22em] uppercase outline-none"
        />
        {error && <p className="text-[11px] text-white tracking-[0.2em]">{error}</p>}
        <button
          type="submit"
          className="w-full py-2.5 bg-white text-black font-bold text-xs tracking-[0.25em] uppercase hover:bg-neutral-200 cursor-pointer"
        >
          [SUBMIT]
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

    // Safety fallback in case audio takes >250ms to fire 'playing'
    const fallbackTimer = setTimeout(triggerConfetti, 250);

    // Creeping sub-bass dread drone fading in as the cheering dies out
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

    // Stark black, ash, charcoal, and bone-white monochrome confetti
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
      // Update every 2nd frame (~30fps analog film grain)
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

      {/* Layer 2 (Foreground Center, BLOCKING the middle of Gaster's face): "you found her!" + Coords + High-Contrast B&W Forest Photo */}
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

        {/* High-contrast, high-background, coarse grainy B&W forest photo — opaque block directly in front of Gaster's face */}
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
            {/* Heavy coarse photocopy/analog grain baked directly onto the forest photo */}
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

        {/* Subtle route-specific whisper appearing much later */}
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

/* ── MAIN OVERLAY LAYER ──────────────────────────────────────────────────────────── */
export default function GasterHeartArgLayer() {
  const location = useLocation();
  const [argActive, setArgActive] = useState(() => isHeartArgActive());
  const [outcome, setOutcome] = useState(() => getGasterOutcome());
  const [collectedShards, setCollectedShards] = useState(() => getCollectedShards());
  const [showForceQuitNotice, setShowForceQuitNotice] = useState(false);
  const [activePuzzleShard, setActivePuzzleShard] = useState(null);
  const [activeClueModal, setActiveClueModal] = useState(null);
  const [showAssembledModal, setShowAssembledModal] = useState(false);
  const [previewRewardOutcome, setPreviewRewardOutcome] = useState(null);

  useEffect(() => {
    window.__previewGasterReward = (route = 'force_quit') => {
      setPreviewRewardOutcome(route === 'completed' ? 'completed' : 'force_quit');
    };
    window.__resetGasterArg = () => {
      clearAllGasterData();
      setPreviewRewardOutcome(null);
      setShowAssembledModal(false);
    };
    return () => {
      delete window.__previewGasterReward;
      delete window.__resetGasterArg;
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

  // Current route's hidden floating upside-down cracked pixel heart shard (if not yet collected)
  const currentShard = argActive
    ? HEART_SHARD_LOCATIONS.find(
        (s) => s.route === location.pathname && !collectedShards.includes(s.id)
      )
    : null;

  // Current route's hidden diegetic ARG clue slip (only while ARG active & not all shards solved)
  const currentClue =
    argActive && collectedShards.length < TOTAL_HEART_SHARDS
      ? HIDDEN_ROUTE_CLUES.find((c) => c.route === location.pathname)
      : null;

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

      {/* 3. Subtle Cross-Page ARG Clue Slips (Bottom Corners) */}
      {currentClue && (
        <button
          type="button"
          onClick={() => setActiveClueModal(currentClue)}
          className={`fixed z-[9400] px-2 py-1 bg-black/80 border border-neutral-800 hover:border-white text-[10px] text-neutral-500 hover:text-white tracking-[0.2em] cursor-pointer select-none opacity-45 hover:opacity-100 ${
            currentClue.corner === 'bottom-left' ? 'bottom-4 left-20 md:left-64' : 'bottom-4 right-5'
          }`}
          style={FLAT_FONT_STYLE}
        >
          {currentClue.tag}
        </button>
      )}

      {/* 4. Subtle Dashboard Progress Vessel (visible once >=1 shard collected) */}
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

      {/* 5. Clue Inspection Micro-Modal */}
      <AnimatePresence>
        {activeClueModal && (
          <div
            className="fixed inset-0 z-[99975] bg-black/88 flex items-center justify-center p-4 select-none"
            style={FLAT_FONT_STYLE}
            onClick={() => setActiveClueModal(null)}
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
                <span className="text-[11px] text-white tracking-[0.22em]">{activeClueModal.tag}</span>
                <button
                  type="button"
                  onClick={() => setActiveClueModal(null)}
                  className="text-xs text-neutral-400 hover:text-white cursor-pointer"
                >
                  [X]
                </button>
              </div>

              {activeClueModal.grid && (
                <div className="grid grid-cols-4 gap-1.5 max-w-[160px] mx-auto py-1">
                  {activeClueModal.grid.map((v, i) => (
                    <div
                      key={i}
                      className={`w-9 h-9 border ${
                        v ? 'bg-white border-white' : 'bg-black border-neutral-800'
                      }`}
                    />
                  ))}
                </div>
              )}

              <pre className="text-[11px] text-neutral-300 tracking-[0.16em] whitespace-pre-wrap leading-relaxed">
                {activeClueModal.detail}
              </pre>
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
                <PuzzleDeadDropCipher onSolved={() => handleShardSolved(1)} />
              )}
              {activePuzzleShard.id === 2 && (
                <PuzzleTriangulation onSolved={() => handleShardSolved(2)} />
              )}
              {activePuzzleShard.id === 3 && (
                <PuzzleXorBitmask onSolved={() => handleShardSolved(3)} />
              )}
              {activePuzzleShard.id === 4 && (
                <PuzzleMorseIntercept onSolved={() => handleShardSolved(4)} />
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
    </>
  );
}
