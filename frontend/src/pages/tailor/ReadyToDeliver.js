import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { FaRedo, FaCheckCircle, FaTruck } from 'react-icons/fa';
import { toast } from 'react-toastify';
import './MyOrders.css';

export default function ReadyToDeliver() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchReadyOrders();
    
    // Auto-refresh every 30 seconds
    const interval = setInterval(() => {
      fetchReadyOrders();
    }, 30000);
    
    return () => clearInterval(interval);
  }, []);

  const fetchReadyOrders = async () => {
    try {
      setLoading(true);
      const response = await axios.get('/api/orders/assigned');
      // Support both { orders: [...] } and direct array responses
      const allOrders = response.data.orders || (Array.isArray(response.data) ? response.data : []);
      
      console.log('📦 All assigned orders fetched:', allOrders.length);
      
      // Filter for Ready or Delivered status (case-insensitive for safety)
      const readyOrders = allOrders.filter(order => {
        const status = (order.status || '').toLowerCase();
        return status === 'ready' || status === 'delivered';
      });
      
      setOrders(readyOrders);
      console.log(`✅ Filtered ${readyOrders.length} ready/delivered orders`);
    } catch (error) {
      console.error('Error fetching ready orders:', error);
      toast.error('Failed to load ready orders');
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    if (window.confirm('Are you sure you want to logout?')) {
      await logout();
      navigate('/login');
    }
  };

  return (
    <div className="flex h-screen overflow-hidden bg-white font-sans">
      {/* Sidebar - Consistent with Dashboard */}
      <aside className="w-64 bg-white border-r border-slate-100 flex flex-col h-full z-20">
        <div className="p-8 flex items-center gap-3 cursor-pointer" onClick={() => navigate('/dashboard/tailor')}>
          <div className="w-10 h-10 rounded-xl bg-[#FF3366] flex items-center justify-center text-white shadow-lg shadow-[#FF3366]/20">
            <span className="material-symbols-outlined text-2xl">apparel</span>
          </div>
          <div>
            <h1 className="text-[#FF3366] font-extrabold text-xl leading-tight tracking-tight">TailorFlow</h1>
            <p className="text-slate-400 text-[10px] font-bold uppercase tracking-[0.2em]">Production Pro</p>
          </div>
        </div>

        <nav className="flex-1 px-6 py-4 space-y-2">
          <div className="flex items-center gap-3 px-5 py-3 rounded-xl text-slate-400 hover:text-[#FF3366] transition-all font-medium cursor-pointer" onClick={() => navigate('/dashboard/tailor')}>
            <span className="material-symbols-outlined">dashboard</span>
            <span>Dashboard</span>
          </div>
          <div className="flex items-center gap-3 px-5 py-3 rounded-xl text-slate-400 hover:text-[#FF3366] transition-all font-medium cursor-pointer" onClick={() => navigate('/dashboard/tailor/new-orders')}>
            <span className="material-symbols-outlined">notifications_active</span>
            <span>New Orders</span>
          </div>
          <div className="flex items-center gap-3 px-5 py-3 rounded-xl text-slate-400 hover:text-[#FF3366] transition-all font-medium cursor-pointer" onClick={() => navigate('/dashboard/tailor/appointments')}>
            <span className="material-symbols-outlined">calendar_today</span>
            <span>Appointments</span>
          </div>
          <div className="flex items-center gap-3 px-5 py-3 rounded-xl bg-[#FF3366] text-white font-semibold shadow-lg shadow-[#FF3366]/25 cursor-pointer">
            <span className="material-symbols-outlined">check_circle</span>
            <span>Ready for Delivery</span>
          </div>
          <div className="flex items-center gap-3 px-5 py-3 rounded-xl text-slate-400 hover:text-[#FF3366] transition-all font-medium cursor-pointer" onClick={() => navigate('/dashboard/tailor/orders')}>
            <span className="material-symbols-outlined">inventory_2</span>
            <span>Order History</span>
          </div>
        </nav>

        <div className="p-6 border-t border-slate-50">
          <div className="flex items-center gap-3 p-3 rounded-2xl border border-slate-100 hover:border-[#FF3366]/20 transition-colors cursor-pointer" onClick={handleLogout}>
            <div 
              className="w-10 h-10 rounded-full bg-cover bg-center ring-2 ring-[#FF3366]/10"
              style={{backgroundImage: `url('https://ui-avatars.com/api/?name=${user?.name || 'Tailor'}&background=FF3366&color=fff')`}}
            ></div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-slate-900 truncate">{user?.name || 'Master Tailor'}</p>
              <p className="text-xs text-slate-400 truncate">Logout</p>
            </div>
            <span className="material-symbols-outlined text-slate-300 text-sm hover:text-[#FF3366] transition-colors">logout</span>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col overflow-hidden bg-white">
        <header className="h-24 flex items-center justify-between px-10 bg-white border-b border-slate-50">
          <div className="flex items-center gap-4">
            <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">Ready to Deliver</h2>
          </div>
          <div className="flex items-center gap-6">
            <button className="w-12 h-12 rounded-2xl bg-white border border-slate-100 text-slate-400 hover:text-[#FF3366] hover:border-[#FF3366]/20 flex items-center justify-center transition-all" onClick={fetchReadyOrders}>
              <span className="material-symbols-outlined">refresh</span>
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-10">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20">
              <div className="w-10 h-10 border-4 border-slate-100 border-t-[#FF3366] rounded-full animate-spin mb-4"></div>
              <p className="text-slate-400 font-bold text-sm uppercase tracking-widest">Loading orders...</p>
            </div>
          ) : orders.length === 0 ? (
            <div className="text-center py-32 bg-slate-50 rounded-[2.5rem] border-2 border-dashed border-slate-100">
              <span className="material-symbols-outlined text-6xl text-slate-200 mb-6">package_2</span>
              <h3 className="text-xl font-extrabold text-slate-900 mb-2">No orders ready</h3>
              <p className="text-slate-400 max-w-xs mx-auto">Complete your in-progress orders to see them here for delivery.</p>
            </div>
          ) : (
            <div className="bg-white border border-slate-100 rounded-3xl overflow-hidden shadow-sm">
              <table className="w-full text-left">
                <thead className="bg-slate-50 border-b border-slate-100">
                  <tr>
                    <th className="px-8 py-5 text-xs font-extrabold text-slate-400 uppercase tracking-widest">Order Detail</th>
                    <th className="px-8 py-5 text-xs font-extrabold text-slate-400 uppercase tracking-widest">Completed On</th>
                    <th className="px-8 py-5 text-xs font-extrabold text-slate-400 uppercase tracking-widest">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {orders.map(order => (
                    <tr key={order._id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-8 py-6">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 rounded-xl bg-[#FF3366]/5 flex items-center justify-center text-[#FF3366] border border-[#FF3366]/10">
                            <span className="material-symbols-outlined text-2xl">checkroom</span>
                          </div>
                          <div>
                            <p className="font-bold text-slate-900 text-base">{order.itemType || 'Custom Order'}</p>
                            <p className="text-xs text-slate-400 font-medium">
                              ID: #{order.orderNumber || order._id.slice(-5).toUpperCase()} • Client: {order.customer?.name || 'Customer'}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-8 py-6 text-sm font-bold text-slate-600">
                        {order.completedAt 
                          ? new Date(order.completedAt).toLocaleDateString('en-US', { 
                              month: 'short', 
                              day: 'numeric', 
                              year: 'numeric' 
                            }) 
                          : new Date(order.updatedAt || order.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-8 py-6">
                        <span className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[10px] font-extrabold tracking-wider uppercase ${order.status === 'Ready' ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' : 'bg-blue-50 text-blue-600 border border-blue-100'}`}>
                          {order.status === 'Ready' ? <FaCheckCircle /> : <FaTruck />}
                          {order.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

