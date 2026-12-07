import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  FileText,
  Lock,
  RefreshCcw,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { formatCurrency } from '../utils/formatters';

const POLICY_TABS = [
  { key: 'terms', label: 'Terms & Conditions', to: '/terms' },
  { key: 'privacy', label: 'Privacy Policy', to: '/privacy' },
  { key: 'refund', label: 'Refund & Cancellation Policy', to: '/refund-policy' },
  { key: 'shipping', label: 'Shipping & Delivery Policy', to: '/shipping-policy' },
];

const POLICIES = {
  terms: {
    eyebrow: 'Marketplace Agreement',
    title: 'Terms & Conditions',
    updatedAt: 'December 7, 2026',
    summary:
      'Welcome to GreenRoots (Organic Harvest Market). By browsing, registering an account, or placing a fresh harvest order with our platform, you agree to the terms below.',
    icon: FileText,
    sections: [
      {
        heading: '1. Account Registration & Eligibility',
        paragraphs: [
          'To add produce to your basket, post verified product reviews, or place an order, you must register a customer account using an accurate name, email address, and verifiable Indian contact details.',
          'You are responsible for maintaining the confidentiality of your account session and for all orders placed under your account. GreenRoots reserves the right to suspend accounts involved in fraudulent activity or policy abuse.',
        ],
      },
      {
        heading: '2. Product Pricing (INR) & Harvest Availability',
        paragraphs: [
          'All produce prices, delivery fees, applicable taxes (8%), and coupon discounts are displayed in Indian Rupees (₹ / INR). Final order totals, shipping charges, and coupon eligibility are always verified and recomputed server-side at checkout.',
          'Because our produce is harvested fresh to order from regenerative partner farms, inventory quantities fluctuate with seasonal yields and weather. In rare cases where a harvest lot sells out before dispatch, affected items are flagged during cart validation or refunded promptly.',
        ],
      },
      {
        heading: '3. Acceptable Use',
        paragraphs: [
          'Customers may submit honest ratings and reviews only for produce available on the marketplace. Automated scraping, interfering with payment signature verification, attempting to bypass stock or coupon rules, or uploading unlawful content is strictly prohibited.',
        ],
      },
      {
        heading: '4. Intellectual Property',
        paragraphs: [
          'All GreenRoots trademarks, geometric-botanical emblems, custom SVG illustrations, editorial copy, and storefront software belong to GreenRoots Organic Marketplace and may not be reproduced or redistributed for commercial use without written consent.',
        ],
      },
      {
        heading: '5. Limitation of Liability & Governing Law',
        paragraphs: [
          'Natural variations in shape, colour, and sweetness are hallmarks of pesticide-free organic produce. To the fullest extent permitted by law, GreenRoots’ aggregate liability for any order dispute is limited to the total amount paid for that order.',
          'These Terms & Conditions are governed by and construed in accordance with the laws of India, and any disputes are subject to the exclusive jurisdiction of competent courts in Jaipur, Rajasthan, India.',
        ],
      },
    ],
  },
  privacy: {
    eyebrow: 'Data Stewardship',
    title: 'Privacy Policy',
    updatedAt: 'December 7, 2026',
    summary:
      'GreenRoots respects your privacy. This policy explains what personal details we collect to fulfil fresh farm deliveries, how we protect payment sessions, and your control over your information.',
    icon: Lock,
    sections: [
      {
        heading: '1. Personal Information We Collect',
        paragraphs: [
          'When you create an account or check out, we collect only the details necessary to fulfil your order and support your customer account:',
        ],
        bullets: [
          'Identity & contact details: full name, email address, and 10-digit Indian mobile number.',
          'Delivery address book: street address, landmark, locality, 6-digit Indian pincode, city, state, and address label (Home / Work).',
          'Order & review records: purchased items, applied coupon codes, payment status/reference IDs, and reviews you publish.',
        ],
      },
      {
        heading: '2. Session Cookies & Razorpay Payment Security',
        paragraphs: [
          'Authentication relies on signed JWT tokens stored inside secure httpOnly cookies to protect your session from unauthorized client-side script access. You can sign out at any time from the navigation bar to clear your cookie and local cart state.',
          'Online payments (Cards, UPI, Net Banking, and Wallets) are processed securely through Razorpay. GreenRoots never collects, views, or stores your full card number, CVV, or UPI PIN—only verified Razorpay order/payment IDs and cryptographic HMAC signatures.',
        ],
      },
      {
        heading: '3. Zero Sale of Personal Data',
        paragraphs: [
          'We never sell, rent, or trade your personal information to third-party advertisers or data brokers. Shipping address details are shared strictly with our partner farm packing teams and local dispatch partners to complete delivery.',
        ],
      },
      {
        heading: '4. Your Data Rights',
        paragraphs: [
          'You can view, add, update, or remove saved delivery addresses anytime from your Profile page, inspect your full order history in My Orders, or contact GreenRoots support to request account correction or deletion.',
        ],
      },
    ],
  },
  refund: {
    eyebrow: 'Freshness Guarantee',
    title: 'Refund & Cancellation Policy',
    updatedAt: 'December 7, 2026',
    summary:
      'We harvest organic produce fresh for every basket. Review when orders can be cancelled, how to report damaged or spoiled perishable items, and when refunds arrive via Razorpay.',
    icon: RefreshCcw,
    sections: [
      {
        heading: '1. Order Cancellations Before Dispatch',
        paragraphs: [
          'You may cancel eligible orders from your My Orders or Order Detail page at any time before the order enters farm harvesting or shipping dispatch (pending, confirmed, or awaiting_payment statuses). Reserved farm inventory and single-use coupons are restored automatically upon cancellation.',
          'Unpaid online checkout orders left in awaiting_payment status are cancelled automatically after 30 minutes, releasing reserved produce back into live farm stock.',
        ],
      },
      {
        heading: '2. Perishable Organic Produce Quality Guarantee',
        paragraphs: [
          'Because fresh vegetables, berries, herbs, and pasture dairy are perishable food items, completed deliveries cannot be returned to stock for resale. Instead, every order is backed by our 100% Farm-Gate Freshness Guarantee.',
        ],
      },
      {
        heading: '3. Reporting Damaged or Spoiled Items (24-Hour Window)',
        paragraphs: [
          'If any item arrives bruised, spoiled, tampered with, or missing from your crate, please contact our support team within 24 hours of delivery with your Order Number and clear photo proof showing the produce condition and crate label.',
          'Once reviewed, we will issue either a prompt full replacement in the next morning’s dispatch or a full refund for the affected item(s).',
        ],
      },
      {
        heading: '4. 5–7 Business Day Refund Timeline',
        paragraphs: [
          'Approved refunds for prepaid online orders are initiated immediately via Razorpay back to your original payment method (UPI, Credit/Debit Card, Net Banking, or Wallet) and typically credit within 5–7 business days depending on your issuing bank.',
          'For cancelled or eligible Cash on Delivery (COD) orders where cash was not yet collected, no refund transfer is required; where cash was collected on doorstep delivery, approved refunds are settled to your designated bank/UPI account within 5–7 business days.',
        ],
      },
    ],
  },
  shipping: {
    eyebrow: 'Farm-to-Door Logistics',
    title: 'Shipping & Delivery Policy',
    updatedAt: 'December 7, 2026',
    summary:
      'Learn about serviceable Indian pincodes, dawn harvest dispatch windows, delivery charges, and payment handling at the doorstep.',
    icon: Truck,
    sections: [
      {
        heading: '1. Serviceable Indian Pincodes',
        paragraphs: [
          'GreenRoots currently delivers across serviceable locations within India. At checkout, entering a valid 6-digit Indian pincode verifies city, locality, and state alignment automatically via India Post records before an order is confirmed.',
        ],
      },
      {
        heading: '2. Dawn-Harvested Dispatch Windows & Estimates',
        paragraphs: [
          'Orders placed before the daily farm cut-off are queued for the next sunrise harvest. Once harvested at dawn and inspected at the farm gate, crates enter local eco-delivery dispatch:',
        ],
        bullets: [
          'Same-day / next-day local delivery (within 6–24 hours of harvest) for metro and farm-corridor pincodes.',
          '2–3 business days estimated arrival for extended regional pincodes across India.',
          'Estimated delivery windows are displayed clearly on every Order Confirmation and Order Detail page.',
        ],
      },
      {
        heading: '3. Shipping Charges & Free Delivery Threshold',
        paragraphs: [
          `Orders with an organic produce subtotal of ${formatCurrency(50)} or more qualify automatically for FREE farm-direct delivery. Orders under ${formatCurrency(50)} carry a flat ${formatCurrency(5.99)} local delivery fee.`,
        ],
      },
      {
        heading: '4. Online Payment & Cash on Delivery Handling',
        paragraphs: [
          'You may pay upfront via Razorpay (Cards, UPI, Net Banking, Wallets) for contactless priority dispatch, or choose Cash on Delivery (COD) where available. For COD crates, our delivery partner marks payment as collected upon doorstep handover.',
        ],
      },
    ],
  },
};

