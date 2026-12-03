import React from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, Terminal, X, ShieldAlert, Check } from 'lucide-react';

export default function GasterApologyModal({ isOpen, onClose }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: 20 }}
        className="relative w-full max-w-xl bg-gradient-to-b from-[#141418] via-[#0d0d10] to-[#08080a] border-2 border-amber-500/40 rounded-2xl shadow-[0_0_50px_rgba(245,158,11,0.25)] overflow-hidden font-sans text-gray-200"
      >
        {/* Top Warning Banner */}
        <div className="bg-gradient-to-r from-amber-950/60 via-amber-900/40 to-amber-950/60 px-5 py-3 border-b border-amber-500/30 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
              <AlertTriangle size={16} className="animate-pulse" />
            </div>
            <div>
              <h3 className="font-limbus text-xs sm:text-sm font-bold text-amber-300 tracking-wider flex items-center gap-2">
                <span>Kenneth — Post-Incident Notice</span>
              </h3>
              <p className="text-[10px] font-mono text-amber-400/70">
                LCB Oversight & Records Division • [POST-INCIDENT PROTOCOL]
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
          {/* Status Box */}
          <div className="p-3 rounded-xl bg-black/60 border border-amber-800/30 flex items-center justify-between text-[11px] font-mono">
            <div className="flex items-center gap-2 text-amber-400">
              <Terminal size={14} />
              <span>TERMINAL TELEMETRY: RE-STABILIZED</span>
            </div>
            <span className="bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded border border-amber-500/30 text-[10px]">
              INCIDENT 0x564F4944
            </span>
          </div>

          {/* Kenneth's Post-Incident Record */}
          <div className="space-y-3 text-xs leading-relaxed text-gray-300">
            <p className="font-semibold text-amber-200 font-mono">
              "Anomaly logged. Registry restored. Incident 0x564F4944 is now on file."
            </p>
            <p>
              The Mephistopheles terminal experienced an unscheduled system halt. Internal photon sensors recorded negative output, navigation telemetry stalled, and Driver Charon reported visual anomalies on the forward glass (<span className="text-white font-mono bg-black/60 px-1 py-0.5 rounded">"hands speaking in the windshield"</span>).
            </p>
            <p>
              Archive monitors displayed unindexed glyphs before losing power. Corporate mainframe flagged the disruption as a containment event in District 4.
            </p>
            <div className="p-3.5 rounded-xl bg-red-950/30 border border-red-800/40 text-red-300 space-y-1.5 font-mono text-[11px]">
              <div className="flex items-center gap-1.5 font-bold text-red-400">
                <ShieldAlert size={14} />
                <span>OVERSIGHT AUDIT NOTE:</span>
              </div>
              <p>
                "Memory stack inspection traced the fault to an unindexed record inside the identity database. This entry was <strong>not authored, approved, or filed by Oversight</strong>. Its format matches no registered City or Wing taxonomy."
              </p>
            </div>
            <p>
              A permanent purge of the anomalous query has been executed. All index pointers to the corrupted entry have been severed.
            </p>
            <p className="text-gray-400 text-[11px] font-mono">
              Audit closed. Do not attempt to reconstruct the purged record. Resume standard operations.
            </p>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-black/60 border-t border-[#2a2a30] flex flex-col sm:flex-row items-center justify-between gap-3">
          <span className="text-[10px] font-mono text-gray-500">
            System status: Nominal • Registry entry wiped
          </span>
          <button
            onClick={onClose}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-black font-black text-xs uppercase tracking-wider shadow-[0_0_20px_rgba(245,158,11,0.3)] transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <Check size={14} />
            Acknowledge System Restoration
          </button>
        </div>
      </motion.div>
    </div>
  );
}
