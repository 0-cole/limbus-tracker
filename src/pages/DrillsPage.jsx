import React, { useState, useMemo } from 'react';
import { HelpCircle, RotateCcw, Check, Search } from 'lucide-react';
import { useStore } from '../stores/useStore.js';

function getTodayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function hashSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function extractIdMeta(id) {
  const skills = id.ldSkills || id.skills || [];
  const sins = [...new Set(skills.map(s => (s.sin || s.affinity || '').toLowerCase()).filter(Boolean))];
  const types = [...new Set(skills.map(s => (s.attackType || s.type || '').toLowerCase()).filter(Boolean))];
  const keywords = new Set();
  skills.forEach(sk => {
    (sk.keywords || []).forEach(k => {
      const kw = typeof k === 'string' ? k : k?.keyword;
      if (kw) keywords.add(kw.toLowerCase());
    });
  });
  return {
    sinner: id.sinner || 'Unknown',
    rarity: id.rarity || 2,
    season: Number(id.season ?? 0),
    primarySin: sins[0] || 'none',
    types: types.length ? types : ['none'],
    keywords: keywords.size ? [...keywords] : ['none']
  };
}

function compareSets(a, b) {
  const setA = new Set(a);
  const setB = new Set(b);
  const overlap = [...setA].filter(x => setB.has(x));
  if (overlap.length === setA.size && overlap.length === setB.size) return 'exact';
  if (overlap.length > 0) return 'partial';
  return 'miss';
}

