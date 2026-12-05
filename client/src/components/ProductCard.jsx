import { Link } from 'react-router-dom';
import { Plus, MapPin } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { formatCurrency } from '../utils/formatters';
import Rating from './Rating';
import Badge from './Badge';

export default function ProductCard({ product }) {
  const { addToCart } = useCart();
  const { showToast } = useToast();

  const outOfStock = product.stock <= 0;
  const lowStock = product.stock > 0 && product.stock <= 5;

  const handleQuickAdd = (e) => {
    e.preventDefault();
    if (outOfStock) return;
    addToCart(product, 1);
    showToast(`Added ${product.name} to your basket`);
  };

  return (
    <div className="group rounded-2xl bg-white border border-bark/10 overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col">
      <Link to={`/products/${product._id}`} className="relative aspect-[4/3] overflow-hidden bg-linen block">
        <img
          src={product.imageUrl}
          alt={product.name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          loading="lazy"
        />
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          {product.isOrganicCertified && (
            <Badge variant="organic" className="bg-forest/90 backdrop-blur-sm">
              Certified Organic
            </Badge>
          )}
          {lowStock && (
            <Badge variant="warning">Only {product.stock} left</Badge>
          )}
        </div>
      </Link>

      <div className="p-4 flex flex-col flex-1">
        <div className="flex items-center justify-between text-xs text-bark/60 mb-1.5">
          <span className="uppercase tracking-wider font-semibold text-forest-light">
            {product.category}
          </span>
          <Rating value={product.rating} count={product.numReviews} size="sm" showValue />
        </div>

        <Link to={`/products/${product._id}`} className="block">
          <h3 className="font-serif text-lg font-semibold text-forest group-hover:text-forest-light transition line-clamp-1">
            {product.name}
          </h3>
        </Link>

        <p className="text-xs text-bark/65 flex items-center gap-1 mt-1 mb-3">
          <MapPin className="w-3.5 h-3.5 text-forest-light shrink-0" />
          <span className="truncate">{product.farm?.name || 'Partner Organic Farm'}</span>
        </p>

        <p className="text-sm text-bark/75 line-clamp-2 mb-4 flex-1">{product.description}</p>

        <div className="flex items-center justify-between pt-3 border-t border-bark/10 mt-auto">
          <div>
            <span className="text-lg font-bold text-forest">{formatCurrency(product.price)}</span>
            <span className="text-xs text-bark/60"> / {product.unit}</span>
          </div>

          <button
            type="button"
            disabled={outOfStock}
            onClick={handleQuickAdd}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold transition ${
              outOfStock
                ? 'bg-bark/10 text-bark/40 cursor-not-allowed'
                : 'bg-forest text-cream hover:bg-forest-light active:scale-95'
            }`}
          >
            {outOfStock ? (
              'Sold Out'
            ) : (
              <>
                <Plus className="w-3.5 h-3.5" />
                Add
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
