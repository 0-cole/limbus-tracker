import React, { useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';

/**
 * Global QoL Controls:
 * 1. Press '/' to focus the current page's search bar; press 'Escape' while in search to blur.
 * 2. Floating "Back to Top" button whenever #app-main-scroll is scrolled past 380px.
 */
export default function GlobalQolControls() {
  const [showBackToTop, setShowBackToTop] = useState(false);

  // 1. Global '/' quick-search shortcut
  useEffect(() => {
    const handleKeyDown = (e) => {
      const tag = e.target?.tagName;
      const isEditable = tag === 'INPUT' || tag === 'TEXTAREA' || e.target?.isContentEditable;

      if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && !isEditable) {
        const searchInput = document.querySelector(
          'input[type="search"], input[type="text"][placeholder*="search" i], input[placeholder*="search" i]'
        );
        if (searchInput) {
          e.preventDefault();
          searchInput.focus();
          if (typeof searchInput.select === 'function') {
            searchInput.select();
          }
        }
      } else if (e.key === 'Escape' && isEditable && tag === 'INPUT') {
        e.target.blur();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // 2. Track scroll position on #app-main-scroll for floating Back to Top button
  useEffect(() => {
    const container = document.getElementById('app-main-scroll');
    if (!container) return;

    const onScroll = () => {
      setShowBackToTop(container.scrollTop > 380);
    };

    onScroll();
    container.addEventListener('scroll', onScroll, { passive: true });
    return () => container.removeEventListener('scroll', onScroll);
  }, []);

  const handleScrollTop = () => {
    const container = document.getElementById('app-main-scroll');
    if (container) {
      container.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  if (!showBackToTop) return null;

  return (
    <button
      type="button"
      onClick={handleScrollTop}
      title="Back to top"
      className="fixed bottom-6 right-6 z-40 flex items-center gap-1.5 px-3 py-2 bg-limbus-surface border border-limbus-border hover:border-[var(--border-strong)] text-limbus-text text-xs font-mono uppercase tracking-wider cursor-pointer transition-colors"
    >
      <ArrowUp size={14} />
      <span>Top</span>
    </button>
  );
}
