import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Leaf, MapPin, Minus, Plus, ShoppingBasket, Star } from 'lucide-react';
import api from '../api/axios';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

export default function ProductDetailPage() {
  const { id } = useParams();
  const { addToCart } = useCart();
  const { showToast } = useToast();

  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get(`/products/${id}`)
      .then((res) => {
        if (active) setProduct(res.data.data.product);
      })
      .catch(() => {
        if (active) setProduct(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) return <LoadingSpinner />;
  if (!product) {
    return (
      <EmptyState
        title="Produce not found"
        description="This item may have been harvested out or removed from the market."
        actionLabel="Back to Market"
        actionTo="/shop"
      />
    );
  }

  const outOfStock = product.stock <= 0;

  const handleAddToBasket = () => {
    if (outOfStock) return;
    addToCart(product, quantity);
    showToast(`Added ${quantity} × ${product.name} to your basket`);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <Link
        to="/shop"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-forest hover:text-forest-light mb-6"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Harvest Market
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-start">
        <div className="rounded-3xl overflow-hidden bg-linen border border-bark/10 aspect-[4/3]">
          <img src={product.imageUrl} alt={product.name} className="w-full h-full object-cover" />
        </div>

        <div className="space-y-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="px-3 py-1 rounded-full bg-sage-soft text-forest text-xs font-semibold">
                {product.category}
              </span>
              <span className="px-3 py-1 rounded-full bg-linen text-bark/80 text-xs font-medium">
                {product.season} Harvest
              </span>
              {product.isOrganicCertified && (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-forest text-cream text-xs font-medium">
                  <Leaf className="w-3.5 h-3.5 text-sage" /> USDA Certified Organic
                </span>
              )}
            </div>

            <h1 className="font-serif text-3xl sm:text-4xl font-bold text-forest">{product.name}</h1>

            <div className="flex items-center gap-4 mt-3 text-sm text-bark/70">
              <span className="inline-flex items-center gap-1 font-medium text-bark">
                <Star className="w-4 h-4 fill-harvest text-harvest" />
                {Number(product.rating || 4.8).toFixed(1)} ({product.numReviews || 0} reviews)
              </span>
              <span className="inline-flex items-center gap-1">
                <Calendar className="w-4 h-4 text-forest-light" />
                Harvested {new Date(product.harvestDate).toLocaleDateString()}
              </span>
            </div>
          </div>

          <div className="text-3xl font-bold text-forest">
            ${product.price.toFixed(2)}
            <span className="text-base font-normal text-bark/60"> / {product.unit}</span>
          </div>

          <p className="text-bark/80 leading-relaxed">{product.description}</p>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <div className="inline-flex items-center rounded-full border border-bark/20 bg-white px-2 py-1">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={outOfStock || quantity <= 1}
                className="p-2 rounded-full hover:bg-linen disabled:opacity-40"
                aria-label="Decrease quantity"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-10 text-center font-semibold text-sm">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                disabled={outOfStock || quantity >= product.stock}
                className="p-2 rounded-full hover:bg-linen disabled:opacity-40"
                aria-label="Increase quantity"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={outOfStock}
              onClick={handleAddToBasket}
              className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-full font-semibold text-sm transition ${
                outOfStock
                  ? 'bg-bark/10 text-bark/40 cursor-not-allowed'
                  : 'bg-forest text-cream hover:bg-forest-light shadow-sm'
              }`}
            >
              <ShoppingBasket className="w-4 h-4" />
              {outOfStock ? 'Currently Sold Out' : 'Add to Basket'}
            </button>
          </div>

          <p className="text-xs text-bark/65">
            {outOfStock ? 'Check back next harvest cycle.' : `${product.stock} ${product.unit}(s) freshly available`}
          </p>

          {/* Farm Origin Box */}
          {product.farm && (
            <div className="rounded-2xl bg-linen/90 border border-bark/10 p-5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs uppercase tracking-wider font-semibold text-forest-light">
                  Grown By
                </span>
                <Link
                  to={`/shop?farm=${product.farm._id}`}
                  className="text-xs font-semibold text-forest hover:underline"
                >
                  More from this farm →
                </Link>
              </div>
              <h3 className="font-serif text-lg font-bold text-forest">{product.farm.name}</h3>
              <p className="text-xs text-bark/70 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-forest-light" />
                {product.farm.location} · Farmer: {product.farm.farmerName}
              </p>
              {product.farm.bio && <p className="text-sm text-bark/75 pt-1">{product.farm.bio}</p>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
