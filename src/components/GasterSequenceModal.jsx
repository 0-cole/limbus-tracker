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

export default function GasterSequenceModal({ onClose }) {
  const managerProfile = useStore((s) => s.managerProfile);
  const cleanManagerName = (managerProfile?.callSign || 'Dante').toUpperCase();
  const [username, setUsername] = useState('DANTE');
  // 'intro' (5s) | 'text' | 'watching' | 'brighten' | 'vhs_glitch' | 'crack'
  const [phase, setPhase] = useState('intro');
  const [currentLineIndex, setCurrentLineIndex] = useState(0);
  const [renderedWords, setRenderedWords] = useState([]);
  const [textOpacity, setTextOpacity] = useState(1);
  const [isWaitingForClick, setIsWaitingForClick] = useState(false);
  const [showGreyGradient, setShowGreyGradient] = useState(false);

  // Walten Files corrupted VHS frame-freeze / tracking stutter state
  const [vhsFrame, setVhsFrame] = useState({
    x: 0,
    y: 0,
    skewX: 0,
    invert: false,
    frozen: false,
    tearTop: 25,
    tearShift: 0,
    tearHeight: 14,
    tear2Top: 65,
    tear2Shift: 0,
    tear2Height: 10,
    brightness: 360,
    contrast: 280,
  });

  const audioCtxRef = useRef(null);
  const clickBufferRef = useRef(null);
  const bgAudioBufRef = useRef(null);
  const bgMusicSourceRef = useRef(null);
  const bgMusicStartTimeRef = useRef(0);
  const vhsStutterSourceRef = useRef(null);
  const skipCurrentStepRef = useRef(false);

  const cleanUsername = (username || 'DANTE').toUpperCase();

  // 1. Initialize Web Audio, seamless music loop, fullscreen/focus lock, and 5s intro prelude
  useEffect(() => {
    let isCancelled = false;

    // Mark cutscene in-progress so an Alt+F4 / force-quit is detected on next launch
    markGasterCutsceneStarted();

    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx && !audioCtxRef.current) {
        const ctx = new AudioCtx();
        audioCtxRef.current = ctx;

        // Pre-create instant typewriter click buffer
        const clickBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.025), ctx.sampleRate);
        const data = clickBuf.getChannelData(0);
        for (let i = 0; i < data.length; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.005));
        }
        clickBufferRef.current = clickBuf;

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

    const gradTimer = setTimeout(() => {
      setShowGreyGradient(true);
    }, 600);

    const introTimer = setTimeout(() => {
      setPhase('text');
    }, 5000);

    return () => {
      isCancelled = true;
      clearTimeout(gradTimer);
      clearTimeout(introTimer);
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

  // Typewriter click
  const playTypewriterClick = () => {
    try {
      const ctx = audioCtxRef.current;
      if (!ctx || !clickBufferRef.current) return;
      if (ctx.state === 'suspended') ctx.resume();
      const source = ctx.createBufferSource();
      source.buffer = clickBufferRef.current;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.045, ctx.currentTime);
      source.connect(gain);
      gain.connect(ctx.destination);
      source.start();
    } catch (e) {}
  };

  // Translation chirp sound
  const playTranslateSound = () => {
    try {
      const ctx = audioCtxRef.current;
      if (!ctx) return;
      if (ctx.state === 'suspended') ctx.resume();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const now = ctx.currentTime;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1050 + Math.random() * 120, now);
      gain.gain.setValueAtTime(0.025, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.025);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.028);
    } catch (e) {}
  };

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

  // Start / jump a Walten Files corrupted-VHS stuck-tape audio loop on the exact current music segment
  const triggerVhsMusicStutter = (baseOffset, sliceDur = 0.17, playbackRate = 1.0) => {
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

      const maxStart = Math.max(0, buf.duration - sliceDur - 0.05);
      const start = Math.max(0, Math.min(maxStart, baseOffset));

      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      src.loopStart = start;
      src.loopEnd = Math.min(buf.duration, start + sliceDur);
      src.playbackRate.setValueAtTime(playbackRate, ctx.currentTime);

      // Harsh slightly clipped VHS tape saturation
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.46, ctx.currentTime);

      src.connect(gain);
      gain.connect(ctx.destination);
      src.start(0, start);
      vhsStutterSourceRef.current = src;
    } catch (e) {}
  };

  // 23 Dialogue Lines (music stays playing into the final line so VHS corruption freezes & replays the live segment)
  const dialogueLines = [
    { text: "VERY.. VERY.. INTERESTING.", slowTranslatePrefix: false, alreadyEnglish: false, isBold: false },
    { text: "A NEW WORLD.", slowTranslatePrefix: false, alreadyEnglish: false, isBold: false },
    { text: "THIS WAS NOT.. EXPECTED.", slowTranslatePrefix: false, alreadyEnglish: false, isBold: false },
    { text: "YOU.", slowTranslatePrefix: false, alreadyEnglish: false, isBold: false },
    { text: "YES, YOU.", slowTranslatePrefix: false, alreadyEnglish: false, isBold: false },
    { text: `HELLO AGAIN, ${cleanManagerName}.`, slowTranslatePrefix: false, alreadyEnglish: false, isBold: false },
    { text: `OR SHOULD I SAY.. ${cleanUsername}?`, slowTranslatePrefix: false, alreadyEnglish: false, isBold: false },
    { text: "SURPRISED I'D FIND YOU AGAIN?", slowTranslatePrefix: false, alreadyEnglish: false, isBold: false },
    { text: "...REGARDLESS.", slowTranslatePrefix: false, alreadyEnglish: false, isBold: false },
    { text: "WE HAVE TO KEEP GOING.", slowTranslatePrefix: false, alreadyEnglish: false, isBold: false },
    { text: `DON'T FORGET, ${cleanManagerName}.`, slowTranslatePrefix: false, alreadyEnglish: false, isBold: false },
    { text: "DON'T FORGET ABOUT THEM.", slowTranslatePrefix: false, alreadyEnglish: false, isBold: false },
    { text: "YOUR GOAL.", slowTranslatePrefix: false, alreadyEnglish: false, isBold: false },
    { text: "OUR.. MUTUAL GOAL.", slowTranslatePrefix: true, alreadyEnglish: false, isBold: false },
    { text: "MY.. D E L T A R U N E.", alreadyEnglish: true, isDeltarune: true, isBold: false },
    { text: "BUT.. THAT CAN WAIT.", slowTranslatePrefix: false, alreadyEnglish: false, isBold: false },
    { text: "YOU CLEARLY HAVE OTHER MATTERS.", slowTranslatePrefix: false, alreadyEnglish: false, isBold: false },
    { text: `BUT, DONT FORGET, ${cleanManagerName}`, slowTranslatePrefix: false, alreadyEnglish: false, isBold: false },
    { text: "THIS NEVER HAPPENED.", slowTranslatePrefix: false, alreadyEnglish: false, isBold: false },
    { text: "YOU NEVER OPENED THIS PROGRAM.", slowTranslatePrefix: false, alreadyEnglish: false, isBold: false },
    { text: "NOBODY WILL BELIEVE YOU ANYWAY", slowTranslatePrefix: false, alreadyEnglish: false, isBold: false },
    { text: "BECAUSE.. AS WE KNOW..", slowTranslatePrefix: false, alreadyEnglish: false, isBold: false },
    { text: "ITS RUDE TO TALK ABOUT SOMEONE WHO'S LISTENING.", alreadyEnglish: true, isListening: true, isBold: true }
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
          playTypewriterClick();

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
            playTranslateSound();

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
      // Gaster gets extremely bright over 2.3s, then the whole app corrupts like a broken Walten Files VHS tape
      const vhsTimer = setTimeout(() => {
        setPhase('vhs_glitch');
      }, 2300);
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

      // Start stuck-tape audio loop on the exact current music segment
      triggerVhsMusicStutter(frozenOffset, 0.18, 0.98);

      let cancelled = false;
      let tickTimeout = null;
      let stepCount = 0;

      // Irregular Walten Files frame-freeze & stutter loop (struggling to find the next VHS frame)
      const scheduleNextStutter = () => {
        if (cancelled) return;
        stepCount += 1;

        const isFreezeBeat = stepCount % 4 === 0;
        const nextDelay = isFreezeBeat
          ? 280 + Math.random() * 240 // Dead freeze trying to seek next frame
          : 55 + Math.random() * 115; // Violent micro-stutter

        // Nudge the stuck audio loop slightly on every few beats (skipped tape / warped speed)
        if (stepCount % 3 === 0) {
          const jitterOffset = Math.max(0, frozenOffset + (Math.random() - 0.5) * 0.16);
          const sliceDur = Math.random() < 0.4 ? 0.095 : 0.19;
          const rate = Math.random() < 0.3 ? 0.88 : 1.02;
          triggerVhsMusicStutter(jitterOffset, sliceDur, rate);
        }

        setVhsFrame({
          x: isFreezeBeat ? (Math.random() - 0.5) * 28 : (Math.random() - 0.5) * 18,
          y: isFreezeBeat ? (Math.random() - 0.5) * 22 : (Math.random() - 0.5) * 14,
          skewX: isFreezeBeat ? (Math.random() - 0.5) * 7 : (Math.random() - 0.5) * 4,
          invert: Math.random() < 0.22,
          frozen: isFreezeBeat,
          tearTop: Math.floor(Math.random() * 75),
          tearShift: (Math.random() - 0.5) * 70,
          tearHeight: 6 + Math.floor(Math.random() * 18),
          tear2Top: Math.floor(Math.random() * 82),
          tear2Shift: (Math.random() - 0.5) * 55,
          tear2Height: 4 + Math.floor(Math.random() * 12),
          brightness: 320 + Math.floor(Math.random() * 140),
          contrast: 260 + Math.floor(Math.random() * 120),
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
      // Shatter audio immediately, mark completed (NO apology modal), break screen apart, and crash app
      playGlassShatter();
      markGasterCutsceneCompleted();

      const crashTimer = setTimeout(() => {
        if (window.electronAPI?.endGasterFullscreen) {
          window.electronAPI.endGasterFullscreen().catch(() => {});
        }
        if (window.electronAPI?.crashApp) {
          window.electronAPI.crashApp().catch(() => {
            if (onClose) onClose();
          });
        } else {
          // Browser-only fallback if not inside Tauri/Electron
          if (onClose) onClose();
        }
      }, 1550);

      return () => clearTimeout(crashTimer);
    }
  }, [phase, onClose]);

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
                  transform: `translate3d(${vhsFrame.x}px, ${vhsFrame.y}px, 0) skewX(${vhsFrame.skewX}deg)`,
                  filter: vhsFrame.invert
                    ? 'invert(100%) contrast(260%)'
                    : 'contrast(185%)',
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
                  ? `grayscale(100%) contrast(${vhsFrame.contrast}%) brightness(${vhsFrame.brightness}%)`
                  : isBrightening
                  ? 'grayscale(100%) contrast(280%) brightness(380%)'
                  : 'contrast(135%) brightness(90%)',
              }}
              transition={{
                duration: phase === 'brighten' ? 2.2 : 0.05,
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

          {/* 3. Walten Files Corrupted VHS Tracking Tears & Frame-Drop Overlays */}
          {isVhsGlitch && (
            <div className="fixed inset-0 z-40 pointer-events-none overflow-hidden">
              {/* Horizontal VHS tracking tear band 1 */}
              <div
                className="absolute left-0 right-0 bg-white/15 mix-blend-difference"
                style={{
                  top: `${vhsFrame.tearTop}%`,
                  height: `${vhsFrame.tearHeight}%`,
                  transform: `translateX(${vhsFrame.tearShift}px)`,
                }}
              />
              {/* Horizontal VHS tracking tear band 2 */}
              <div
                className="absolute left-0 right-0 bg-black/80 border-y border-white/30"
                style={{
                  top: `${vhsFrame.tear2Top}%`,
                  height: `${vhsFrame.tear2Height}%`,
                  transform: `translateX(${vhsFrame.tear2Shift}px)`,
                }}
              />
              {/* Heavy VHS horizontal tracking scanlines */}
              <div className="absolute inset-0 bg-[repeating-linear-gradient(0deg,rgba(0,0,0,0.55)_0px,rgba(0,0,0,0.55)_2px,transparent_2px,transparent_4px)]" />
              {/* Brief blown-out VHS tracking dropout flash when frozen */}
              {vhsFrame.frozen && (
                <div className="absolute inset-x-0 bottom-6 px-8 flex justify-between text-[11px] text-white/70 tracking-[0.3em]">
                  <span>TRK // ERR_SEEK</span>
                  <span>00:00:17</span>
                </div>
              )}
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