export default function DrillsPage() {
  const { identitiesData = [] } = useStore();
  const [tab, setTab] = useState('limbusdle');

  const playableIds = useMemo(
    () => identitiesData.filter(id => !id.isDummy && id.rarity >= 2 && (id.ldSkills || id.skills || []).length >= 3),
    [identitiesData]
  );

  // ---- MODE 1: DAILY LIMBUSDLE ----
  const todayKey = getTodayKey();
  const [practiceOffset, setPracticeOffset] = useState(0);
  const targetId = useMemo(() => {
    if (playableIds.length === 0) return null;
    const idx = hashSeed(`${todayKey}-${practiceOffset}`) % playableIds.length;
    return playableIds[idx];
  }, [playableIds, todayKey, practiceOffset]);

  const targetMeta = useMemo(() => (targetId ? extractIdMeta(targetId) : null), [targetId]);

  const [guessInput, setGuessInput] = useState('');
  const [guesses, setGuesses] = useState([]);
  const [solved, setSolved] = useState(false);

  const suggestions = useMemo(() => {
    const q = guessInput.trim().toLowerCase();
    if (!q) return [];
    const guessedNames = new Set(guesses.map(g => g.id.name));
    return playableIds
      .filter(id => !guessedNames.has(id.name) && (
        id.name.toLowerCase().includes(q) || id.sinner.toLowerCase().includes(q)
      ))
      .slice(0, 7);
  }, [guessInput, playableIds, guesses]);

  const submitGuess = (id) => {
    if (!targetId || solved) return;
    const meta = extractIdMeta(id);
    setGuesses(prev => [{ id, meta }, ...prev]);
    setGuessInput('');
    if (id.name === targetId.name) {
      setSolved(true);
    }
  };

  const startPracticeRound = () => {
    setPracticeOffset(prev => prev + 1);
    setGuesses([]);
    setSolved(false);
    setGuessInput('');
  };

  // ---- MODE 2: SKILL NAME QUIZ ----
  const [quizRound, setQuizRound] = useState(0);
  const [quizStreak, setQuizStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(() => Number(localStorage.getItem('lt_drill_best_streak') || 0));
  const [quizChoice, setQuizChoice] = useState(null);

  const skillQuestion = useMemo(() => {
    if (playableIds.length < 4) return null;
    const seed = hashSeed(`skill-${todayKey}-${quizRound}`);
    const correctIdx = seed % playableIds.length;
    const correct = playableIds[correctIdx];
    const skills = (correct.ldSkills || correct.skills || []).filter(s => s.name);
    const chosenSkill = skills[seed % skills.length] || skills[0];

    const options = [correct];
    let step = 1;
    while (options.length < 4 && step < playableIds.length) {
      const candidate = playableIds[(correctIdx + step * 17) % playableIds.length];
      if (!options.some(o => o.name === candidate.name)) {
        options.push(candidate);
      }
      step++;
    }
    // Deterministic shuffle
    options.sort((a, b) => hashSeed(`${seed}-${a.name}`) - hashSeed(`${seed}-${b.name}`));

    return { correct, skill: chosenSkill, options };
  }, [playableIds, todayKey, quizRound]);

  const handleSkillAnswer = (picked) => {
    if (quizChoice || !skillQuestion) return;
    setQuizChoice(picked.name);
    if (picked.name === skillQuestion.correct.name) {
      const next = quizStreak + 1;
      setQuizStreak(next);
      if (next > bestStreak) {
        setBestStreak(next);
        localStorage.setItem('lt_drill_best_streak', String(next));
      }
    } else {
      setQuizStreak(0);
    }
  };

  const cellStyle = (status) => {
    if (status === 'exact') return 'bg-[var(--active-bg)] text-[var(--active-fg)] border-[var(--active-bg)] font-semibold';
    if (status === 'partial') return 'bg-limbus-surface text-limbus-text border-[var(--status-warn)]';
    return 'bg-[var(--bg-recess)] text-limbus-muted border-limbus-border';
  };

  return (
    <div className="p-6 md:p-8 max-w-5xl mx-auto text-limbus-text space-y-6 pb-20">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-limbus-border">
        <div>
          <h1 className="text-3xl font-semibold font-limbus uppercase tracking-widest text-limbus-text">
            DRILLS
          </h1>
          <p className="text-xs font-mono text-limbus-muted mt-1">
            Daily Identity deduction and skill recognition.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab('limbusdle')}
            className={`px-4 py-2 text-xs font-mono uppercase tracking-wider border cursor-pointer ${
              tab === 'limbusdle'
                ? 'bg-[var(--active-bg)] text-[var(--active-fg)] border-[var(--active-bg)] font-semibold'
                : 'bg-limbus-surface text-limbus-muted border-limbus-border hover:text-limbus-text'
            }`}
          >
            Daily Limbusdle
          </button>
          <button
            type="button"
            onClick={() => setTab('skills')}
            className={`px-4 py-2 text-xs font-mono uppercase tracking-wider border cursor-pointer ${
              tab === 'skills'
                ? 'bg-[var(--active-bg)] text-[var(--active-fg)] border-[var(--active-bg)] font-semibold'
                : 'bg-limbus-surface text-limbus-muted border-limbus-border hover:text-limbus-text'
            }`}
          >
            Skill Quiz
          </button>
        </div>
      </div>

      {tab === 'limbusdle' && targetId && targetMeta && (
        <div className="space-y-5">
          <div className="glass-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-mono uppercase tracking-widest text-limbus-text">
                  {practiceOffset === 0 ? `Daily Target [${todayKey}]` : `Practice Round #${practiceOffset}`}
                </div>
                <p className="text-xs text-limbus-muted mt-0.5">
                  Inverted block = exact match. Outlined = partial overlap. Arrows show higher/lower season.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono text-limbus-muted">Guesses: {guesses.length}</span>
                <button
                  type="button"
                  onClick={startPracticeRound}
                  className="px-3 py-1.5 text-xs font-mono bg-[var(--bg-recess)] border border-limbus-border hover:border-[var(--border-strong)] text-limbus-text flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw size={12} /> New Practice
                </button>
              </div>
            </div>

            {solved ? (
              <div className="p-4 bg-limbus-surface border border-[var(--status-ok)] flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 text-xs font-mono">
                  <Check size={16} className="text-[var(--status-ok)]" />
                  <span>
                    Identified: <strong className="text-limbus-text">{targetId.name}</strong> ({guesses.length} guess{guesses.length === 1 ? '' : 'es'}).
                  </span>
                </div>
                <button
                  type="button"
                  onClick={startPracticeRound}
                  className="px-3.5 py-1.5 text-xs font-mono bg-[var(--active-bg)] text-[var(--active-fg)] font-semibold cursor-pointer"
                >
                  Next Practice
                </button>
              </div>
            ) : (
              <div className="relative">
                <div className="flex items-center gap-2">
                  <Search size={15} className="text-limbus-muted" />
                  <input
                    type="text"
                    value={guessInput}
                    onChange={(e) => setGuessInput(e.target.value)}
                    placeholder="Type an Identity or Sinner name..."
                    className="w-full px-3 py-2 text-xs font-mono"
                  />
                </div>
                {suggestions.length > 0 && (
                  <div className="absolute left-0 right-0 top-full mt-1 z-30 bg-[var(--bg-card)] border border-[var(--border-strong)] divide-y divide-limbus-border max-h-64 overflow-y-auto">
                    {suggestions.map(id => (
                      <button
                        key={id.name}
                        type="button"
                        onClick={() => submitGuess(id)}
                        className="w-full text-left px-3.5 py-2 text-xs font-mono hover:bg-limbus-surface flex justify-between items-center cursor-pointer"
                      >
                        <span className="text-limbus-text">{id.name}</span>
                        <span className="text-limbus-muted">{id.sinner} / {'0'.repeat(id.rarity)}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Guess Grid */}
          {guesses.length > 0 && (
            <div className="overflow-x-auto">
              <div className="min-w-[680px] space-y-2">
                <div className="grid grid-cols-7 gap-2 text-[10px] font-mono uppercase tracking-wider text-limbus-muted px-1">
                  <div className="col-span-2">Identity</div>
                  <div>Sinner</div>
                  <div>Rarity</div>
                  <div>Season</div>
                  <div>Types</div>
                  <div>Keywords</div>
                </div>
                {guesses.map(({ id, meta }) => {
                  const sinnerStatus = meta.sinner === targetMeta.sinner ? 'exact' : 'miss';
                  const rarityStatus = meta.rarity === targetMeta.rarity ? 'exact' : 'miss';
                  const seasonStatus = meta.season === targetMeta.season ? 'exact' : 'miss';
                  const seasonDir = meta.season < targetMeta.season ? ' ↑' : meta.season > targetMeta.season ? ' ↓' : '';
                  const typeStatus = compareSets(meta.types, targetMeta.types);
                  const kwStatus = compareSets(meta.keywords, targetMeta.keywords);

                  return (
                    <div key={id.name} className="grid grid-cols-7 gap-2 text-xs font-mono">
                      <div className={`col-span-2 p-2.5 border truncate ${id.name === targetId.name ? cellStyle('exact') : 'bg-limbus-card border-limbus-border text-limbus-text'}`}>
                        {id.name}
                      </div>
                      <div className={`p-2.5 border text-center ${cellStyle(sinnerStatus)}`}>
                        {meta.sinner}
                      </div>
                      <div className={`p-2.5 border text-center ${cellStyle(rarityStatus)}`}>
                        {'0'.repeat(meta.rarity)}
                      </div>
                      <div className={`p-2.5 border text-center ${cellStyle(seasonStatus)}`}>
                        S{meta.season}{seasonDir}
                      </div>
                      <div className={`p-2.5 border text-center uppercase text-[10px] ${cellStyle(typeStatus)}`}>
                        {meta.types.join(', ')}
                      </div>
                      <div className={`p-2.5 border text-center uppercase text-[10px] truncate ${cellStyle(kwStatus)}`} title={meta.keywords.join(', ')}>
                        {meta.keywords.slice(0, 2).join(', ')}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'skills' && skillQuestion && (
        <div className="glass-card p-6 space-y-6">
          <div className="flex items-center justify-between border-b border-limbus-border pb-3">
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-limbus-muted">
              <HelpCircle size={15} /> Skill Recognition
            </div>
            <div className="text-xs font-mono text-limbus-muted flex gap-4">
              <span>Streak: <strong className="text-limbus-text">{quizStreak}</strong></span>
              <span>Best: <strong className="text-limbus-text">{bestStreak}</strong></span>
            </div>
          </div>

          <div className="p-5 bg-[var(--bg-recess)] border border-limbus-border space-y-2">
            <div className="text-[11px] font-mono uppercase text-limbus-muted">Identify the owner of this skill</div>
            <div className="text-xl font-mono font-semibold text-limbus-text">
              {skillQuestion.skill?.name || 'Unknown Skill'}
            </div>
            <div className="text-xs font-mono text-limbus-muted flex gap-4">
              <span>Sin: {(skillQuestion.skill?.sin || skillQuestion.skill?.affinity || 'None').toUpperCase()}</span>
              <span>Type: {(skillQuestion.skill?.attackType || skillQuestion.skill?.type || 'None').toUpperCase()}</span>
              <span>Coins: {skillQuestion.skill?.coinCount || skillQuestion.skill?.coins || 1}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {skillQuestion.options.map(opt => {
              const isPicked = quizChoice === opt.name;
              const isRight = opt.name === skillQuestion.correct.name;
              let cls = 'bg-limbus-surface border-limbus-border hover:border-[var(--border-strong)] text-limbus-text';
              if (quizChoice) {
                if (isRight) cls = 'bg-[var(--active-bg)] text-[var(--active-fg)] border-[var(--active-bg)] font-semibold';
                else if (isPicked) cls = 'bg-[var(--bg-recess)] border-[var(--status-alert)] text-[var(--status-alert)]';
                else cls = 'bg-[var(--bg-recess)] border-limbus-border text-limbus-muted opacity-60';
              }
              return (
                <button
                  key={opt.name}
                  type="button"
                  disabled={!!quizChoice}
                  onClick={() => handleSkillAnswer(opt)}
                  className={`p-3.5 border text-left transition-colors cursor-pointer ${cls}`}
                >
                  <div className="text-xs font-semibold">{opt.name}</div>
                  <div className="text-[10px] font-mono opacity-75 mt-0.5">{opt.sinner} / {'0'.repeat(opt.rarity)}</div>
                </button>
              );
            })}
          </div>

          {quizChoice && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setQuizChoice(null);
                  setQuizRound(r => r + 1);
                }}
                className="px-4 py-2 text-xs font-mono uppercase bg-[var(--active-bg)] text-[var(--active-fg)] font-semibold cursor-pointer"
              >
                Next Question
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
