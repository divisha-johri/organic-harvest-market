import { useCallback, useEffect, useRef, useState } from 'react';
import api from '../services/api';

const INTRO_SESSION_KEY = 'greenroots_intro_seen';
const LETTERS = 'GreenRoots'.split('');

const DRIFT_SHAPES = [
  { id: 'leaf-1', type: 'leaf', left: '10%', delay: '2.0s', size: 'w-8 h-8', color: '#52B788' },
  { id: 'tomato-1', type: 'tomato', left: '24%', delay: '2.15s', size: 'w-7 h-7', color: '#C85A28' },
  { id: 'leaf-2', type: 'leaf', left: '42%', delay: '2.05s', size: 'w-6 h-6', color: '#E9A825' },
  { id: 'berry-1', type: 'citrus', left: '63%', delay: '2.2s', size: 'w-7 h-7', color: '#E9A825' },
  { id: 'leaf-3', type: 'leaf', left: '78%', delay: '2.1s', size: 'w-8 h-8', color: '#52B788' },
  { id: 'tomato-2', type: 'tomato', left: '89%', delay: '2.25s', size: 'w-6 h-6', color: '#D97706' },
];

/**
 * Checks whether the intro overlay should run on initial site entry.
 */
export function shouldPlayIntro(pathname, isAuthenticated) {
  if (typeof window === 'undefined') return false;
  if (pathname !== '/') return false;
  if (isAuthenticated) return false;

  try {
    if (localStorage.getItem('greenroots_token')) return false;
  } catch {
    // Ignore storage read errors
  }

  try {
    if (sessionStorage.getItem(INTRO_SESSION_KEY) === '1') return false;
  } catch {
    // Ignore storage read errors
  }

  const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';
  if (/vercel|render|healthcheck|uptime|statuscake|pingdom|curl|wget|kube-probe/i.test(ua)) {
    return false;
  }

  const search = window.location.search || '';
  if (/[?&]health/i.test(search)) return false;

  return true;
}

