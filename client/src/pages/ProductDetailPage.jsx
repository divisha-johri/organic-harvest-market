import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Edit3,
  MapPin,
  MessageSquare,
  Minus,
  Plus,
  ShoppingBasket,
  Trash2,
} from 'lucide-react';
import api, {
  createProductReview,
  deleteReview,
  getApiErrorMessage,
  getProductReviews,
  updateReview,
} from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { formatCurrency, formatDate } from '../utils/formatters';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import Rating from '../components/Rating';
import Badge from '../components/Badge';

export default function ProductDetailPage() {
  const { id } = useParams();
  const location = useLocation();
  const { user, isAuthenticated } = useAuth();
  const { addToCart } = useCart();
  const { showToast } = useToast();

  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [reviews, setReviews] = useState([]);
  const [reviewPagination, setReviewPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [reviewPage, setReviewPage] = useState(1);

  const [ratingInput, setRatingInput] = useState(5);
  const [commentInput, setCommentInput] = useState('');
  const [editingReviewId, setEditingReviewId] = useState(null);
  const [submittingReview, setSubmittingReview] = useState(false);

  const fetchReviews = useCallback(
    async (targetPage = 1) => {
      setReviewsLoading(true);
      try {
        const res = await getProductReviews(id, { page: targetPage, limit: 5 });
        setReviews(res.reviews || []);
        setReviewPagination(res.pagination || { page: 1, totalPages: 1, total: 0 });
        if (res.summary) {
          setProduct((prev) =>
            prev
              ? { ...prev, rating: res.summary.rating, numReviews: res.summary.numReviews }
              : prev
          );
        }
      } catch {
        setReviews([]);
      } finally {
        setReviewsLoading(false);
      }
    },
    [id]
  );

  const loadProduct = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get(`/products/${id}`);
      setProduct(res.data.data.product);
    } catch (err) {
      if (err?.response?.status === 404) {
        setProduct(null);
      } else {
        setError(getApiErrorMessage(err, 'Unable to load produce details.'));
      }
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    setReviewPage(1);
    loadProduct();
  }, [loadProduct]);

  useEffect(() => {
    fetchReviews(reviewPage);
  }, [fetchReviews, reviewPage]);

  if (loading) return <LoadingSpinner />;
  if (error) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12">
        <ErrorState
          title="Could not load produce"
          message={error}
          onRetry={() => {
            loadProduct();
            fetchReviews(reviewPage);
          }}
        />
      </div>
    );
  }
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
  const userExistingReview = user
    ? reviews.find((r) => (r.user?._id || r.user) === user.id)
    : null;

  const handleAddToBasket = () => {
    if (outOfStock) return;
    addToCart(product, quantity);
    showToast(`Added ${quantity} × ${product.name} to your basket`);
  };

  const resetForm = () => {
    setEditingReviewId(null);
    setRatingInput(5);
    setCommentInput('');
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    setSubmittingReview(true);
    try {
      if (editingReviewId) {
        const data = await updateReview(editingReviewId, {
          rating: ratingInput,
          comment: commentInput,
        });
        if (data.productRating) {
          setProduct((prev) => ({ ...prev, ...data.productRating }));
        }
        showToast('Your review has been updated');
      } else {
        const data = await createProductReview(id, {
          rating: ratingInput,
          comment: commentInput,
        });
        if (data.productRating) {
          setProduct((prev) => ({ ...prev, ...data.productRating }));
        }
        showToast('Thank you for reviewing this harvest!');
      }
      resetForm();
      setReviewPage(1);
      await fetchReviews(1);
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleStartEdit = (review) => {
    setEditingReviewId(review._id);
    setRatingInput(review.rating);
    setCommentInput(review.comment);
  };

  const handleDeleteReview = async (reviewId) => {
    try {
      const data = await deleteReview(reviewId);
      if (data.productRating) {
        setProduct((prev) => ({ ...prev, ...data.productRating }));
      }
      if (editingReviewId === reviewId) resetForm();
      showToast('Review deleted');
      await fetchReviews(reviewPage);
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const showCreateForm = isAuthenticated && (!userExistingReview || editingReviewId);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-14">
      <div>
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
                <Badge variant="success">{product.category}</Badge>
                <Badge variant="neutral">{product.season} Harvest</Badge>
                {product.isOrganicCertified && (
                  <Badge variant="organic">Certified Organic</Badge>
                )}
              </div>

              <h1 className="font-serif text-3xl sm:text-4xl font-bold text-forest">{product.name}</h1>

              <div className="flex flex-wrap items-center gap-4 mt-3 text-sm text-bark/70">
                <Rating
                  value={product.rating}
                  count={product.numReviews}
                  showValue
                />
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-4 h-4 text-forest-light" />
                  Harvested {formatDate(product.harvestDate)}
                </span>
              </div>
            </div>

            <div className="text-3xl font-bold text-forest">
              {formatCurrency(product.price)}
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
              {outOfStock
                ? 'Check back next harvest cycle.'
                : `${product.stock} ${product.unit}(s) freshly available`}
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

      {/* Customer Reviews Section */}
      <section className="border-t border-bark/10 pt-10 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-widest text-forest-light font-semibold mb-1">
              Verified Harvest Feedback
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-forest">
              Customer Reviews
            </h2>
          </div>

          <div className="rounded-2xl bg-white border border-bark/10 px-5 py-3.5 flex items-center gap-4 shadow-sm">
            <div className="font-serif text-3xl font-bold text-forest">
              {Number(product.rating || 0).toFixed(1)}
            </div>
            <div>
              <Rating value={product.rating} size="md" />
              <p className="text-xs text-bark/65 mt-0.5">
                Based on {product.numReviews || 0}{' '}
                {product.numReviews === 1 ? 'review' : 'reviews'}
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          {/* Review Form / Auth Callout */}
          <div className="rounded-3xl bg-white border border-bark/10 p-6 shadow-sm">
            {!isAuthenticated ? (
              <div className="space-y-3 text-center py-2">
                <MessageSquare className="w-8 h-8 text-forest-light mx-auto" />
                <h3 className="font-serif text-lg font-bold text-forest">Tried this harvest?</h3>
                <p className="text-sm text-bark/70">
                  Share your tasting notes with fellow GreenRoots shoppers.
                </p>
                <Link
                  to="/login"
                  state={{ from: location }}
                  className="inline-flex items-center justify-center px-5 py-2.5 rounded-full bg-forest text-cream text-sm font-semibold hover:bg-forest-light transition"
                >
                  Log in to review
                </Link>
              </div>
            ) : showCreateForm ? (
              <form onSubmit={handleReviewSubmit} className="space-y-4">
                <h3 className="font-serif text-lg font-bold text-forest">
                  {editingReviewId ? 'Edit Your Review' : 'Write a Review'}
                </h3>

                <div>
                  <label className="block text-xs font-semibold text-bark/75 mb-1.5">
                    Your Rating
                  </label>
                  <Rating
                    interactive
                    size="lg"
                    value={ratingInput}
                    onChange={setRatingInput}
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-bark/75">Comment</label>
                    <span className="text-[11px] text-bark/50">{commentInput.length}/500</span>
                  </div>
                  <textarea
                    required
                    minLength={3}
                    maxLength={500}
                    rows={4}
                    value={commentInput}
                    onChange={(e) => setCommentInput(e.target.value)}
                    placeholder="How fresh was the produce? How did you prepare it?"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-bark/15 bg-cream/50 text-sm focus:outline-none focus:ring-2 focus:ring-forest/30"
                  />
                </div>

                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={submittingReview}
                    className="flex-1 py-2.5 rounded-full bg-forest text-cream text-sm font-semibold hover:bg-forest-light disabled:opacity-60 transition"
                  >
                    {submittingReview
                      ? 'Saving...'
                      : editingReviewId
                      ? 'Update Review'
                      : 'Submit Review'}
                  </button>
                  {editingReviewId && (
                    <button
                      type="button"
                      onClick={resetForm}
                      className="px-4 py-2.5 rounded-full border border-bark/20 text-xs font-semibold text-bark/75 hover:bg-linen"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            ) : (
              <div className="space-y-2 text-sm text-bark/75">
                <h3 className="font-serif text-lg font-bold text-forest">
                  Thanks for your review!
                </h3>
                <p>
                  You already reviewed this produce. Use the edit or delete controls on your review
                  to make changes.
                </p>
              </div>
            )}
          </div>

          {/* Reviews List */}
          <div className="lg:col-span-2 space-y-4">
            {reviewsLoading ? (
              <LoadingSpinner label="Loading customer reviews..." />
            ) : reviews.length === 0 ? (
              <div className="rounded-2xl bg-white/70 border border-bark/10 p-8 text-center text-sm text-bark/65">
                No reviews yet for this harvest. Be the first to share your thoughts!
              </div>
            ) : (
              <>
                {reviews.map((review) => {
                  const canManage =
                    user &&
                    ((review.user?._id || review.user) === user.id || user.role === 'admin');
                  return (
                    <div
                      key={review._id}
                      className="rounded-2xl bg-white border border-bark/10 p-5 shadow-sm space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-semibold text-sm text-forest">
                            {review.user?.name || 'GreenRoots Customer'}
                          </p>
                          <div className="flex items-center gap-2.5 mt-0.5">
                            <Rating value={review.rating} size="sm" />
                            <span className="text-xs text-bark/55">
                              {formatDate(review.createdAt)}
                            </span>
                          </div>
                        </div>

                        {canManage && (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleStartEdit(review)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium text-forest hover:bg-linen transition"
                            >
                              <Edit3 className="w-3.5 h-3.5" /> Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteReview(review._id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium text-red-600 hover:bg-red-50 transition"
                            >
                              <Trash2 className="w-3.5 h-3.5" /> Delete
                            </button>
                          </div>
                        )}
                      </div>

                      <p className="text-sm text-bark/80 leading-relaxed">{review.comment}</p>
                    </div>
                  );
                })}

                {reviewPagination.totalPages > 1 && (
                  <div className="flex items-center justify-center gap-2 pt-2">
                    <button
                      type="button"
                      disabled={reviewPage <= 1}
                      onClick={() => setReviewPage((p) => p - 1)}
                      className="px-4 py-1.5 rounded-full border border-bark/15 text-xs font-medium disabled:opacity-40 hover:bg-linen"
                    >
                      Previous
                    </button>
                    <span className="text-xs text-bark/70 px-2">
                      Page {reviewPagination.page} of {reviewPagination.totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={reviewPage >= reviewPagination.totalPages}
                      onClick={() => setReviewPage((p) => p + 1)}
                      className="px-4 py-1.5 rounded-full border border-bark/15 text-xs font-medium disabled:opacity-40 hover:bg-linen"
                    >
                      Next
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
