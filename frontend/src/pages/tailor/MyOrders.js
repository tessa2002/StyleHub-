import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import TailorSidebar from '../../components/TailorSidebar';
import { 
  FaSearch, FaFilter, FaPlay, FaCheck, FaEye, FaTshirt,
  FaCalendarAlt, FaExclamationCircle, FaClock, FaUser,
  FaCheckCircle, FaSort, FaRedo
} from 'react-icons/fa';
import './MyOrders.css';

const MyOrders = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [orders, setOrders] = useState([]);
  const [filteredOrders, setFilteredOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);
  
  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [urgencyFilter, setUrgencyFilter] = useState('all');
  const [sortBy, setSortBy] = useState('dueDate');

  useEffect(() => {
    fetchOrders();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [orders, searchTerm, statusFilter, urgencyFilter, sortBy]);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      console.log('📋 Fetching all orders for tailor...');
      
      const response = await axios.get('/api/orders/assigned');
      const allOrders = response.data.orders || response.data || [];
      
      setOrders(allOrders);
      console.log(`✅ Loaded ${allOrders.length} orders`);
    } catch (error) {
      console.error('❌ Error fetching orders:', error);
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let filtered = [...orders];

    // Search filter (Order ID or Dress Type)
    if (searchTerm) {
      filtered = filtered.filter(order => 
        String(order._id).toLowerCase().includes(searchTerm.toLowerCase()) ||
        order.itemType?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        order.customer?.name?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Status filter
    if (statusFilter !== 'all') {
      if (statusFilter === 'not-started') {
        filtered = filtered.filter(order => 
          ['Pending', 'Order Placed'].includes(order.status)
        );
      } else if (statusFilter === 'in-progress') {
        filtered = filtered.filter(order => 
          ['Cutting', 'Stitching', 'Trial'].includes(order.status)
        );
      } else if (statusFilter === 'ready') {
        filtered = filtered.filter(order => 
          ['Ready', 'Delivered'].includes(order.status)
        );
      }
    }

    // Urgency filter
    if (urgencyFilter !== 'all') {
      filtered = filtered.filter(order => {
        const urgency = getUrgency(order);
        return urgency === urgencyFilter;
      });
    }

    // Sort
    filtered.sort((a, b) => {
      if (sortBy === 'dueDate') {
        const dateA = new Date(a.expectedDelivery || a.deliveryDate);
        const dateB = new Date(b.expectedDelivery || b.deliveryDate);
        return dateA - dateB;
      } else if (sortBy === 'urgency') {
        const urgencyOrder = { 'very-urgent': 0, 'urgent': 1, 'normal': 2 };
        return urgencyOrder[getUrgency(a)] - urgencyOrder[getUrgency(b)];
      } else if (sortBy === 'status') {
        return a.status.localeCompare(b.status);
      }
      return 0;
    });

    setFilteredOrders(filtered);
  };

  const getUrgency = (order) => {
    const dueDate = new Date(order.expectedDelivery || order.deliveryDate);
    const today = new Date();
    const daysUntilDue = Math.ceil((dueDate - today) / (1000 * 60 * 60 * 24));

    if (daysUntilDue < 0 || daysUntilDue === 0) return 'very-urgent';
    if (daysUntilDue <= 2) return 'urgent';
    return 'normal';
  };

  const getUrgencyLabel = (urgency) => {
    const labels = {
      'very-urgent': 'Very Urgent',
      'urgent': 'Urgent',
      'normal': 'Normal'
    };
    return labels[urgency] || 'Normal';
  };

  const getOrderStatus = (order) => {
    if (['Ready', 'Delivered'].includes(order.status)) return 'ready';
    if (['Cutting', 'Stitching', 'Trial'].includes(order.status)) return 'in-progress';
    return 'not-started';
  };

  const getOrderStatusLabel = (order) => {
    const status = getOrderStatus(order);
    const labels = {
      'not-started': 'Not Started',
      'in-progress': 'In Progress',
      'ready': 'Completed - Ready'
    };
    return labels[status] || order.status;
  };

  const handleStartWork = async (orderId) => {
    if (!window.confirm('Start working on this order? It will move to In Progress.')) return;
    
    try {
      setActionLoading(orderId);
      console.log(`▶️ Starting work on order: ${orderId}`);

      // Call the start-work API
      await axios.put(`/api/orders/${orderId}/start-work`, {
        startedAt: new Date(),
        startedBy: user._id
      });

      // Refresh orders to update the list
      await fetchOrders();
      
      alert('✅ Work started! Order moved to In Progress. Admin and customer have been notified.');
      
      // Optionally navigate to order details
      // navigate(`/dashboard/tailor/order/${orderId}`);
    } catch (error) {
      console.error('❌ Error starting work:', error);
      alert('Failed to start work: ' + (error.response?.data?.message || error.message));
    } finally {
      setActionLoading(null);
    }
  };

  const handleMarkReady = async (orderId) => {
    if (!window.confirm('Mark this order as ready for collection?')) return;

    try {
      setActionLoading(orderId);
      console.log(`✅ Marking order as ready: ${orderId}`);

      await axios.put(`/api/orders/${orderId}/mark-ready`, {
        completedAt: new Date(),
        completedBy: user._id
      });

      // Refresh orders
      await fetchOrders();
      
      alert('✅ Order marked as ready! Customer and staff have been notified.');
    } catch (error) {
      console.error('❌ Error marking as ready:', error);
      alert('Failed to mark as ready: ' + (error.response?.data?.message || error.message));
    } finally {
      setActionLoading(null);
    }
  };

  const handleViewDetails = (orderId) => {
    navigate(`/dashboard/tailor/order/${orderId}`);
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Not Set';
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return 'Not Set';
      return date.toLocaleDateString('en-IN', { 
        day: '2-digit', 
        month: 'short'
      });
    } catch (error) {
      return 'Not Set';
    }
  };

  const maskCustomerName = (name) => {
    if (!name) return 'Unknown';
    const parts = name.split(' ');
    if (parts.length === 1) return name;
    return `${parts[0]} ${parts[1]?.charAt(0)}.`;
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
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
          <div className="flex items-center gap-3 px-5 py-3 rounded-xl text-slate-400 hover:text-[#FF3366] transition-all font-medium cursor-pointer" onClick={() => navigate('/dashboard/tailor/ready')}>
            <span className="material-symbols-outlined">check_circle</span>
            <span>Ready for Delivery</span>
          </div>
          <div className="flex items-center gap-3 px-5 py-3 rounded-xl bg-[#FF3366] text-white font-semibold shadow-lg shadow-[#FF3366]/25 cursor-pointer">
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
            <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">Order History</h2>
          </div>
          <div className="flex items-center gap-6">
            <button className="w-12 h-12 rounded-2xl bg-white border border-slate-100 text-slate-400 hover:text-[#FF3366] hover:border-[#FF3366]/20 flex items-center justify-center transition-all" onClick={fetchOrders}>
              <span className="material-symbols-outlined">refresh</span>
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-10">
          {/* Search & Filters */}
          <div className="flex flex-wrap gap-4 mb-8 bg-slate-50 p-6 rounded-[2rem] border border-slate-100">
            <div className="flex-1 min-w-[300px] relative">
              <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-slate-300">search</span>
              <input 
                type="text"
                placeholder="Search by ID, client or dress type..."
                className="w-full pl-12 pr-4 py-3 rounded-xl border-none focus:ring-2 focus:ring-[#FF3366]/20 outline-none text-sm"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <select 
              className="px-6 py-3 rounded-xl border-none bg-white text-sm font-bold text-slate-600 focus:ring-2 focus:ring-[#FF3366]/20 outline-none"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">All Status</option>
              <option value="not-started">Not Started</option>
              <option value="in-progress">In Progress</option>
              <option value="ready">Ready/Delivered</option>
            </select>
            <select 
              className="px-6 py-3 rounded-xl border-none bg-white text-sm font-bold text-slate-600 focus:ring-2 focus:ring-[#FF3366]/20 outline-none"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="dueDate">Due Date</option>
              <option value="status">Status</option>
            </select>
          </div>

          {/* Table */}
          {filteredOrders.length === 0 ? (
            <div className="text-center py-32 bg-slate-50 rounded-[2.5rem] border-2 border-dashed border-slate-100">
              <span className="material-symbols-outlined text-6xl text-slate-200 mb-6">inventory_2</span>
              <h3 className="text-xl font-extrabold text-slate-900 mb-2">No orders found</h3>
              <p className="text-slate-400 max-w-xs mx-auto">Try adjusting your filters or search term.</p>
            </div>
          ) : (
            <div className="bg-white border border-slate-100 rounded-3xl overflow-hidden shadow-sm">
              <table className="w-full text-left">
                <thead className="bg-slate-50 border-b border-slate-100">
                  <tr>
                    <th className="px-8 py-5 text-xs font-extrabold text-slate-400 uppercase tracking-widest">Order Details</th>
                    <th className="px-8 py-5 text-xs font-extrabold text-slate-400 uppercase tracking-widest">Deadline</th>
                    <th className="px-8 py-5 text-xs font-extrabold text-slate-400 uppercase tracking-widest">Status</th>
                    <th className="px-8 py-5 text-xs font-extrabold text-slate-400 uppercase tracking-widest">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {filteredOrders.map((order) => {
                    const status = getOrderStatus(order);
                    return (
                      <tr key={order._id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-8 py-6">
                          <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-xl bg-[#FF3366]/5 flex items-center justify-center text-[#FF3366] border border-[#FF3366]/10">
                              <span className="material-symbols-outlined text-2xl">checkroom</span>
                            </div>
                            <div>
                              <p className="font-bold text-slate-900 text-base">{order.itemType || 'Custom Order'}</p>
                              <p className="text-xs text-slate-400 font-medium">
                                ID: #{String(order._id).slice(-5).toUpperCase()} • Client: {maskCustomerName(order.customer?.name || order.customerName)}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-8 py-6 text-sm font-bold text-slate-600">
                          {formatDate(order.expectedDelivery || order.deliveryDate)}
                        </td>
                        <td className="px-8 py-6">
                          <span className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[10px] font-extrabold tracking-wider uppercase ${
                            status === 'ready' ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' : 
                            status === 'in-progress' ? 'bg-amber-50 text-amber-600 border border-amber-100' : 
                            'bg-slate-50 text-slate-600 border border-slate-100'
                          }`}>
                            {getOrderStatusLabel(order)}
                          </span>
                        </td>
                        <td className="px-8 py-6">
                          <button 
                            onClick={() => handleViewDetails(order._id)}
                            className="px-5 py-2.5 bg-slate-900 text-white rounded-xl text-[10px] font-extrabold tracking-widest uppercase hover:bg-[#FF3366] transition-all"
                          >
                            Details
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default MyOrders;