function DriftingProduceShape({ type, color, className }) {
  if (type === 'tomato') {
    return (
      <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
        <circle cx="16" cy="18" r="10" fill={color} fillOpacity="0.88" />
        <path d="M12 8c2 2 4 2 4 0m0 0c2-2 4-2 4 0" stroke="#D8F3DC" strokeWidth="2" strokeLinecap="round" fill="none" />
      </svg>
    );
  }
  if (type === 'citrus') {
    return (
      <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
        <circle cx="16" cy="16" r="10" fill={color} fillOpacity="0.86" />
        <circle cx="16" cy="16" r="6" fill="none" stroke="#123524" strokeOpacity="0.35" strokeWidth="1.5" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <path d="M6 26C7 15 15 7 26 6C25 17 17 25 6 26Z" fill={color} fillOpacity="0.88" />
    </svg>
  );
}

/**
 * Full-screen CSS & SVG botanical intro overlay played once per session on "/".
 * Warms up /api/health and Home catalog endpoints underneath and exits smoothly at 3.5s.
 */
export default function IntroScreen({ onComplete }) {
  const [prefersReduced] = useState(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const [exiting, setExiting] = useState(false);
  const completedRef = useRef(false);

  const finishIntro = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    setExiting(true);
    setTimeout(() => {
      onComplete?.();
    }, prefersReduced ? 160 : 480);
  }, [onComplete, prefersReduced]);

  // Mark session flag, lock scroll, warm up backend endpoints, and schedule auto-exit
  useEffect(() => {
    try {
      sessionStorage.setItem(INTRO_SESSION_KEY, '1');
    } catch {
      // Ignore storage write errors
    }

    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';

    // Warm up Render API & home endpoints while intro runs
    Promise.allSettled([
      api.get('/health'),
      api.get('/products?featured=true&limit=6'),
      api.get('/products?limit=50'),
      api.get('/farms'),
    ]).then((results) => {
      const anySuccess = results.some((r) => r.status === 'fulfilled');
      if (anySuccess) {
        window.dispatchEvent(new CustomEvent('greenroots:api-warmed'));
      }
    });

    const autoDuration = prefersReduced ? 600 : 3500;
    const autoTimer = setTimeout(() => {
      finishIntro();
    }, autoDuration);

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        finishIntro();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      clearTimeout(autoTimer);
      window.removeEventListener('keydown', handleKeyDown);
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
    };
  }, [finishIntro, prefersReduced]);

  if (prefersReduced) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="GreenRoots Organic Harvest Market intro"
        className={`fixed inset-0 z-[100] bg-[#123524] flex flex-col items-center justify-center px-6 overflow-hidden transition-opacity duration-200 ${
          exiting ? 'opacity-0' : 'opacity-100 gr-intro-reduced-fade'
        }`}
      >
        <svg viewBox="0 0 40 40" className="w-20 h-20" fill="none" aria-hidden="true">
          <path
            d="M20 2.5C28.5 9.5 35.5 18 35.5 25.5C35.5 33.8 28.6 38 20 38C11.4 38 4.5 33.8 4.5 25.5C4.5 18 11.5 9.5 20 2.5Z"
            fill="#123524"
            stroke="#52B788"
            strokeWidth="1.5"
          />
          <path d="M12.5 20.5A7.5 7.5 0 0 1 27.5 20.5" stroke="#E9A825" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="20" cy="18.5" r="2.6" fill="#E9A825" />
          <path d="M20 25.5V11.5" stroke="#FBF8F3" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M20 14.5C20 10.5 23.5 8 27 8.5C26.5 12.2 23.5 14.8 20 14.5Z" fill="#52B788" />
          <path d="M20 17.5C20 13.5 16.5 11 13 11.5C13.5 15.2 16.5 17.8 20 17.5Z" fill="#E9A825" />
        </svg>
      </div>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="GreenRoots Organic Harvest Market intro"
      className={`fixed inset-0 z-[100] bg-[#123524] text-[#FBF8F3] flex flex-col items-center justify-center px-6 overflow-hidden ${
        exiting ? 'gr-intro-exit' : ''
      }`}
    >
      {/* 0.0s: Soft centre glow on deep forest green background */}
      <div
        aria-hidden="true"
        className="gr-intro-glow pointer-events-none absolute w-[22rem] h-[22rem] sm:w-[34rem] sm:h-[34rem] rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(233, 168, 37, 0.24) 0%, rgba(82, 183, 136, 0.16) 45%, transparent 72%)',
        }}
      />

      {/* 0.8s: Subtle Skip button */}
      <button
        type="button"
        onClick={finishIntro}
        className="gr-intro-skip absolute top-5 right-5 z-20 px-3.5 py-1.5 rounded-full border border-white/25 bg-black/25 text-xs font-semibold text-[#FBF8F3]/90 hover:bg-black/45 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9A825] transition"
      >
        Skip
      </button>

      {/* 2.0s: Rising sun behind logo + drifting leaves & produce from bottom */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-[66%]">
          <svg
            viewBox="0 0 220 220"
            className="gr-intro-sun w-48 h-48 sm:w-64 sm:h-64"
          >
            <circle cx="110" cy="110" r="88" fill="#E9A825" fillOpacity="0.16" />
            <circle cx="110" cy="110" r="56" fill="#E9A825" fillOpacity="0.28" />
          </svg>
        </div>

        {DRIFT_SHAPES.map((item) => (
          <div
            key={item.id}
            style={{ left: item.left, animationDelay: item.delay }}
            className="gr-intro-drift absolute bottom-0"
          >
            <DriftingProduceShape type={item.type} color={item.color} className={item.size} />
          </div>
        ))}
      </div>

      {/* Centre Logo + Wordmark */}
      <div className="relative z-10 flex flex-col items-center text-center max-w-full">
        {/* 0.3s: Existing GreenRoots logo sprout draws via SVG stroke then fills in */}
        <svg
          viewBox="0 0 40 40"
          className="w-24 h-24 sm:w-28 sm:h-28 mb-5"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M20 2.5C28.5 9.5 35.5 18 35.5 25.5C35.5 33.8 28.6 38 20 38C11.4 38 4.5 33.8 4.5 25.5C4.5 18 11.5 9.5 20 2.5Z"
            className="gr-intro-badge-fill"
            fill="#1E4D37"
          />
          <path
            d="M20 2.5C28.5 9.5 35.5 18 35.5 25.5C35.5 33.8 28.6 38 20 38C11.4 38 4.5 33.8 4.5 25.5C4.5 18 11.5 9.5 20 2.5Z"
            className="gr-intro-stroke-slow"
            stroke="#52B788"
            strokeWidth="1.5"
          />
          <path
            d="M12.5 20.5A7.5 7.5 0 0 1 27.5 20.5"
            className="gr-intro-stroke"
            stroke="#E9A825"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <circle cx="20" cy="18.5" r="2.6" fill="#E9A825" className="gr-intro-fill" />
          <path
            d="M9.5 26.5C13.5 24 17 24.5 20 26C23 27.5 26.5 27 30.5 24.5"
            className="gr-intro-stroke"
            stroke="#52B788"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            d="M11 31.2C15 29.2 18 29.6 20 30.6C22 31.6 25.5 31.2 29 29.4"
            className="gr-intro-stroke"
            stroke="#52B788"
            strokeOpacity="0.7"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <path
            d="M20 25.5V11.5"
            className="gr-intro-stroke"
            stroke="#FBF8F3"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            d="M20 14.5C20 10.5 23.5 8 27 8.5C26.5 12.2 23.5 14.8 20 14.5Z"
            className="gr-intro-stroke"
            stroke="#52B788"
            strokeWidth="1.2"
          />
          <path
            d="M20 14.5C20 10.5 23.5 8 27 8.5C26.5 12.2 23.5 14.8 20 14.5Z"
            className="gr-intro-fill"
            fill="#52B788"
          />
          <path
            d="M20 17.5C20 13.5 16.5 11 13 11.5C13.5 15.2 16.5 17.8 20 17.5Z"
            className="gr-intro-stroke"
            stroke="#E9A825"
            strokeWidth="1.2"
          />
          <path
            d="M20 17.5C20 13.5 16.5 11 13 11.5C13.5 15.2 16.5 17.8 20 17.5Z"
            className="gr-intro-fill"
            fill="#E9A825"
          />
        </svg>

        {/* 1.2s: "GreenRoots" appears letter by letter */}
        <h1 className="font-serif text-4xl sm:text-5xl font-bold tracking-wide text-[#FBF8F3]">
          {LETTERS.map((char, idx) => (
            <span
              key={`${char}-${idx}`}
              style={{ animationDelay: `${1.2 + idx * 0.055}s` }}
              className="gr-intro-letter inline-block"
            >
              {char}
            </span>
          ))}
        </h1>

        {/* "Organic Harvest Market" fades in below in gold */}
        <p className="gr-intro-subtitle text-xs sm:text-sm uppercase tracking-[0.26em] font-bold text-[#E9A825] mt-2.5">
          Organic Harvest Market
        </p>
      </div>

      {/* 2.8s: Thin gold progress line fills across the bottom */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-1 bg-white/10 overflow-hidden"
      >
        <div className="gr-intro-progress h-full w-full origin-left bg-[#E9A825]" />
      </div>
    </div>
  );
}
