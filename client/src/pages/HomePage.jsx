import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Leaf,
  Mail,
  MapPin,
  Quote,
  Sparkles,
  Sprout,
  Star,
  UtensilsCrossed,
} from 'lucide-react';
import api, { getApiErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import { formatCurrency } from '../utils/formatters';
import ProductCard, { CartActionButton } from '../components/ProductCard';
import { ProductGridSkeleton } from '../components/LoadingSpinner';
import ErrorState from '../components/ErrorState';
import EmptyState from '../components/EmptyState';
import Modal from '../components/Modal';
import Badge from '../components/Badge';
import Rating from '../components/Rating';

const CATEGORIES = [
  {
    name: 'Vegetables',
    desc: 'Crisp roots & leafy greens',
    bgClass: 'bg-leaf-soft/70 dark:bg-emerald-950/70',
    iconColor: 'text-forest dark:text-night-accent',
    path: 'M12 3c2 4 6 6 6 11a6 6 0 1 1-12 0c0-5 4-7 6-11zm0 5v11',
  },
  {
    name: 'Fruits',
    desc: 'Sun-ripened orchard picks',
    bgClass: 'bg-terracotta-light/80 dark:bg-terracotta/20',
    iconColor: 'text-terracotta dark:text-terracotta-soft',
    path: 'M12 6c3.5 0 6 2.7 6 6.5S15.2 20 12 20s-6-3.7-6-7.5S8.5 6 12 6zm0-3c1.5 0 3 .8 3.5 2',
  },
  {
    name: 'Herbs',
    desc: 'Aromatic culinary bundles',
    bgClass: 'bg-sage-soft/70 dark:bg-emerald-900/50',
    iconColor: 'text-leaf dark:text-night-accent',
    path: 'M5 19c4-1 8-5 14-14-3 9-7 13-14 14zm0 0c1-5 4-9 9-12',
  },
  {
    name: 'Dairy & Eggs',
    desc: 'Pasture-raised & grass-fed',
    bgClass: 'bg-turmeric-light/90 dark:bg-amber-950/60',
    iconColor: 'text-turmeric-dark dark:text-turmeric',
    path: 'M12 4c3.8 0 6.5 5.2 6.5 9.2A6.5 6.5 0 0 1 5.5 13.2C5.5 9.2 8.2 4 12 4z',
  },
  {
    name: 'Grains & Honey',
    desc: 'Raw apiary & stone-milled',
    bgClass: 'bg-linen dark:bg-night-elevated',
    iconColor: 'text-harvest dark:text-amber-300',
    path: 'M12 3v18M8 7l4 3 4-3M7.5 12l4.5 3 4.5-3M8.5 17l3.5 2.5 3.5-2.5',
  },
];

const MARQUEE_ITEMS = [
  '100% CERTIFIED ORGANIC',
  'FARM-TO-DOOR IN 6 HOURS',
  'ZERO COLD-STORAGE',
  'DIRECT FARMER PAYOUTS',
];

const HERO_WORDS = ['Harvested', 'at', 'Dawn,', 'Delivered', 'to', 'Your', 'Kitchen.'];

const HERO_SCENES = [
  {
    id: 'dawn',
    chapter: '01 • Dawn Harvest',
    tag: '0% Pesticides • Picked 5 AM',
  },
  {
    id: 'quality',
    chapter: '02 • Farm Quality Check',
    tag: 'Certified Organic Farms',
  },
  {
    id: 'delivery',
    chapter: '03 • Express Noon Delivery',
    tag: 'Delivered Fresh Under 6 Hours',
  },
];

const HERO_PARTICLES = [
  { left: '12%', bottom: '22%', size: 'w-2 h-2', delay: '0s' },
  { left: '24%', bottom: '38%', size: 'w-1.5 h-1.5', delay: '1.1s' },
  { left: '38%', bottom: '18%', size: 'w-2.5 h-2.5', delay: '2.2s' },
  { left: '62%', bottom: '26%', size: 'w-2 h-2', delay: '0.7s' },
  { left: '76%', bottom: '42%', size: 'w-1.5 h-1.5', delay: '1.8s' },
  { left: '88%', bottom: '24%', size: 'w-2 h-2', delay: '2.9s' },
];

const STORYBOARD_BEATS = [
  {
    step: '01',
    title: '01. Picked at Sunrise',
    desc: 'Every order triggers an early-morning field harvest at peak sugar and nutrient density—zero warehouse linger.',
    renderSvg: () => (
      <svg viewBox="0 0 64 64" className="w-12 h-12" aria-hidden="true">
        <g className="gr-sun-pulse">
          <circle cx="32" cy="24" r="14" fill="#E9A825" fillOpacity="0.24" />
          <circle cx="32" cy="24" r="9" fill="#E9A825" />
          <path
            d="M32 7v4M18 12l3 3M46 12l-3 3M12 25h4M48 25h4"
            stroke="#E9A825"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </g>
        <path
          d="M10 47c7-7 15-10 22-10s15 3 22 10"
          stroke="#2D6A4F"
          strokeWidth="3"
          strokeLinecap="round"
          fill="none"
        />
        <g className="gr-sway">
          <path
            d="M32 48V28m0 10c-7-5-12-4-12 2s5 6 12 1m0-4c7-5 12-4 12 2s-5 6-12 1"
            fill="#52B788"
            stroke="#123524"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </g>
      </svg>
    ),
  },
  {
    step: '02',
    title: '02. Lab-Tested Pure',
    desc: 'Each harvest batch is soil-verified and spray-free—inspected by hand at the farm gate before sealing.',
    renderSvg: () => (
      <svg viewBox="0 0 64 64" className="w-12 h-12" aria-hidden="true">
        <circle
          cx="29"
          cy="28"
          r="17"
          fill="#D8F3DC"
          stroke="#123524"
          strokeWidth="2.6"
        />
        <path
          d="M41 40l12 12"
          stroke="#C85A28"
          strokeWidth="4.8"
          strokeLinecap="round"
        />
        <g className="gr-sway-delayed">
          <path
            d="M22 33c3-9 10-13 16-11-3 8-9 12-16 11z"
            fill="#2D6A4F"
          />
        </g>
        <circle cx="44" cy="18" r="8" fill="#E9A825" />
        <path
          d="M40.5 18.2l2.3 2.3 4.4-4.5"
          fill="none"
          stroke="#123524"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    step: '03',
    title: '03. Express Eco-Delivery',
    desc: 'Breathable organic crates travel direct short-haul routes from family plots to your doorstep within hours.',
    renderSvg: () => (
      <svg viewBox="0 0 64 64" className="w-12 h-12" aria-hidden="true">
        <path
          d="M8 46c8-8 16-5 24-13s14-12 22-12"
          fill="none"
          stroke="#2D6A4F"
          strokeWidth="2.6"
          strokeDasharray="5 4"
          strokeLinecap="round"
        />
        <g className="gr-crate-glide">
          <rect x="8" y="25" width="30" height="20" rx="4" fill="#C85A28" />
          <path d="M12 31h22" stroke="#FBF8F3" strokeOpacity="0.45" strokeWidth="2" />
          <path d="M38 30h10l6 6v9H38V30z" fill="#E9A825" />
          <circle cx="20" cy="47" r="5" fill="#123524" stroke="#FBF8F3" strokeWidth="1.8" />
          <circle cx="46" cy="47" r="5" fill="#123524" stroke="#FBF8F3" strokeWidth="1.8" />
        </g>
      </svg>
    ),
  },
];

const TESTIMONIALS = [
  {
    name: 'Ananya Deshmukh',
    city: 'Pune',
    quote:
      'The Cherokee Purple tomatoes still smelled like sun-warmed vines when we opened the crate. Nothing from a supermarket compares.',
    item: 'Heirloom Tomatoes & Basil',
  },
  {
    name: 'Vikramjit Gill',
    city: 'Jaipur',
    quote:
      'Knowing exactly which family farm grew our honey and wheat flour gives us real peace of mind. Crisp packaging and zero plastic.',
    item: 'Wildflower Honey & Einkorn',
  },
  {
    name: 'Meera Nair',
    city: 'Bengaluru',
    quote:
      'Lacinato kale stays vibrant in the fridge all week because it actually left the field yesterday morning.',
    item: 'Tuscan Kale & Orchard Apples',
  },
];

/**
 * Scroll-triggered reveal wrapper using IntersectionObserver.
 */
function RevealSection({ children, className = '', story = false }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const revealCls = story
    ? `gr-story-card ${visible ? 'gr-story-card-visible' : ''}`
    : `gr-reveal ${visible ? 'gr-reveal-visible' : ''}`;

  return (
    <div ref={ref} className={`${revealCls} ${className}`}>
      {children}
    </div>
  );
}

/**
 * Animated staggered commercial storyboard card revealed on scroll.
 */
function StoryboardCard({ beat, index }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.18 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${index * 120}ms` }}
      className={`gr-story-card ${
        visible ? 'gr-story-card-visible' : ''
      } gr-card p-6 sm:p-7 relative overflow-hidden hover:shadow-card-hover hover:-translate-y-1 transition-all duration-300`}
    >
      <span
        aria-hidden="true"
        className="font-serif text-6xl font-bold text-terracotta/10 dark:text-turmeric/15 absolute top-3 right-5 select-none leading-none"
      >
        {beat.step}
      </span>
      <div className="w-16 h-16 rounded-2xl bg-linen dark:bg-night-elevated border border-bark/10 dark:border-night-border flex items-center justify-center mb-5 shadow-sm">
        {beat.renderSvg()}
      </div>
      <h3 className="font-serif text-xl font-bold text-forest dark:text-night-text mb-2">
        {beat.title}
      </h3>
      <p className="text-sm text-bark/80 dark:text-night-muted leading-relaxed">{beat.desc}</p>
    </div>
  );
}

/**
 * Animated count-up number triggered once the element enters view.
 */
function CountUpStat({ target, suffix = '' }) {
  const ref = useRef(null);
  const [displayValue, setDisplayValue] = useState(0);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setStarted(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setStarted(true);
          observer.disconnect();
        }
      },
      { threshold: 0.25 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!started) return undefined;
    const endValue = Math.max(0, Number(target) || 0);
    if (endValue === 0) {
      setDisplayValue(0);
      return undefined;
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setDisplayValue(endValue);
      return undefined;
    }

    let rafId;
    const duration = 900;
    const startTime = performance.now();

    const tick = (now) => {
      const progress = Math.min((now - startTime) / duration, 1);
      const eased = 1 - (1 - progress) ** 3;
      setDisplayValue(Math.round(endValue * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [started, target]);

  return (
    <span ref={ref} className="tabular-nums">
      {displayValue}
      {suffix}
    </span>
  );
}

function WaveDivider({
  flip = false,
  topClass = 'text-cream dark:text-night-bg',
  accentClass = 'text-leaf/15 dark:text-night-accent/10',
}) {
  return (
    <div className={`w-full overflow-hidden leading-none select-none relative ${flip ? 'rotate-180' : ''}`} aria-hidden="true">
      <svg
        viewBox="0 0 1440 84"
        preserveAspectRatio="none"
        className="w-full h-11 sm:h-16"
      >
        <path
          className={accentClass}
          fill="currentColor"
          d="M0,28 C280,78 520,2 820,44 C1080,80 1280,22 1440,36 L1440,84 L0,84 Z"
        />
        <path
          className={topClass}
          fill="currentColor"
          d="M0,44 C260,82 500,14 760,46 C1020,76 1240,26 1440,48 L1440,84 L0,84 Z"
        />
      </svg>
    </div>
  );
}

export default function HomePage() {
  const { showToast } = useToast();

  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [farms, setFarms] = useState([]);
  const [stats, setStats] = useState({ farmsCount: 0, productsCount: 0, certifiedCount: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [activeScene, setActiveScene] = useState(0);
  const [videoReady, setVideoReady] = useState(false);
  const [couponCopied, setCouponCopied] = useState(false);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState(null);

  const carouselRef = useRef(null);

  const loadHighlights = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [featuredRes, allProdRes, farmRes] = await Promise.all([
        api.get('/products?featured=true&limit=6'),
        api.get('/products?limit=50'),
        api.get('/farms'),
      ]);
      const allFarms = farmRes.data.data.farms || [];
      const allProducts = allProdRes.data.data.products || [];
      const totalProducts = allProdRes.data.data.pagination?.total ?? allProducts.length;
      const certifiedCount = allProducts.filter((p) => p.isOrganicCertified !== false).length;

      setFeaturedProducts(featuredRes.data.data.products || []);
      setFarms(allFarms.slice(0, 3));
      setStats({
        farmsCount: allFarms.length,
        productsCount: totalProducts,
        certifiedCount,
      });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load featured harvests.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHighlights();
  }, [loadHighlights]);

  useEffect(() => {
    const handleApiWarmed = () => {
      if (error || featuredProducts.length === 0) {
        loadHighlights();
      }
    };
    window.addEventListener('greenroots:api-warmed', handleApiWarmed);
    return () => window.removeEventListener('greenroots:api-warmed', handleApiWarmed);
  }, [error, featuredProducts.length, loadHighlights]);

  // Auto-advance the 3-chapter hero story reel every 4.5s unless reduced motion is preferred
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return undefined;

    const timer = setInterval(() => {
      setActiveScene((prev) => (prev + 1) % HERO_SCENES.length);
    }, 4500);
    return () => clearInterval(timer);
  }, []);

  const scrollCarousel = (dir) => {
    if (!carouselRef.current) return;
    const step = Math.min(carouselRef.current.clientWidth * 0.85, 380);
    carouselRef.current.scrollBy({ left: dir * step, behavior: 'smooth' });
  };

  const handleCopyCoupon = async () => {
    const code = 'WELCOME10';
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      // Fallback gracefully when clipboard permissions are unavailable
    }
    setCouponCopied(true);
    showToast(`Copied coupon ${code} — apply at checkout for seasonal savings!`);
    setTimeout(() => setCouponCopied(false), 2400);
  };

  const handleOpenQuickView = (prod) => {
    setQuickViewProduct(prod);
  };

  const handleNewsletterSubmit = (e) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setSubscribed(true);
    setNewsletterEmail('');
    showToast('Subscribed! Watch your inbox for weekly harvest alerts.');
  };

  const certifiedPct =
    stats.productsCount > 0 ? Math.round((stats.certifiedCount / stats.productsCount) * 100) : 100;

  const currentHeroScene = HERO_SCENES[activeScene] || HERO_SCENES[0];

  return (
    <div className="overflow-x-hidden">
      {/* Centered Full-Screen Cinematic Commercial Ad Hero */}
      <section className="gr-grain relative min-h-[88vh] isolate flex flex-col justify-between overflow-hidden bg-[#06140E] text-cream">
        {/* Full-Bleed Animated Commercial Background + Optional Video + 3-Scene Story Reel */}
        <div
          className="absolute inset-0 -z-10 overflow-hidden pointer-events-none"
          aria-hidden="true"
        >
          {/* Sunrise gradient backdrop */}
          <div className="absolute inset-0 bg-gradient-to-br from-[#071911] via-[#123524] to-[#1D4E38]" />
          <div className="gr-sun-pulse absolute -top-24 left-1/2 -translate-x-1/2 w-[38rem] h-[38rem] rounded-full bg-turmeric/25 blur-3xl" />
          <div className="absolute bottom-0 right-0 w-[30rem] h-[24rem] rounded-full bg-terracotta-brand/20 blur-3xl" />

          {/* Optional local HTML5 hero video layer when /hero-ad.mp4 exists in client/public/ */}
          <video
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            onLoadedData={() => setVideoReady(true)}
            onError={() => setVideoReady(false)}
            className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-700 ${
              videoReady ? 'opacity-45' : 'opacity-0'
            }`}
          >
            <source src="/hero-ad.mp4" type="video/mp4" />
          </video>

          {/* Drifting Morning Mist Layers */}
          <svg
            viewBox="0 0 1440 420"
            preserveAspectRatio="none"
            className="gr-mist-slow absolute inset-x-0 bottom-20 w-[112%] h-52 sm:h-64 text-cream/10"
          >
            <path
              fill="currentColor"
              d="M0,160 C260,90 480,210 780,140 C1040,80 1240,180 1440,130 L1440,420 L0,420 Z"
            />
          </svg>
          <svg
            viewBox="0 0 1440 420"
            preserveAspectRatio="none"
            className="gr-mist-drift absolute inset-x-0 bottom-8 w-[115%] h-44 sm:h-56 text-sage/15"
          >
            <path
              fill="currentColor"
              d="M0,190 C300,120 560,240 860,165 C1120,105 1290,200 1440,150 L1440,420 L0,420 Z"
            />
          </svg>

          {/* Scene 1: Dawn Harvest (Rising Sun + Sunrise Rays over Fields) */}
          <div
            className={`absolute inset-0 transition-all duration-700 ease-out ${
              activeScene === 0 ? 'opacity-100 scale-100' : 'opacity-0 scale-105'
            }`}
          >
            <svg viewBox="0 0 1200 700" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
              <g className="gr-sun-pulse">
                <circle cx="600" cy="230" r="210" fill="#E9A825" fillOpacity="0.14" />
                <circle cx="600" cy="230" r="126" fill="#E9A825" fillOpacity="0.28" />
                <circle cx="600" cy="230" r="76" fill="#FEF3C7" fillOpacity="0.32" />
              </g>
              <g transform="translate(880, 395)">
                <path d="M12 42 L52 12 L92 42 V94 H12 Z" fill="#C85A28" fillOpacity="0.45" />
                <path
                  d="M6 45 L52 9 L98 45"
                  fill="none"
                  stroke="#FBF8F3"
                  strokeOpacity="0.35"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
              </g>
            </svg>
          </div>

          {/* Scene 2: Farm Quality Check (Botanical Leaf & Produce Spotlight Halo) */}
          <div
            className={`absolute inset-0 transition-all duration-700 ease-out ${
              activeScene === 1 ? 'opacity-100 scale-100' : 'opacity-0 scale-105'
            }`}
          >
            <svg viewBox="0 0 1200 700" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
              <g className="gr-orbit">
                <circle
                  cx="600"
                  cy="310"
                  r="235"
                  fill="none"
                  stroke="#52B788"
                  strokeOpacity="0.3"
                  strokeWidth="2"
                  strokeDasharray="10 12"
                />
                <path d="M594 64c12-16 28-18 38-10-6 16-22 20-38 10z" fill="#52B788" fillOpacity="0.65" />
                <path d="M832 308c16 12 18 28 10 38-16-6-20-22-10-38z" fill="#E9A825" fillOpacity="0.6" />
                <path d="M366 314c-16-12-18-28-10-38 16 6 20 22 10 38z" fill="#D8F3DC" fillOpacity="0.55" />
              </g>
              <g className="gr-float-slow" transform="translate(180, 175)">
                <circle cx="95" cy="95" r="76" fill="#52B788" fillOpacity="0.16" stroke="#52B788" strokeOpacity="0.35" strokeWidth="2.5" />
                <path
                  d="M68 124 C60 80 88 52 132 48 C130 92 104 118 68 124 Z"
                  fill="#52B788"
                  fillOpacity="0.5"
                />
              </g>
              <g className="gr-float-drift" transform="translate(865, 210)">
                <circle cx="72" cy="72" r="54" fill="#C85A28" fillOpacity="0.32" />
                <circle cx="118" cy="92" r="38" fill="#E9A825" fillOpacity="0.35" />
              </g>
            </svg>
          </div>

          {/* Scene 3: Express Noon Delivery (Harvest Basket & Sweeping Eco-Route Arc) */}
          <div
            className={`absolute inset-0 transition-all duration-700 ease-out ${
              activeScene === 2 ? 'opacity-100 scale-100' : 'opacity-0 scale-105'
            }`}
          >
            <svg viewBox="0 0 1200 700" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
              <path
                d="M110 490 Q400 260 660 390 T1090 250"
                fill="none"
                stroke="#E9A825"
                strokeOpacity="0.4"
                strokeWidth="4"
                strokeDasharray="12 10"
                strokeLinecap="round"
              />
              <g className="gr-crate-glide" transform="translate(830, 260)">
                <rect x="0" y="0" width="160" height="106" rx="18" fill="#C85A28" fillOpacity="0.4" stroke="#FBF8F3" strokeOpacity="0.3" strokeWidth="2.5" />
                <path d="M18 34h124M18 68h124" stroke="#FBF8F3" strokeOpacity="0.25" strokeWidth="2.5" />
                <circle cx="52" cy="-14" r="24" fill="#E9A825" fillOpacity="0.55" />
                <circle cx="102" cy="-18" r="28" fill="#52B788" fillOpacity="0.55" />
              </g>
            </svg>
          </div>

          {/* Rolling Terraced Farm Hills along Bottom Edge */}
          <svg
            viewBox="0 0 1440 320"
            preserveAspectRatio="none"
            className="absolute inset-x-0 bottom-0 w-full h-44 sm:h-60"
          >
            <path
              fill="#2D6A4F"
              fillOpacity="0.65"
              d="M0,120 Q280,35 640,115 T1440,85 L1440,320 L0,320 Z"
            />
            <path
              fill="#1E4D37"
              fillOpacity="0.82"
              d="M0,175 Q360,95 760,175 T1440,145 L1440,320 L0,320 Z"
            />
            <path
              fill="#123524"
              d="M0,225 Q420,165 880,228 T1440,198 L1440,320 L0,320 Z"
            />
            <path
              d="M0,262 Q430,210 900,266 T1440,240"
              fill="none"
              stroke="#52B788"
              strokeOpacity="0.32"
              strokeWidth="3"
              strokeDasharray="12 10"
            />
          </svg>

          {/* Swaying Botanical Leaves Framing Left & Right Edges */}
          <svg
            viewBox="0 0 220 280"
            className="gr-sway absolute bottom-0 -left-8 sm:left-0 w-36 sm:w-52 h-auto text-[#52B788]/55"
          >
            <path
              fill="currentColor"
              d="M28 278 C16 170 72 88 168 68 C162 162 108 242 28 278 Z"
            />
            <path
              d="M28 278 C68 192 108 134 152 84"
              stroke="#0B1310"
              strokeOpacity="0.5"
              strokeWidth="4"
              strokeLinecap="round"
              fill="none"
            />
          </svg>
          <svg
            viewBox="0 0 220 280"
            className="gr-sway-delayed absolute bottom-0 -right-8 sm:right-0 w-36 sm:w-52 h-auto text-[#2D6A4F]/65"
          >
            <path
              fill="currentColor"
              d="M192 278 C204 170 148 88 52 68 C58 162 112 242 192 278 Z"
            />
          </svg>

          {/* Floating Sunlit Pollen & Morning Dew Particles */}
          {HERO_PARTICLES.map((p, idx) => (
            <span
              key={`particle-${idx}`}
              style={{ left: p.left, bottom: p.bottom, animationDelay: p.delay }}
              className={`gr-particle absolute rounded-full bg-turmeric-light/70 shadow-[0_0_10px_rgba(233,168,37,0.75)] ${p.size}`}
            />
          ))}

          {/* Rich Dark Vignette & Gradient Scrim for Guaranteed WCAG AA Legibility */}
          <div className="absolute inset-0 bg-gradient-to-b from-black/65 via-black/50 to-[#0B1310]" />
        </div>

        {/* Centered Single-Stage Hero Content */}
        <div className="relative z-10 flex-1 flex flex-col items-center justify-center text-center max-w-4xl mx-auto px-4 pt-12 pb-8">
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-black/35 backdrop-blur-md border border-turmeric/50 text-turmeric-light text-[11px] sm:text-xs font-bold uppercase tracking-[0.18em] shadow-sm mb-6">
            <Sparkles className="w-3.5 h-3.5 text-turmeric shrink-0" aria-hidden="true" />
            <span>HARVESTED AT DAWN • DELIVERED BY NOON</span>
          </span>

          <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl xl:text-[4.35rem] font-bold leading-[1.05] tracking-tight text-white mb-6">
            {HERO_WORDS.map((word, idx) => (
              <span
                key={`${word}-${idx}`}
                style={{ animationDelay: `${idx * 75}ms` }}
                className={`gr-word-rise mr-[0.26em] last:mr-0 ${
                  idx >= HERO_WORDS.length - 2 ? 'text-turmeric' : ''
                }`}
              >
                {word}
              </span>
            ))}
          </h1>

          <p className="font-sans text-base sm:text-lg text-cream/90 max-w-2xl leading-relaxed mb-8">
            Skip sterile cold-storage warehouses. Order sun-ripened heirloom vegetables, orchard
            fruits, and raw wildflower honey harvested fresh by verified local family growers.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link
              to="/shop"
              className="group inline-flex items-center gap-2.5 px-7 py-4 rounded-full bg-terracotta text-cream hover:bg-terracotta-dark dark:bg-turmeric dark:text-night-bg dark:hover:bg-turmeric-glow font-semibold text-sm shadow-[0_0_28px_rgba(200,90,40,0.45)] dark:shadow-[0_0_28px_rgba(233,168,37,0.4)] hover:scale-[1.03] active:scale-[0.98] transition-all duration-200"
            >
              <span>Shop Fresh Harvest</span>
              <ArrowRight
                className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1.5"
                aria-hidden="true"
              />
            </Link>
            <Link
              to="/farms"
              className="inline-flex items-center gap-2 px-7 py-4 rounded-full border border-white/35 bg-white/10 backdrop-blur-md text-white font-semibold text-sm hover:bg-white/20 transition-all duration-200"
            >
              Explore Partner Farms
            </Link>
          </div>
        </div>

        {/* Bottom Hero Story Reel Progress Controls & Floating Chapter Tag */}
        <div className="relative z-20 max-w-5xl w-full mx-auto px-4 pb-7 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div
            role="status"
            aria-live="polite"
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-black/50 backdrop-blur-md border border-turmeric/40 text-turmeric-light text-xs font-semibold"
          >
            <Sprout className="w-3.5 h-3.5 text-turmeric shrink-0" aria-hidden="true" />
            <span>{currentHeroScene.tag}</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2" role="group" aria-label="Hero story chapters">
            {HERO_SCENES.map((scene, idx) => {
              const isCurrent = idx === activeScene;
              return (
                <button
                  key={scene.id}
                  type="button"
                  onClick={() => setActiveScene(idx)}
                  aria-pressed={isCurrent}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-[11px] sm:text-xs font-semibold transition-all duration-200 border ${
                    isCurrent
                      ? 'bg-turmeric text-[#123524] border-turmeric shadow-sm'
                      : 'bg-black/45 text-cream/85 border-white/20 hover:bg-black/65 hover:text-white'
                  }`}
                >
                  <span>{scene.chapter}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Infinite Kinetic Promo Marquee */}
      <div
        className="gr-marquee bg-turmeric text-[#123524] border-y border-[#123524]/15 py-3.5 select-none"
        aria-label="Market highlights"
      >
        <div className="gr-marquee-track font-sans text-xs sm:text-sm font-extrabold uppercase tracking-[0.16em]">
          <div className="flex items-center shrink-0">
            {MARQUEE_ITEMS.map((item) => (
              <span key={`m1-${item}`} className="inline-flex items-center gap-5 px-5">
                <span aria-hidden="true">★</span>
                <span>{item}</span>
              </span>
            ))}
          </div>
          <div className="gr-marquee-dup flex items-center shrink-0" aria-hidden="true">
            {MARQUEE_ITEMS.map((item) => (
              <span key={`m2-${item}`} className="inline-flex items-center gap-5 px-5">
                <span>★</span>
                <span>{item}</span>
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Commercial Storyboard Spotlight Section (3-Beat Visual Showcase) */}
      <section className="bg-linen/70 dark:bg-night-surface border-b border-bark/10 dark:border-night-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <RevealSection className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-xs uppercase tracking-widest text-leaf dark:text-night-accent font-semibold mb-1">
              Our Harvest Promise
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-forest dark:text-night-text">
              Three Beats From Morning Soil to Your Plate
            </h2>
          </RevealSection>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {STORYBOARD_BEATS.map((beat, idx) => (
              <StoryboardCard key={beat.step} beat={beat} index={idx} />
            ))}
          </div>
        </div>
      </section>

      {/* Categories Strip */}
      <RevealSection className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs uppercase tracking-widest text-leaf dark:text-night-accent font-semibold mb-1">
              Browse by Aisle
            </p>
            <h2 className="font-serif text-3xl font-bold text-forest dark:text-night-text">
              Seasonal Organic Aisles
            </h2>
          </div>
          <Link
            to="/shop"
            className="text-sm font-semibold text-terracotta hover:text-terracotta-dark dark:text-turmeric dark:hover:text-turmeric-glow inline-flex items-center gap-1"
          >
            View all <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {CATEGORIES.map((cat) => (
            <Link
              key={cat.name}
              to={`/shop?category=${encodeURIComponent(cat.name)}`}
              className="gr-card p-5 hover:-translate-y-1.5 hover:shadow-card-hover hover:border-terracotta-brand/40 dark:hover:border-turmeric/50 transition-all duration-200 group"
            >
              <div
                className={`w-12 h-12 rounded-2xl ${cat.bgClass} flex items-center justify-center mb-4 group-hover:scale-105 transition-transform`}
              >
                <svg viewBox="0 0 24 24" className={`w-6 h-6 ${cat.iconColor}`} aria-hidden="true">
                  <path
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d={cat.path}
                  />
                </svg>
              </div>
              <h3 className="font-serif text-base sm:text-lg font-semibold text-forest dark:text-night-text group-hover:text-terracotta dark:group-hover:text-turmeric transition-colors">
                {cat.name}
              </h3>
              <p className="text-xs text-bark/75 dark:text-night-muted mt-1">{cat.desc}</p>
            </Link>
          ))}
        </div>

        {/* Dedicated Farm Kitchen / Fast Food Promo Card */}
        <div className="mt-8 rounded-3xl bg-gradient-to-r from-[#2B1710] via-[#4A2516] to-[#123524] dark:from-[#1A110E] dark:via-[#2C1912] dark:to-[#0F241B] border border-turmeric/35 p-6 sm:p-8 text-cream shadow-card flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-turmeric text-[#123524] text-xs font-extrabold uppercase tracking-wider">
              <UtensilsCrossed className="w-3.5 h-3.5" aria-hidden="true" />
              New • GreenRoots Farm Café
            </span>
            <h3 className="font-serif text-2xl sm:text-3xl font-bold text-white">
              Craving Ready-to-Eat? Try Farm-Fresh Fast Food
            </h3>
            <p className="text-sm text-cream/90 leading-relaxed">
              Wood-fired flatbreads, smoky paneer sourdough burgers, avocado corn wraps &amp; cold-pressed Alphonso mango shakes—made to order from harvest produce starting at {formatCurrency(129)}.
            </p>
          </div>
          <Link
            to="/fast-food"
            className="group shrink-0 inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-terracotta text-cream hover:bg-terracotta-dark dark:bg-turmeric dark:text-night-bg dark:hover:bg-turmeric-glow font-semibold text-sm shadow-sm transition-all duration-200"
          >
            <span>Explore Fast Food Menu</span>
            <ArrowRight
              className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1"
              aria-hidden="true"
            />
          </Link>
        </div>
      </RevealSection>

      {/* Featured Harvest Spotlight Carousel */}
      <RevealSection className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs uppercase tracking-widest text-leaf dark:text-night-accent font-semibold mb-1">
              Picked This Week
            </p>
            <h2 className="font-serif text-3xl font-bold text-forest dark:text-night-text">
              Featured Harvest Spotlight
            </h2>
          </div>
          <div className="flex items-center gap-3">
            {featuredProducts.length > 1 && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => scrollCarousel(-1)}
                  aria-label="Scroll featured produce left"
                  className="p-2 rounded-full border border-bark/15 bg-white text-forest hover:bg-linen dark:border-night-border dark:bg-night-elevated dark:text-night-text dark:hover:bg-night-border transition"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollCarousel(1)}
                  aria-label="Scroll featured produce right"
                  className="p-2 rounded-full border border-bark/15 bg-white text-forest hover:bg-linen dark:border-night-border dark:bg-night-elevated dark:text-night-text dark:hover:bg-night-border transition"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
            <Link
              to="/shop"
              className="text-sm font-semibold text-terracotta hover:text-terracotta-dark dark:text-turmeric dark:hover:text-turmeric-glow inline-flex items-center gap-1"
            >
              Explore market <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {loading ? (
          <ProductGridSkeleton count={3} />
        ) : error ? (
          <ErrorState
            title="Could not load featured harvests"
            message={error}
            onRetry={loadHighlights}
          />
        ) : featuredProducts.length === 0 ? (
          <EmptyState
            illustration="search"
            title="No featured harvests right now"
            description="Browse the full Harvest Market to see all seasonal produce."
            actionLabel="Browse Market"
            actionTo="/shop"
          />
        ) : (
          <div
            ref={carouselRef}
            className="flex gap-6 overflow-x-auto snap-x snap-mandatory pb-4 -mx-1 px-1 scroll-smooth"
          >
            {featuredProducts.map((product) => (
              <div
                key={product._id}
                className="snap-start shrink-0 w-[86%] sm:w-[48%] lg:w-[31.8%]"
              >
                <ProductCard product={product} onQuickView={handleOpenQuickView} />
              </div>
            ))}
          </div>
        )}
      </RevealSection>

      {/* Wavy Divider into Live Impact Counters & Seasonal Promo Banner */}
      <WaveDivider topClass="text-linen/90 dark:text-night-surface" />

      <section className="gr-grain bg-linen/90 dark:bg-night-surface border-b border-bark/10 dark:border-night-border">
        {/* Live API Impact Counters */}
        <RevealSection className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="rounded-3xl bg-forest dark:bg-night-elevated border border-forest-light/25 dark:border-night-border p-8 sm:p-10 text-cream shadow-float grid grid-cols-1 sm:grid-cols-3 gap-6 text-center">
            <div>
              <p className="font-serif text-4xl sm:text-5xl font-bold text-turmeric">
                <CountUpStat target={stats.farmsCount} />
              </p>
              <p className="text-sm font-semibold text-cream mt-1">Partner Farms</p>
              <p className="text-xs text-cream/85 mt-0.5">Verified regenerative growers</p>
            </div>
            <div className="sm:border-x border-white/15">
              <p className="font-serif text-4xl sm:text-5xl font-bold text-turmeric-light">
                <CountUpStat target={stats.productsCount} />
              </p>
              <p className="text-sm font-semibold text-cream mt-1">Fresh Harvest Items</p>
              <p className="text-xs text-cream/85 mt-0.5">Updated live from farm stock</p>
            </div>
            <div>
              <p className="font-serif text-4xl sm:text-5xl font-bold text-leaf-soft">
                <CountUpStat target={certifiedPct} suffix="%" />
              </p>
              <p className="text-sm font-semibold text-cream mt-1">Certified Organic</p>
              <p className="text-xs text-cream/85 mt-0.5">
                {stats.certifiedCount} lab-tested spray-free listings
              </p>
            </div>
          </div>
        </RevealSection>

        {/* High-Contrast Seasonal Offer Banner with Copy Coupon */}
        <RevealSection className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
          <div className="rounded-3xl bg-gradient-to-r from-[#123524] via-[#1C4934] to-[#2D6A4F] dark:from-[#0B1310] dark:via-[#13201B] dark:to-[#1B2D25] border border-turmeric/40 p-7 sm:p-10 text-cream shadow-float flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-turmeric text-[#123524] text-xs font-extrabold uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                Seasonal Harvest Offer
              </span>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-white">
                Save 10% on Your First Farm-Fresh Crate
              </h2>
              <p className="text-sm text-cream/90">
                Copy your seasonal harvest code and apply it directly during checkout on orders above ₹400.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/25 pl-4 pr-1.5 py-1.5 backdrop-blur-sm">
                <span className="font-mono text-sm font-bold tracking-widest text-turmeric-light">
                  WELCOME10
                </span>
                <button
                  type="button"
                  onClick={handleCopyCoupon}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-turmeric text-[#123524] hover:bg-turmeric-glow font-bold text-xs transition active:scale-95"
                >
                  {couponCopied ? (
                    <>
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      Copy Coupon
                    </>
                  )}
                </button>
              </div>
              <Link
                to="/shop"
                className="inline-flex items-center gap-1.5 px-5 py-3 rounded-full bg-terracotta text-cream hover:bg-terracotta-dark dark:bg-turmeric dark:text-night-bg dark:hover:bg-turmeric-glow text-xs font-bold transition shadow-sm"
              >
                Redeem Now <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </RevealSection>
      </section>

      {/* Partner Farms Preview */}
      {farms.length > 0 && (
        <RevealSection className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs uppercase tracking-widest text-leaf dark:text-night-accent font-semibold mb-1">
                Know Your Grower
              </p>
              <h2 className="font-serif text-3xl font-bold text-forest dark:text-night-text">
                Partner Regenerative Farms
              </h2>
            </div>
            <Link
              to="/farms"
              className="text-sm font-semibold text-terracotta hover:text-terracotta-dark dark:text-turmeric dark:hover:text-turmeric-glow inline-flex items-center gap-1"
            >
              All farms <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {farms.map((farm) => (
              <Link
                key={farm._id}
                to={`/shop?farm=${farm._id}`}
                className="gr-card-interactive overflow-hidden group flex flex-col"
              >
                <div className="aspect-[16/10] overflow-hidden bg-linen dark:bg-night-elevated">
                  <img
                    src={farm.imageUrl}
                    alt={farm.name}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-center gap-1.5 text-xs text-leaf dark:text-night-accent font-semibold mb-1">
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    {farm.location}
                  </div>
                  <h3 className="font-serif text-xl font-bold text-forest dark:text-night-text group-hover:text-terracotta dark:group-hover:text-turmeric transition-colors mb-2">
                    {farm.name}
                  </h3>
                  <p className="text-sm text-bark/80 dark:text-night-muted line-clamp-2 mb-4 flex-1">
                    {farm.bio}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {(farm.certifications || []).slice(0, 2).map((cert) => (
                      <span
                        key={cert}
                        className="px-2.5 py-0.5 rounded-full bg-leaf-soft text-forest dark:bg-emerald-950/70 dark:text-night-accent dark:border dark:border-emerald-800/50 text-xs font-medium"
                      >
                        {cert}
                      </span>
                    ))}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </RevealSection>
      )}

      {/* Leaf-shaped / Wavy SVG Divider */}
      <div className="max-w-7xl mx-auto px-4 flex items-center justify-center gap-3 py-2" aria-hidden="true">
        <span className="h-px flex-1 bg-bark/10 dark:bg-night-border" />
        <Leaf className="w-5 h-5 text-leaf dark:text-night-accent" />
        <span className="h-px flex-1 bg-bark/10 dark:bg-night-border" />
      </div>

      {/* Customer Testimonials Row */}
      <RevealSection className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <p className="text-xs uppercase tracking-widest text-leaf dark:text-night-accent font-semibold mb-1">
            Kitchen Stories
          </p>
          <h2 className="font-serif text-3xl font-bold text-forest dark:text-night-text">
            Loved by Home Cooks Across India
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {TESTIMONIALS.map((t) => (
            <div key={t.name} className="gr-card p-6 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-0.5 text-turmeric" role="img" aria-label="5 out of 5 stars">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star key={n} className="w-4 h-4 fill-turmeric text-turmeric" aria-hidden="true" />
                    ))}
                  </div>
                  <Quote className="w-5 h-5 text-terracotta/30 dark:text-turmeric/30" aria-hidden="true" />
                </div>
                <p className="text-sm text-bark/85 dark:text-night-text/90 leading-relaxed">
                  &ldquo;{t.quote}&rdquo;
                </p>
              </div>
              <div className="pt-3 border-t border-bark/10 dark:border-night-border flex items-center justify-between gap-2 text-xs">
                <div>
                  <p className="font-bold text-forest dark:text-night-text">{t.name}</p>
                  <p className="text-bark/75 dark:text-night-muted">{t.city}</p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-linen dark:bg-night-elevated text-bark/80 dark:text-night-muted font-medium">
                  {t.item}
                </span>
              </div>
            </div>
          ))}
        </div>
      </RevealSection>

      {/* Harvest Newsletter Box */}
      <RevealSection className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pb-6">
        <div className="gr-grain overflow-hidden rounded-3xl bg-gradient-to-br from-linen via-cream to-leaf-soft/40 dark:from-night-surface dark:via-night-elevated dark:to-emerald-950/40 border border-bark/10 dark:border-night-border p-6 sm:p-10 shadow-card">
          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7 space-y-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-terracotta dark:text-turmeric">
                <Mail className="w-4 h-4" /> Weekly Harvest Dispatch
              </span>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-forest dark:text-night-text">
                Get Early Access to Seasonal Crops
              </h2>
              <p className="text-sm text-bark/80 dark:text-night-muted">
                Every Friday morning, receive a crisp note on what our farms are harvesting next week—plus seasonal subscriber coupon codes.
              </p>
            </div>

            <div className="lg:col-span-5">
              {subscribed ? (
                <div className="rounded-2xl bg-leaf-soft/70 dark:bg-emerald-950/60 border border-leaf/30 dark:border-emerald-700/50 p-4 flex items-center gap-3 text-sm font-semibold text-forest dark:text-night-accent">
                  <CheckCircle2 className="w-5 h-5 shrink-0" />
                  <span>You&apos;re on the list for Friday harvest notes!</span>
                </div>
              ) : (
                <form onSubmit={handleNewsletterSubmit} className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="email"
                    required
                    value={newsletterEmail}
                    onChange={(e) => setNewsletterEmail(e.target.value)}
                    placeholder="you@example.com"
                    aria-label="Email address for weekly harvest dispatch"
                    className="flex-1 min-w-0 px-4 py-3 rounded-full border border-bark/15 bg-white text-bark placeholder:text-bark/65 text-sm dark:border-night-border dark:bg-night-bg dark:text-night-text dark:placeholder:text-night-muted/70"
                  />
                  <button
                    type="submit"
                    className="px-6 py-3 rounded-full bg-terracotta text-cream hover:bg-terracotta-dark dark:bg-turmeric dark:text-night-bg dark:hover:bg-turmeric-glow font-semibold text-sm shadow-sm transition shrink-0"
                  >
                    Subscribe
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </RevealSection>

      {/* Product Quick View Modal */}
      <Modal
        isOpen={Boolean(quickViewProduct)}
        onClose={() => setQuickViewProduct(null)}
        title={quickViewProduct?.name || 'Quick View'}
        maxWidthClass="max-w-2xl"
      >
        {quickViewProduct && (
          <div className="grid sm:grid-cols-2 gap-6 items-start">
            <div className="relative rounded-2xl overflow-hidden bg-linen dark:bg-night-elevated aspect-[5/4]">
              <img
                src={quickViewProduct.imageUrl}
                alt={quickViewProduct.name}
                className="w-full h-full object-cover"
              />
              {quickViewProduct.isOrganicCertified && (
                <div className="absolute top-3 left-3">
                  <Badge
                    variant="organic"
                    className="bg-forest/80 backdrop-blur-md text-cream border border-white/25 dark:bg-night-bg/85 dark:text-night-accent dark:border-night-accent/35"
                  >
                    Certified Organic
                  </Badge>
                </div>
              )}
            </div>

            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="uppercase tracking-wider font-semibold text-leaf dark:text-night-accent">
                  {quickViewProduct.category}
                </span>
                <Rating
                  value={quickViewProduct.rating}
                  count={quickViewProduct.numReviews}
                  size="sm"
                  showValue
                />
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs text-bark/80 dark:text-night-muted">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-linen dark:bg-night-elevated border border-bark/10 dark:border-night-border">
                  <MapPin className="w-3.5 h-3.5 text-leaf dark:text-night-accent" aria-hidden="true" />
                  {quickViewProduct.farm?.name || 'Partner Organic Farm'}
                </span>
                {quickViewProduct.season && (
                  <span className="px-2.5 py-1 rounded-full bg-linen dark:bg-night-elevated">
                    Season: {quickViewProduct.season}
                  </span>
                )}
              </div>

              <p className="text-sm text-bark/85 dark:text-night-muted leading-relaxed">
                {quickViewProduct.description}
              </p>

              <div className="pt-2 border-t border-bark/10 dark:border-night-border flex items-baseline justify-between">
                <div>
                  <span className="gr-price text-2xl">{formatCurrency(quickViewProduct.price)}</span>
                  <span className="text-xs text-bark/75 dark:text-night-muted">
                    {' '}
                    / {quickViewProduct.unit}
                  </span>
                </div>
                <span className="text-xs font-medium text-bark/75 dark:text-night-muted">
                  {quickViewProduct.stock > 0
                    ? `${quickViewProduct.stock} in stock`
                    : 'Currently sold out'}
                </span>
              </div>

              <div className="pt-1">
                <CartActionButton
                  product={quickViewProduct}
                  size="md"
                  addLabel="Add to Basket"
                  className="w-full"
                  onBeforeNavigate={() => setQuickViewProduct(null)}
                />
              </div>

              <div className="pt-1">
                <Link
                  to={`/products/${quickViewProduct._id}`}
                  onClick={() => setQuickViewProduct(null)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-forest dark:text-night-accent hover:underline"
                >
                  View full harvest details <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
