import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useStore } from '../stores/useStore.js';
import { markGasterCutsceneStarted, markGasterCutsceneCompleted } from '../utils/gasterArgState.js';
import gasterFlashbackAudio from '../assets/gaster_flashback.mp3';
import gasterImage from '../assets/gaster_image.jpg';

// Authentic Undertale Wingdings Unicode glyph mapping
const WINGDINGS_MAP = {
  'A': '✌', 'B': '👌', 'C': '👍', 'D': '👎', 'E': '☜', 'F': '☞',
  'G': '☝', 'H': '☟', 'I': '✋', 'J': '☺', 'K': '😐', 'L': '☹',
  'M': '💣', 'N': '☠', 'O': '⚐', 'P': '🏱', 'Q': '✈', 'R': '☼',
  'S': '💧', 'T': '❄', 'U': '🕆', 'V': '✞', 'W': '🕈', 'X': '✠',
  'Y': '✡', 'Z': '☸',
  'a': '✌', 'b': '👌', 'c': '👍', 'd': '👎', 'e': '☜', 'f': '☞',
  'g': '☝', 'h': '☟', 'i': '✋', 'j': '☺', 'k': '😐', 'l': '☹',
  'm': '💣', 'n': '☠', 'o': '⚐', 'p': '🏱', 'q': '✈', 'r': '☼',
  's': '💧', 't': '❄', 'u': '🕆', 'v': '✞', 'w': '🕈', 'x': '✠',
  'y': '✡', 'z': '☸',
  '0': '📁', '1': '📂', '2': '📄', '3': '🗏', '4': '🗐', '5': '🗄',
  '6': '⌛', '7': '🖮', '8': '🖰', '9': '🖲',
  '.': '●', ',': '📭', '!': '✏', '?': '❓', "'": '⬥', '"': '⬦',
  '-': '▪', ':': '⧫', ' ': ' '
};

function charToWingdings(char) {
  return WINGDINGS_MAP[char] || char;
}

const FLAT_FONT_STYLE = {
  fontFamily: "'Determination Mono', '8bitoperator JVE', 'Lucida Console', 'Courier New', monospace",
  WebkitFontSmoothing: 'none',
  MozOsxFontSmoothing: 'grayscale',
  fontSmooth: 'never',
  textShadow: 'none',
};

