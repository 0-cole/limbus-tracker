import React, { useState } from 'react';
import { ExternalLink, Download, Copy, Check } from 'lucide-react';
import tennaDancing from '../assets/tennadancing.gif';

const CHARGE_GRINDER_REPO_URL = 'https://github.com/Walpth/Charge-Grinder/';
const CHARGE_GRINDER_RELEASES_URL = 'https://github.com/Walpth/Charge-Grinder/releases';
const CLONE_COMMAND = 'git clone https://github.com/Walpth/Charge-Grinder.git';

export default function MirrorGrinderPage() {
  const [copied, setCopied] = useState(false);

  const handleCopyClone = () => {
    navigator.clipboard.writeText(CLONE_COMMAND);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const openExternal = (url) => {
    if (window.electronAPI?.openExternalUrl) {
      window.electronAPI.openExternalUrl(url);
    } else if (window.electronAPI?.openExternal) {
      window.electronAPI.openExternal(url);
    } else {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <div className="p-6 sm:p-8 max-w-4xl mx-auto space-y-6 select-none">
      {/* Main Advertisement Card with Tenna Dancing in Top-Right Corner */}
      <div className="relative bg-limbus-card border border-limbus-border rounded-xl p-6 sm:p-8">
        {/* Tenna Dancing — Top Right Corner */}
        <img
          src={tennaDancing}
          alt="Tenna Dancing"
          className="absolute top-4 right-4 w-24 h-24 sm:w-28 sm:h-28 object-contain pointer-events-none"
        />

        <div className="pr-28 sm:pr-32 space-y-3">
          <div className="text-xs font-mono uppercase tracking-wider text-limbus-accent">
            External Tool Recommendation
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold font-limbus text-limbus-text">
            Walpth&apos;s Charge-Grinder
          </h1>

          <p className="text-sm text-limbus-muted leading-relaxed max-w-xl">
            Looking for an automatic Mirror Dungeon and Luxcavation grinder for Limbus Company?
            Check out Walpth&apos;s open-source Charge-Grinder repository on GitHub.
          </p>

          <div className="pt-2">
            <button
              type="button"
              onClick={() => openExternal(CHARGE_GRINDER_REPO_URL)}
              className="text-sm font-mono text-limbus-accent hover:underline break-all text-left cursor-pointer"
            >
              {CHARGE_GRINDER_REPO_URL}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-3">
            <button
              type="button"
              onClick={() => openExternal(CHARGE_GRINDER_REPO_URL)}
              className="px-4 py-2 rounded-lg bg-[#c9a84c] hover:bg-[#d8b85c] text-black font-bold text-xs uppercase tracking-wider transition-colors flex items-center gap-2 cursor-pointer"
            >
              <ExternalLink size={14} />
              <span>Open GitHub Repository</span>
            </button>

            <button
              type="button"
              onClick={() => openExternal(CHARGE_GRINDER_RELEASES_URL)}
              className="px-4 py-2 rounded-lg bg-limbus-surface hover:bg-limbus-card border border-limbus-border text-limbus-text font-semibold text-xs uppercase tracking-wider transition-colors flex items-center gap-2 cursor-pointer"
            >
              <Download size={14} className="text-limbus-accent" />
              <span>Releases</span>
            </button>
          </div>
        </div>
      </div>

      {/* Simple Git Clone Strip */}
      <div className="bg-limbus-card border border-limbus-border rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 font-mono text-xs">
        <span className="text-limbus-muted truncate">{CLONE_COMMAND}</span>
        <button
          type="button"
          onClick={handleCopyClone}
          className="px-3 py-1.5 rounded-lg bg-limbus-surface hover:bg-limbus-card border border-limbus-border text-limbus-text font-sans font-semibold text-xs flex items-center gap-1.5 transition-colors shrink-0 cursor-pointer"
        >
          {copied ? (
            <>
              <Check size={13} className="text-emerald-500" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy size={13} />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
