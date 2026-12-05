import { useEffect, useState } from 'react';
import { Package, Calendar, MapPin } from 'lucide-react';
import api from '../api/axios';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

const STATUS_BADGE = {
  pending: 'bg-amber-100 text-amber-800',
  confirmed: 'bg-blue-100 text-blue-800',
  harvesting: 'bg-emerald-100 text-emerald-800',
  shipped: 'bg-indigo-100 text-indigo-800',
  delivered: 'bg-sage-soft text-forest',
  cancelled: 'bg-red-100 text-red-700',
};

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/orders/my')
      .then((res) => setOrders(res.data.data.orders || []))
      .catch((err) => console.error('Failed to load orders:', err))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading your harvest orders..." />;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex items-center gap-2.5 mb-8">
        <Package className="w-7 h-7 text-forest" />
        <h1 className="font-serif text-3xl font-bold text-forest">My Harvest Orders</h1>
      </div>

      {orders.length === 0 ? (
        <EmptyState
          title="You haven't placed an order yet"
          description="Start building your first farm-fresh organic crate from our local growers."
          actionLabel="Explore Produce"
          actionTo="/shop"
        />
      ) : (
        <div className="space-y-5">
          {orders.map((order) => (
            <div
              key={order._id}
              className="rounded-2xl bg-white border border-bark/10 p-5 sm:p-6 shadow-sm space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-bark/10 pb-3.5">
                <div>
                  <span className="font-serif text-lg font-bold text-forest">{order.orderNumber}</span>
                  <div className="flex items-center gap-3 text-xs text-bark/65 mt-0.5">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {new Date(order.createdAt).toLocaleDateString()}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" />
                      {order.shippingAddress.city}, {order.shippingAddress.state}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-semibold capitalize ${
                      STATUS_BADGE[order.status] || 'bg-linen text-bark'
                    }`}
                  >
                    {order.status}
                  </span>
                  <span className="text-lg font-bold text-forest">${order.totalPrice.toFixed(2)}</span>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                {order.items.map((item, idx) => (
                  <div key={`${item.product}-${idx}`} className="flex items-center gap-3 bg-cream/60 rounded-xl p-2.5">
                    {item.imageUrl && (
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="w-14 h-12 rounded-lg object-cover bg-linen"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-forest truncate">{item.name}</p>
                      <p className="text-xs text-bark/65">
                        {item.quantity} × ${item.price.toFixed(2)} / {item.unit} · {item.farmName}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