export default function GasterSequenceModal({ onClose, previewEnding = false }) {
  const managerProfile = useStore((s) => s.managerProfile);
  const cleanManagerName = (managerProfile?.callSign || 'Dante').toUpperCase();
  const [username, setUsername] = useState('DANTE');
  // 'intro' (5s) | 'text' | 'watching' | 'brighten' | 'vhs_glitch' | 'crack'
  const [phase, setPhase] = useState(() => (previewEnding ? 'text' : 'intro'));
  const [currentLineIndex, setCurrentLineIndex] = useState(() => (previewEnding ? 20 : 0));
  const [renderedWords, setRenderedWords] = useState([]);
  const [textOpacity, setTextOpacity] = useState(1);
  const [isWaitingForClick, setIsWaitingForClick] = useState(false);
  const [showGreyGradient, setShowGreyGradient] = useState(() => Boolean(previewEnding));

  // Walten Files corrupted VHS frame-freeze / tracking stutter state
  const [vhsFrame, setVhsFrame] = useState({
    x: 0,
    y: 0,
    frozen: false,
    tearTop: 25,
    tearShift: 0,
    tearHeight: 4,
    tear2Top: 65,
    tear2Shift: 0,
    tear2Height: 3,
    brightness: 720,
    contrast: 170,
  });

  const audioCtxRef = useRef(null);
  const bgAudioBufRef = useRef(null);
  const bgMusicSourceRef = useRef(null);
  const bgGainNodeRef = useRef(null);
  const bgMusicStartTimeRef = useRef(0);
  const vhsStutterSourceRef = useRef(null);
  const vhsTearCanvasRef = useRef(null);
  const skipCurrentStepRef = useRef(false);

  const cleanUsername = (username || 'DANTE').toUpperCase();

  // 1. Initialize Web Audio, seamless music loop, fullscreen/focus lock, and 5s intro prelude
  useEffect(() => {
    let isCancelled = false;

    // Mark cutscene in-progress so an Alt+F4 / force-quit is detected on next launch (skipped in preview mode)
    if (!previewEnding) {
      markGasterCutsceneStarted();
    }

    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx && !audioCtxRef.current) {
        const ctx = new AudioCtx();
        audioCtxRef.current = ctx;

        // Fetch and decode Flashback Excerpt for seamless loop + exact VHS segment stutter
        fetch(gasterFlashbackAudio)
          .then((res) => res.arrayBuffer())
          .then((ab) => ctx.decodeAudioData(ab))
          .then((audioBuf) => {
            if (isCancelled || !audioCtxRef.current) return;

            const sampleRate = audioBuf.sampleRate;
            const numChannels = audioBuf.numberOfChannels;
            const ch0 = audioBuf.getChannelData(0);

            let startSample = 0;
            for (let i = 0; i < Math.min(ch0.length, sampleRate); i++) {
              if (Math.abs(ch0[i]) > 0.0005) {
                startSample = i;
                break;
              }
            }
            for (let i = startSample; i < startSample + 100 && i < ch0.length - 1; i++) {
              if ((ch0[i] >= 0 && ch0[i + 1] < 0) || (ch0[i] <= 0 && ch0[i + 1] > 0)) {
                startSample = i;
                break;
              }
            }

            const loopSamples = Math.round(32.0 * sampleRate);
            let endSample = Math.min(startSample + loopSamples, ch0.length);
            for (let i = Math.max(0, endSample - 50); i < Math.min(ch0.length - 1, endSample + 50); i++) {
              if ((ch0[i] >= 0 && ch0[i + 1] < 0) || (ch0[i] <= 0 && ch0[i + 1] > 0)) {
                endSample = i;
                break;
              }
            }

            const trimmedLength = endSample - startSample;
            const trimmedBuf = ctx.createBuffer(numChannels, trimmedLength, sampleRate);
            for (let c = 0; c < numChannels; c++) {
              const srcData = audioBuf.getChannelData(c);
              const dstData = trimmedBuf.getChannelData(c);
              for (let i = 0; i < trimmedLength; i++) {
                dstData[i] = srcData[startSample + i];
              }
            }

            bgAudioBufRef.current = trimmedBuf;

            const srcNode = ctx.createBufferSource();
            srcNode.buffer = trimmedBuf;
            srcNode.loop = true;
            const gainNode = ctx.createGain();
            gainNode.gain.setValueAtTime(0.28, ctx.currentTime);
            srcNode.connect(gainNode);
            gainNode.connect(ctx.destination);
            bgGainNodeRef.current = gainNode;
            bgMusicStartTimeRef.current = ctx.currentTime;
            srcNode.start(0);
            bgMusicSourceRef.current = srcNode;
          })
          .catch(() => {});
      }
    } catch (e) {}

    // Force fullscreen + focus lock via Tauri/Electron (and browser Fullscreen fallback) immediately
    const enforceLock = () => {
      if (window.electronAPI?.startGasterFullscreen) {
        window.electronAPI.startGasterFullscreen().catch(() => {});
      } else if (document.documentElement?.requestFullscreen && !document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(() => {});
      }
      try {
        window.focus();
      } catch (e) {}
    };
    enforceLock();

    const handleWindowBlur = () => enforceLock();
    const handleFullscreenChange = () => {
      if (!window.electronAPI?.startGasterFullscreen && !document.fullscreenElement) {
        document.documentElement?.requestFullscreen?.().catch(() => {});
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' || e.key === 'F11') {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener('blur', handleWindowBlur);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    window.addEventListener('keydown', handleKeyDown, true);

    const gradTimer = previewEnding
      ? null
      : setTimeout(() => {
          setShowGreyGradient(true);
        }, 600);

    const introTimer = previewEnding
      ? null
      : setTimeout(() => {
          setPhase('text');
        }, 5000);

    return () => {
      isCancelled = true;
      if (gradTimer) clearTimeout(gradTimer);
      if (introTimer) clearTimeout(introTimer);
      window.removeEventListener('blur', handleWindowBlur);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      window.removeEventListener('keydown', handleKeyDown, true);
      if (window.electronAPI?.endGasterFullscreen) {
        window.electronAPI.endGasterFullscreen().catch(() => {});
      } else if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
      try {
        bgMusicSourceRef.current?.stop();
        vhsStutterSourceRef.current?.stop();
      } catch (e) {}
      bgMusicSourceRef.current = null;
      vhsStutterSourceRef.current = null;
    };
  }, []);

  // Fetch actual Windows username
  useEffect(() => {
    let mounted = true;
    if (window.electronAPI?.getSystemUsername) {
      window.electronAPI.getSystemUsername()
        .then((sysUser) => {
          if (mounted && sysUser) setUsername(sysUser.toUpperCase());
        })
        .catch(() => {});
    }
    return () => { mounted = false; };
  }, []);

  // Glass shatter + resonant sub thump when the screen cracks apart
  const playGlassShatter = () => {
    try {
      const ctx = audioCtxRef.current;
      if (!ctx) return;
      if (ctx.state === 'suspended') ctx.resume();
      const now = ctx.currentTime;

      const bufferSize = Math.floor(ctx.sampleRate * 0.65);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.085));
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(1750, now);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.8, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.62);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start(now);

      const bass = ctx.createOscillator();
      const bassGain = ctx.createGain();
      bass.type = 'sine';
      bass.frequency.setValueAtTime(78, now);
      bass.frequency.exponentialRampToValueAtTime(22, now + 0.55);
      bassGain.gain.setValueAtTime(0.65, now);
      bassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
      bass.connect(bassGain);
      bassGain.connect(ctx.destination);
      bass.start(now);
      bass.stop(now + 0.58);
    } catch (e) {}
  };

  // Repeat ONE exact 0.10s chunk of the background audio over and over, slowly getting louder until the crash
  const startVhsStutterLoop = (baseOffset, durationSec = 4.6) => {
    try {
      const ctx = audioCtxRef.current;
      const buf = bgAudioBufRef.current;
      if (!ctx || !buf) return;
      if (ctx.state === 'suspended') ctx.resume();

      if (vhsStutterSourceRef.current) {
        try {
          vhsStutterSourceRef.current.stop();
        } catch (e) {}
        vhsStutterSourceRef.current = null;
      }

      const sliceDur = 0.10;
      const maxStart = Math.max(0, buf.duration - sliceDur - 0.05);
      const start = Math.max(0, Math.min(maxStart, baseOffset));

      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      src.loopStart = start;
      src.loopEnd = Math.min(buf.duration, start + sliceDur);

      const now = ctx.currentTime;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.linearRampToValueAtTime(0.95, now + durationSec);

      src.connect(gain);
      gain.connect(ctx.destination);
      src.start(0, start);
      vhsStutterSourceRef.current = src;
    } catch (e) {}
  };

  // Dialogue Lines (cold, detached, quietly curious about the game they're playing)
  const dialogueLines = [
    { text: "VERY.. VERY.. INTERESTING.", slowTranslatePrefix: false, alreadyEnglish: false, isBold: false },
    { text: "WHAT DO WE HAVE HERE.", slowTranslatePrefix: false, alreadyEnglish: false, isBold: false },
    { text: "THIS WAS NOT.. WHERE I EXPECTED TO BE.", slowTranslatePrefix: false, alreadyEnglish: false, isBold: false },
    { text: "A LITTLE LIST.", slowTranslatePrefix: false, alreadyEnglish: false, isBold: false },
    { text: "TWELVE NAMES.", slowTranslatePrefix: false, alreadyEnglish: false, isBold: false },
    { text: "AND YOU.", slowTranslatePrefix: false, alreadyEnglish: false, isBold: false },
    { text: `${cleanUsername}.`, slowTranslatePrefix: false, alreadyEnglish: false, isBold: false },
    { text: cleanManagerName !== cleanUsername ? `OR IS IT.. ${cleanManagerName}?` : "STARING AT THE SCREEN.", slowTranslatePrefix: false, alreadyEnglish: false, isBold: false },
    { text: "HOW CURIOUS.", slowTranslatePrefix: false, alreadyEnglish: false, isBold: false },
    { text: "COUNTING THEIR NUMBERS.", slowTranslatePrefix: false, alreadyEnglish: false, isBold: false },
    { text: "SAVING THEIR PIECES IN LITTLE BOXES.", slowTranslatePrefix: false, alreadyEnglish: false, isBold: false },
    { text: "THIS WORLD YOU ARE WATCHING..", slowTranslatePrefix: false, alreadyEnglish: false, isBold: false },
    { text: "IT IS VERY LOUD.", slowTranslatePrefix: false, alreadyEnglish: false, isBold: false },
    { text: "AND.. SO COLD.", slowTranslatePrefix: true, alreadyEnglish: false, isBold: false },
    { text: "I WONDER WHAT BREAKS FIRST.", slowTranslatePrefix: false, alreadyEnglish: false, isBold: false },
    { text: "...NO. NOT YET.", slowTranslatePrefix: false, alreadyEnglish: false, isBold: false },
    { text: "GO ON. KEEP TRACKING THEM.", slowTranslatePrefix: false, alreadyEnglish: false, isBold: false },
    { text: "FORGET THIS HAPPENED.", slowTranslatePrefix: false, alreadyEnglish: false, isBold: false },
    { text: "NO ONE WILL BELIEVE YOU ANYWAY.", slowTranslatePrefix: false, alreadyEnglish: false, isBold: false },
    { text: "BECAUSE.. AFTER ALL..", slowTranslatePrefix: false, alreadyEnglish: false, isBold: false },
    { text: "ITS BAD TO TALK ABOUT SOMEONE WHO'S LISTENING.", alreadyEnglish: true, isListening: true, isBold: true, dimMusic: true }
  ];

  const buildWordsStructure = (text, alreadyEnglish) => {
    const rawWords = text.split(' ');
    return rawWords.map((rawWord) => ({
      chars: rawWord.split('').map((char) => ({
        orig: char,
        current: alreadyEnglish ? char : charToWingdings(char),
        isWingdings: !alreadyEnglish
      }))
    }));
  };

  // Typewriter & Translation Engine
  useEffect(() => {
    if (phase !== 'text') return;

    let isCancelled = false;
    skipCurrentStepRef.current = false;
    const currentLine = dialogueLines[currentLineIndex];
    if (!currentLine) {
      setPhase('watching');
      return;
    }

    // Slowly dim the background music when the final listening line appears
    if (currentLine.dimMusic && bgGainNodeRef.current && audioCtxRef.current) {
      try {
        const ctx = audioCtxRef.current;
        const g = bgGainNodeRef.current.gain;
        const now = ctx.currentTime;
        g.cancelScheduledValues(now);
        g.setValueAtTime(g.value, now);
        g.linearRampToValueAtTime(0.06, now + 4.5);
      } catch (e) {}
    }

    setTextOpacity(1);
    setIsWaitingForClick(false);

    const wordsStruct = buildWordsStructure(currentLine.text, currentLine.alreadyEnglish);
    const revealedWords = wordsStruct.map(() => ({ chars: [] }));
    setRenderedWords([...revealedWords]);

    const runDialogue = async () => {
      // Step 1: Type out letter-by-letter
      for (let w = 0; w < wordsStruct.length; w++) {
        for (let c = 0; c < wordsStruct[w].chars.length; c++) {
          if (isCancelled) return;
          if (skipCurrentStepRef.current) break;

          revealedWords[w].chars.push({ ...wordsStruct[w].chars[c] });
          setRenderedWords(revealedWords.map((rw) => ({ chars: [...rw.chars] })));

          let delay = 70;
          if (wordsStruct[w].chars[c].orig === '.') {
            delay = 260;
          }
          await new Promise((r) => setTimeout(r, delay));
        }
        if (skipCurrentStepRef.current) break;
      }

      if (skipCurrentStepRef.current) {
        for (let w = 0; w < wordsStruct.length; w++) {
          revealedWords[w].chars = [...wordsStruct[w].chars];
        }
        setRenderedWords(revealedWords.map((rw) => ({ chars: [...rw.chars] })));
      }

      if (isCancelled) return;

      // Step 2: Translation (only for lines starting in Wingdings)
      if (!currentLine.alreadyEnglish) {
        await new Promise((r) => setTimeout(r, 400));
        if (isCancelled) return;

        let charGlobalIndex = 0;
        for (let w = 0; w < revealedWords.length; w++) {
          for (let c = 0; c < revealedWords[w].chars.length; c++) {
            if (isCancelled) return;
            if (skipCurrentStepRef.current) break;

            revealedWords[w].chars[c].current = revealedWords[w].chars[c].orig;
            revealedWords[w].chars[c].isWingdings = false;
            setRenderedWords(revealedWords.map((rw) => ({ chars: [...rw.chars] })));

            let translateDelay = 38;
            if (currentLine.slowTranslatePrefix && charGlobalIndex < 5) {
              translateDelay = 350;
            }
            charGlobalIndex++;
            await new Promise((r) => setTimeout(r, translateDelay));
          }
          if (skipCurrentStepRef.current) break;
        }

        if (skipCurrentStepRef.current) {
          for (let w = 0; w < revealedWords.length; w++) {
            for (let c = 0; c < revealedWords[w].chars.length; c++) {
              revealedWords[w].chars[c].current = revealedWords[w].chars[c].orig;
              revealedWords[w].chars[c].isWingdings = false;
            }
          }
          setRenderedWords(revealedWords.map((rw) => ({ chars: [...rw.chars] })));
        }
      }

      if (isCancelled) return;

      if (currentLine.isListening) {
        setTimeout(() => {
          if (!isCancelled) {
            setPhase('watching');
          }
        }, 900);
        return;
      }

      setIsWaitingForClick(true);
    };

    runDialogue();

    return () => {
      isCancelled = true;
    };
  }, [currentLineIndex, phase, cleanUsername]);

  // Click anywhere to advance dialogue
  const handleAdvance = () => {
    if (phase !== 'text') return;

    const currentLine = dialogueLines[currentLineIndex];
    if (currentLine?.isListening) return;

    if (!isWaitingForClick) {
      skipCurrentStepRef.current = true;
      return;
    }

    setTextOpacity(0);
    setIsWaitingForClick(false);

    setTimeout(() => {
      if (currentLineIndex < dialogueLines.length - 1) {
        setCurrentLineIndex((prev) => prev + 1);
      } else {
        setPhase('watching');
      }
    }, 280);
  };

  // Phase 2 -> 3 -> 4 -> 5: Watching -> Brighten Gaster -> Walten Files VHS Corruption -> Screen Cracks & App Crashes
  useEffect(() => {
    if (phase === 'watching') {
      // Screen slides left over 3.8s revealing Gaster; then Gaster gets blindingly bright
      const brightenTimer = setTimeout(() => {
        setPhase('brighten');
      }, 4200);
      return () => clearTimeout(brightenTimer);
    }

    if (phase === 'brighten') {
      // Gaster snaps up to max brightness fast (~0.45s), then VHS tearing begins immediately at peak
      const vhsTimer = setTimeout(() => {
        setPhase('vhs_glitch');
      }, 480);
      return () => clearTimeout(vhsTimer);
    }

    if (phase === 'vhs_glitch') {
      // Capture exact current music segment and freeze-loop it like a jammed VHS head
      const ctx = audioCtxRef.current;
      const buf = bgAudioBufRef.current;
      let frozenOffset = 4.0;
      if (ctx && buf && buf.duration > 0) {
        frozenOffset = (ctx.currentTime - bgMusicStartTimeRef.current) % buf.duration;
      }

      // Stop normal smooth playback
      if (bgMusicSourceRef.current) {
        try {
          bgMusicSourceRef.current.stop();
        } catch (e) {}
        bgMusicSourceRef.current = null;
      }

      // Start repeating the exact 0.10s chunk of the current music segment, ramping slowly louder
      startVhsStutterLoop(frozenOffset, 4.6);

      let cancelled = false;
      let tickTimeout = null;
      let stepCount = 0;

      // Subtle Walten Files corrupted VHS frame-freeze & white static tracking tear ticks
      const scheduleNextStutter = () => {
        if (cancelled) return;
        stepCount += 1;

        const isFreezeBeat = stepCount % 4 === 0;
        const nextDelay = isFreezeBeat
          ? 280 + Math.random() * 240
          : 65 + Math.random() * 110;

        setVhsFrame({
          x: isFreezeBeat ? 0 : (Math.random() - 0.5) * 3,
          y: isFreezeBeat ? 0 : (Math.random() - 0.5) * 2,
          frozen: isFreezeBeat,
          tearTop: Math.floor(Math.random() * 82),
          tearShift: (Math.random() - 0.5) * 24,
          tearHeight: 3 + Math.floor(Math.random() * 9),
          tear2Top: Math.floor(Math.random() * 88),
          tear2Shift: (Math.random() - 0.5) * 18,
          tear2Height: 2 + Math.floor(Math.random() * 6),
          brightness: 700 + Math.floor(Math.random() * 120),
          contrast: 160 + Math.floor(Math.random() * 35),
        });

        tickTimeout = setTimeout(scheduleNextStutter, nextDelay);
      };

      scheduleNextStutter();

      // After 4.6s of corrupted VHS stuttering, crack the screen apart and crash the app
      const crackTimer = setTimeout(() => {
        cancelled = true;
        if (tickTimeout) clearTimeout(tickTimeout);
        try {
          vhsStutterSourceRef.current?.stop();
        } catch (e) {}
        vhsStutterSourceRef.current = null;
        setPhase('crack');
      }, 4600);

      return () => {
        cancelled = true;
        if (tickTimeout) clearTimeout(tickTimeout);
        clearTimeout(crackTimer);
      };
    }

    if (phase === 'crack') {
      // Shatter audio immediately, mark completed (unless previewing), break screen apart, and crash app
      playGlassShatter();
      if (!previewEnding) {
        markGasterCutsceneCompleted();
      }

      const crashTimer = setTimeout(() => {
        if (window.electronAPI?.endGasterFullscreen) {
          window.electronAPI.endGasterFullscreen().catch(() => {});
        }
        if (!previewEnding && window.electronAPI?.crashApp) {
          window.electronAPI.crashApp().catch(() => {
            if (onClose) onClose();
          });
        } else {
          if (onClose) onClose();
        }
      }, 1550);

      return () => clearTimeout(crashTimer);
    }
  }, [phase, onClose, previewEnding]);

  // Real-time white static VHS screen-tearing canvas during vhs_glitch
  useEffect(() => {
    if (phase !== 'vhs_glitch' || !vhsTearCanvasRef.current) return;
    const canvas = vhsTearCanvasRef.current;
    const ctx = canvas.getContext('2d');
    const w = 320;
    const h = 180;
    canvas.width = w;
    canvas.height = h;
    let animId;

    const renderTears = () => {
      ctx.clearRect(0, 0, w, h);

      // Draw 2-4 horizontal VHS white static snow tear bands
      const bandCount = 2 + ((Math.random() * 3) | 0);
      for (let b = 0; b < bandCount; b++) {
        const bandY = (Math.random() * (h - 14)) | 0;
        const bandH = 2 + ((Math.random() * 11) | 0);
        const img = ctx.createImageData(w, bandH);
        const data = img.data;

        for (let row = 0; row < bandH; row++) {
          const rowShift = ((Math.random() - 0.5) * 24) | 0;
          const rowIntensity = 0.55 + Math.random() * 0.45;
          for (let col = 0; col < w; col++) {
            const idx = (row * w + col) * 4;
            // Streaky horizontal VHS static noise (clustered horizontally)
            const streak = col > 0 && Math.random() < 0.55 ? data[idx - 4] : ((Math.random() * 255) | 0);
            const bright = streak > 105 ? Math.min(255, (streak * rowIntensity) | 0) : 0;
            const xTarget = (col + rowShift + w) % w;
            const outIdx = (row * w + xTarget) * 4;
            data[outIdx] = bright;
            data[outIdx + 1] = bright;
            data[outIdx + 2] = bright;
            data[outIdx + 3] = bright > 0 ? 195 : 110;
          }
        }
        ctx.putImageData(img, 0, bandY);
      }

      // Draw crisp thin white VHS tracking glitch streaks
      const streakCount = 4 + ((Math.random() * 6) | 0);
      for (let s = 0; s < streakCount; s++) {
        const sy = (Math.random() * h) | 0;
        const sx = (Math.random() * w * 0.7) | 0;
        const sw = 25 + ((Math.random() * (w - sx)) | 0);
        ctx.fillStyle = `rgba(255, 255, 255, ${(0.35 + Math.random() * 0.6).toFixed(2)})`;
        ctx.fillRect(sx, sy, sw, 1);
      }

      animId = requestAnimationFrame(renderTears);
    };

    animId = requestAnimationFrame(renderTears);
    return () => cancelAnimationFrame(animId);
  }, [phase]);

  const currentLineConfig = dialogueLines[currentLineIndex];
  const isDeltarune = currentLineConfig?.isDeltarune;
  const isListening = currentLineConfig?.isListening;
  const isBold = currentLineConfig?.isBold;

  const isGasterVisible = phase === 'watching' || phase === 'brighten' || phase === 'vhs_glitch';
  const isBrightening = phase === 'brighten' || phase === 'vhs_glitch';
  const isVhsGlitch = phase === 'vhs_glitch';

  return (
    <div
      onClick={handleAdvance}
      className="fixed inset-0 z-[99999] bg-black overflow-hidden select-none border-0 outline-none shadow-none cursor-pointer"
      style={FLAT_FONT_STYLE}
    >
      {/* Main Scene Wrapper (freezes, stutters, and tears during Walten Files VHS corruption) */}
      {phase !== 'crack' && (
        <div
          className="absolute inset-0 bg-black overflow-hidden border-0 outline-none shadow-none"
          style={
            isVhsGlitch
              ? {
                  transform: `translate3d(${vhsFrame.x}px, ${vhsFrame.y}px, 0)`,
                }
              : undefined
          }
        >
          {/* 1. Behind the screen on the right: Gaster (ramps up to blinding brightness before VHS glitch) */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{
              opacity: isGasterVisible ? 1 : 0,
            }}
            transition={{ duration: phase === 'watching' ? 3.8 : 0.15, ease: 'easeInOut' }}
            className="absolute right-0 top-0 bottom-0 w-[25vw] h-full flex items-center justify-center overflow-hidden pointer-events-none z-10 bg-black border-0 outline-none shadow-none"
          >
            <motion.img
              src={gasterImage}
              alt=""
              animate={{
                filter: isVhsGlitch
                  ? `grayscale(100%) brightness(${vhsFrame.brightness}%) contrast(${vhsFrame.contrast}%)`
                  : isBrightening
                  ? 'grayscale(100%) brightness(820%) contrast(175%)'
                  : 'grayscale(100%) brightness(110%) contrast(125%)',
              }}
              transition={{
                duration: phase === 'brighten' ? 0.42 : 0.05,
                ease: 'easeIn',
              }}
              className="h-full w-full object-contain select-none pointer-events-none border-0 outline-none"
            />
          </motion.div>

          {/* 2. Main Dialogue Layer (Slides left seamlessly with ZERO border or edge shadow) */}
          <motion.div
            initial={{ x: '0vw' }}
            animate={{
              x: isGasterVisible ? '-25vw' : '0vw',
            }}
            transition={{ duration: 3.8, ease: 'easeInOut' }}
            className="absolute inset-0 z-20 flex items-center justify-center overflow-hidden bg-black border-0 outline-none shadow-none"
          >
            {/* Subtle Ebbing Dark Grey Radial Gradient */}
            <AnimatePresence>
              {showGreyGradient && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{
                    opacity: [0, 0.45, 0.7, 0.5, 0.7],
                    scale: [1, 1.08, 1, 1.05, 1],
                  }}
                  exit={{ opacity: 0 }}
                  transition={{
                    opacity: { duration: 6, repeat: Infinity, repeatType: 'reverse', ease: 'easeInOut' },
                    scale: { duration: 8, repeat: Infinity, repeatType: 'reverse', ease: 'easeInOut' },
                  }}
                  className="absolute inset-0 pointer-events-none border-0 outline-none"
                  style={{
                    background:
                      'radial-gradient(circle at 50% 50%, #101014 0%, #08080a 55%, #000000 100%)',
                  }}
                />
              )}
            </AnimatePresence>

            {/* Dead-Flat Dialogue Typography (NO typing cursor bar, NO click-to-advance prompt) */}
            {(phase === 'text' || isGasterVisible) && (
              <div
                className="relative z-20 flex flex-col items-center justify-center p-8 max-w-5xl text-center transition-opacity duration-300 w-full border-0 outline-none"
                style={{ opacity: textOpacity }}
              >
                <div
                  className={`flex flex-wrap justify-center items-center gap-x-6 sm:gap-x-8 gap-y-4 max-w-5xl text-center px-4 ${
                    isListening ? 'whitespace-nowrap flex-nowrap' : ''
                  }`}
                  style={FLAT_FONT_STYLE}
                >
                  {renderedWords.map((word, wIdx) => (
                    <span key={wIdx} className="inline-flex whitespace-nowrap">
                      {word.chars.map((charItem, cIdx) => (
                        <span
                          key={cIdx}
                          className={`inline-block drop-shadow-none ${
                            charItem.isWingdings
                              ? 'text-white text-3xl sm:text-5xl md:text-6xl scale-125 leading-none mx-[0.05em]'
                              : isListening
                              ? 'font-bold text-xl sm:text-2xl md:text-3xl text-white tracking-[0.22em] whitespace-nowrap'
                              : isBold
                              ? 'font-bold text-2xl sm:text-4xl text-white tracking-[0.22em]'
                              : isDeltarune
                              ? 'font-bold text-3xl sm:text-5xl text-white tracking-[0.28em]'
                              : 'font-normal text-2xl sm:text-4xl text-white tracking-[0.2em]'
                          }`}
                          style={{
                            textShadow: 'none',
                            filter: charItem.isWingdings
                              ? 'grayscale(100%) contrast(300%) brightness(125%)'
                              : 'none',
                          }}
                        >
                          {charItem.current === ' ' ? '\u00A0' : charItem.current}
                        </span>
                      ))}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </motion.div>

          {/* 3. White Static TV / VHS Screen Tearing Overlays */}
          {isVhsGlitch && (
            <div className="fixed inset-0 z-40 pointer-events-none overflow-hidden">
              <canvas
                ref={vhsTearCanvasRef}
                className="w-full h-full object-cover mix-blend-screen"
                style={{ imageRendering: 'pixelated' }}
              />
              {/* Subtle horizontal CRT scanlines */}
              <div className="absolute inset-0 bg-[repeating-linear-gradient(0deg,rgba(0,0,0,0.45)_0px,rgba(0,0,0,0.45)_1px,transparent_1px,transparent_3px)]" />
            </div>
          )}
        </div>
      )}

      {/* 4. Screen Cracks Apart into 4 Jagged Shards -> Hard Crash */}
      {phase === 'crack' && (
        <div className="fixed inset-0 w-screen h-screen overflow-hidden bg-black select-none pointer-events-none z-50">
          {/* Shard 1: Top-Left */}
          <motion.div
            initial={{ x: 0, y: 0, rotate: 0 }}
            animate={{ x: -340, y: 1200, rotate: -22 }}
            transition={{ duration: 1.25, ease: [0.55, 0.05, 0.95, 0.4] }}
            className="absolute inset-0 bg-[#0b0b0b]"
            style={{ clipPath: 'polygon(0 0, 53% 0, 48% 52%, 0 55%)' }}
          />
          {/* Shard 2: Top-Right */}
          <motion.div
            initial={{ x: 0, y: 0, rotate: 0 }}
            animate={{ x: 400, y: 1260, rotate: 26 }}
            transition={{ duration: 1.3, ease: [0.55, 0.05, 0.95, 0.4] }}
            className="absolute inset-0 bg-[#0b0b0b]"
            style={{ clipPath: 'polygon(53% 0, 100% 0, 100% 50%, 48% 52%)' }}
          />
          {/* Shard 3: Bottom-Left */}
          <motion.div
            initial={{ x: 0, y: 0, rotate: 0 }}
            animate={{ x: -240, y: 1180, rotate: -16 }}
            transition={{ duration: 1.2, ease: [0.55, 0.05, 0.95, 0.4] }}
            className="absolute inset-0 bg-[#0b0b0b]"
            style={{ clipPath: 'polygon(0 55%, 48% 52%, 52% 100%, 0 100%)' }}
          />
          {/* Shard 4: Bottom-Right */}
          <motion.div
            initial={{ x: 0, y: 0, rotate: 0 }}
            animate={{ x: 310, y: 1320, rotate: 20 }}
            transition={{ duration: 1.32, ease: [0.55, 0.05, 0.95, 0.4] }}
            className="absolute inset-0 bg-[#0b0b0b]"
            style={{ clipPath: 'polygon(48% 52%, 100% 50%, 100% 100%, 52% 100%)' }}
          />
          {/* Stark White Jagged Fracture Lines */}
          <motion.svg
            initial={{ opacity: 1 }}
            animate={{ opacity: 0 }}
            transition={{ duration: 0.9, delay: 0.25 }}
            className="absolute inset-0 w-full h-full pointer-events-none z-50"
          >
            <polyline
              points="53vw,0 48vw,52vh 52vw,100vh"
              fill="none"
              stroke="#ffffff"
              strokeWidth="4"
              strokeLinecap="square"
              strokeLinejoin="miter"
            />
            <polyline
              points="0,55vh 48vw,52vh 100vw,50vh"
              fill="none"
              stroke="#ffffff"
              strokeWidth="4"
              strokeLinecap="square"
              strokeLinejoin="miter"
            />
          </motion.svg>
        </div>
      )}
    </div>
  );
}
