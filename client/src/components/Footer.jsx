import { Link } from 'react-router-dom';
import { Leaf, ShieldCheck, Truck } from 'lucide-react';
import leafMark from '../assets/leafMark.svg';
import { formatCurrency } from '../utils/formatters';

export default function Footer() {
  return (
    <footer className="bg-forest-dark dark:bg-night-surface border-t border-forest-light/20 dark:border-night-border text-cream/90 dark:text-night-text mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-10">
        <div className="sm:col-span-2">
          <Link to="/" className="inline-flex items-center gap-3 mb-4 group">
            <img
              src={leafMark}
              alt="GreenRoots organic harvest emblem"
              className="w-10 h-10 shrink-0 group-hover:scale-105 transition-transform duration-200"
            />
            <div className="leading-none">
              <span className="font-serif text-2xl font-bold text-white tracking-[0.02em] block">
                GreenRoots
              </span>
              <span className="text-[10px] uppercase tracking-[0.22em] text-turmeric font-bold mt-1 block">
                Organic Harvest Market
              </span>
            </div>
          </Link>
          <p className="text-sm text-cream/80 dark:text-night-muted max-w-md leading-relaxed">
            Connecting conscientious kitchens directly with certified organic, regenerative family farms.
            Harvested within 24 hours of dispatch—zero cold-storage warehouses, zero synthetic pesticides.
          </p>
          <div className="flex flex-wrap gap-4 mt-5 text-xs text-leaf-soft dark:text-night-accent">
            <span className="inline-flex items-center gap-1.5">
              <Leaf className="w-4 h-4 text-leaf-light dark:text-night-accent" /> 100% Certified Organic
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Truck className="w-4 h-4 text-turmeric dark:text-turmeric" /> Free Delivery Over {formatCurrency(50)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-leaf-light dark:text-night-accent" /> Fair Farmer Pay
            </span>
          </div>
        </div>

        <div>
          <h2 className="font-serif text-base font-semibold text-white mb-3">Marketplace</h2>
          <ul className="space-y-2 text-sm text-cream/75 dark:text-night-muted">
            <li><Link to="/shop" className="hover:text-white transition">All Organic Produce</Link></li>
            <li><Link to="/fast-food" className="hover:text-white transition">Farm Café &amp; Fast Food</Link></li>
            <li><Link to="/shop?category=Vegetables" className="hover:text-white transition">Fresh Vegetables</Link></li>
            <li><Link to="/shop?category=Fruits" className="hover:text-white transition">Orchard Fruits</Link></li>
            <li><Link to="/shop?category=Dairy%20%26%20Eggs" className="hover:text-white transition">Pasture Dairy &amp; Eggs</Link></li>
          </ul>
        </div>

        <div>
          <h2 className="font-serif text-base font-semibold text-white mb-3">Community</h2>
          <ul className="space-y-2 text-sm text-cream/75 dark:text-night-muted">
            <li><Link to="/farms" className="hover:text-white transition">Partner Farms</Link></li>
            <li><Link to="/orders" className="hover:text-white transition">Track Your Harvest</Link></li>
            <li><Link to="/register" className="hover:text-white transition">Create Account</Link></li>
          </ul>
        </div>

        <div>
          <h2 className="font-serif text-base font-semibold text-white mb-3">Policies</h2>
          <ul className="space-y-2 text-sm text-cream/75 dark:text-night-muted">
            <li><Link to="/terms" className="hover:text-white transition">Terms &amp; Conditions</Link></li>
            <li><Link to="/privacy" className="hover:text-white transition">Privacy Policy</Link></li>
            <li><Link to="/refund-policy" className="hover:text-white transition">Refund &amp; Cancellation Policy</Link></li>
            <li><Link to="/shipping-policy" className="hover:text-white transition">Shipping Policy</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 dark:border-night-border py-5 text-center text-xs text-cream/80 dark:text-night-muted">
        © {new Date().getFullYear()} GreenRoots Organic Marketplace. Grown with soil-first stewardship.
      </div>
    </footer>
  );
}