/**
 * Shared legal & marketplace policy page supporting Terms, Privacy, Refund, and Shipping routes.
 */
export default function PolicyPage({ policyKey = 'terms' }) {
  const policy = POLICIES[policyKey] || POLICIES.terms;
  const Icon = policy.icon;

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' });
  }, [policyKey]);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-8">
      <div className="space-y-4">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-forest hover:text-forest-light dark:text-night-accent dark:hover:text-sage-soft transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Home
        </Link>

        <div className="flex flex-wrap items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-linen dark:bg-night-elevated border border-bark/10 dark:border-night-border flex items-center justify-center text-leaf dark:text-night-accent">
            <Icon className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs uppercase tracking-widest text-leaf dark:text-night-accent font-semibold">
              {policy.eyebrow} · Updated {policy.updatedAt}
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold text-forest dark:text-night-text">
              {policy.title}
            </h1>
          </div>
        </div>

        <p className="text-sm sm:text-base text-bark/85 dark:text-night-muted leading-relaxed">
          {policy.summary}
        </p>

        {/* Quick-switch tabs across all 4 policies */}
        <nav aria-label="Store policies" className="flex flex-wrap gap-2 pt-2">
          {POLICY_TABS.map((tab) => {
            const active = tab.key === policyKey;
            return (
              <Link
                key={tab.key}
                to={tab.to}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition border ${
                  active
                    ? 'bg-forest text-cream border-forest dark:bg-turmeric dark:text-night-bg dark:border-turmeric'
                    : 'bg-white text-forest border-bark/15 hover:bg-linen dark:bg-night-surface dark:text-night-text dark:border-night-border dark:hover:bg-night-elevated'
                }`}
              >
                {tab.label}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="space-y-5">
        {policy.sections.map((section) => (
          <section key={section.heading} className="gr-card p-6 sm:p-7 space-y-3">
            <h2 className="font-serif text-xl font-bold text-forest dark:text-night-text">
              {section.heading}
            </h2>
            {section.paragraphs?.map((para, idx) => (
              <p
                key={idx}
                className="text-sm text-bark/85 dark:text-night-muted leading-relaxed"
              >
                {para}
              </p>
            ))}
            {section.bullets && (
              <ul className="list-disc pl-5 space-y-1.5 text-sm text-bark/85 dark:text-night-muted">
                {section.bullets.map((bullet, idx) => (
                  <li key={idx}>{bullet}</li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>

      <div className="rounded-3xl bg-linen/90 dark:bg-night-surface border border-bark/10 dark:border-night-border p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-leaf dark:text-night-accent shrink-0 mt-0.5" aria-hidden="true" />
          <p className="text-xs sm:text-sm text-bark/85 dark:text-night-muted">
            Questions about an order or refund? Keep your Order Number handy from{' '}
            <Link to="/orders" className="font-semibold text-forest dark:text-night-accent underline">
              My Orders
            </Link>
            .
          </p>
        </div>
        <Link
          to="/shop"
          className="inline-flex items-center justify-center px-5 py-2.5 rounded-full bg-terracotta text-cream hover:bg-terracotta-dark dark:bg-turmeric dark:text-night-bg dark:hover:bg-turmeric-glow text-xs font-semibold transition shrink-0"
        >
          Browse Harvest Market
        </Link>
      </div>
    </div>
  );
}
