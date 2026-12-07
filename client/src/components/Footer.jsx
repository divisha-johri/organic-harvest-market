import { Link } from 'react-router-dom';
import { Sprout, Leaf, ShieldCheck, Truck } from 'lucide-react';
import { formatCurrency } from '../utils/formatters';

export default function Footer() {
  return (
    <footer className="bg-forest dark:bg-night-surface dark:border-t dark:border-night-border text-cream/90 dark:text-night-text mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-4 gap-10">
        <div className="md:col-span-2">
          <div className="flex items-center gap-2.5 mb-3">
            <Sprout className="w-6 h-6 text-sage dark:text-night-accent" />
            <span className="font-serif text-2xl font-bold text-white">GreenRoots</span>
          </div>
          <p className="text-sm text-cream/75 dark:text-night-muted max-w-md leading-relaxed">
            Connecting conscientious kitchens directly with certified organic, regenerative family farms.
            Harvested within 24 hours of dispatch—zero cold-storage warehouses, zero synthetic pesticides.
          </p>
          <div className="flex flex-wrap gap-4 mt-5 text-xs text-sage-soft dark:text-night-accent">
            <span className="inline-flex items-center gap-1.5">
              <Leaf className="w-4 h-4" /> 100% Certified Organic
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Truck className="w-4 h-4" /> Free Delivery Over {formatCurrency(50)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" /> Fair Farmer Pay
            </span>
          </div>
        </div>

        <div>
          <h4 className="font-serif text-base font-semibold text-white mb-3">Marketplace</h4>
          <ul className="space-y-2 text-sm text-cream/75 dark:text-night-muted">
            <li><Link to="/shop" className="hover:text-white transition">All Organic Produce</Link></li>
            <li><Link to="/shop?category=Vegetables" className="hover:text-white transition">Fresh Vegetables</Link></li>
            <li><Link to="/shop?category=Fruits" className="hover:text-white transition">Orchard Fruits</Link></li>
            <li><Link to="/shop?category=Dairy%20%26%20Eggs" className="hover:text-white transition">Pasture Dairy & Eggs</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="font-serif text-base font-semibold text-white mb-3">Community</h4>
          <ul className="space-y-2 text-sm text-cream/75 dark:text-night-muted">
            <li><Link to="/farms" className="hover:text-white transition">Partner Farms</Link></li>
            <li><Link to="/orders" className="hover:text-white transition">Track Your Harvest</Link></li>
            <li><Link to="/register" className="hover:text-white transition">Create Account</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 dark:border-night-border py-5 text-center text-xs text-cream/60 dark:text-night-muted">
        © {new Date().getFullYear()} GreenRoots Organic Marketplace. Grown with soil-first stewardship.
      </div>
    </footer>
  );
}
