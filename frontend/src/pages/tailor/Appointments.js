import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { toast } from 'react-toastify';
import './Appointments.css';

const TailorAppointments = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('upcoming'); // 'upcoming', 'past'

  useEffect(() => {
    fetchAppointments();
  }, []);

  const fetchAppointments = async () => {
    try {
      setLoading(true);
      const response = await axios.get('/api/tailor/fittings');
      setAppointments(response.data || []);
    } catch (error) {
      console.error('Error fetching appointments:', error);
      toast.error('Failed to load appointments');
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

  const upcomingAppointments = appointments.filter(apt => new Date(apt.scheduledAt) >= new Date());
  const pastAppointments = appointments.filter(apt => new Date(apt.scheduledAt) < new Date());

  const displayedAppointments = activeTab === 'upcoming' ? upcomingAppointments : pastAppointments;

  return (
    <div className="flex h-screen overflow-hidden bg-white font-sans">
      {/* Sidebar - Using exact same structure as Dashboard for perfect alignment */}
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
          <div className="flex items-center gap-3 px-5 py-3 rounded-xl bg-[#FF3366] text-white font-semibold shadow-lg shadow-[#FF3366]/25 cursor-pointer">
            <span className="material-symbols-outlined">calendar_today</span>
            <span>Appointments</span>
          </div>
          <div className="flex items-center gap-3 px-5 py-3 rounded-xl text-slate-400 hover:text-[#FF3366] transition-all font-medium cursor-pointer" onClick={() => navigate('/dashboard/tailor/ready')}>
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
            <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">Client Appointments</h2>
          </div>
          <div className="flex items-center gap-6">
            <button className="w-12 h-12 rounded-2xl bg-white border border-slate-100 text-slate-400 hover:text-[#FF3366] hover:border-[#FF3366]/20 flex items-center justify-center transition-all" onClick={fetchAppointments}>
              <span className="material-symbols-outlined">refresh</span>
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-10">
          <div className="flex gap-8 border-b border-slate-100 mb-10">
            <button 
              className={`pb-4 text-sm font-extrabold tracking-wider uppercase transition-all ${activeTab === 'upcoming' ? 'text-[#FF3366] border-b-2 border-[#FF3366]' : 'text-slate-400 hover:text-slate-600'}`}
              onClick={() => setActiveTab('upcoming')}
            >
              Upcoming Fittings {upcomingAppointments.length > 0 && `(${upcomingAppointments.length})`}
            </button>
            <button 
              className={`pb-4 text-sm font-extrabold tracking-wider uppercase transition-all ${activeTab === 'past' ? 'text-[#FF3366] border-b-2 border-[#FF3366]' : 'text-slate-400 hover:text-slate-600'}`}
              onClick={() => setActiveTab('past')}
            >
              Past History
            </button>
          </div>

          {loading ? (
            <div className="flex flex-col items-center justify-center py-20">
              <div className="w-10 h-10 border-4 border-slate-100 border-t-[#FF3366] rounded-full animate-spin mb-4"></div>
              <p className="text-slate-400 font-bold text-sm uppercase tracking-widest">Syncing Schedule...</p>
            </div>
          ) : displayedAppointments.length === 0 ? (
            <div className="text-center py-32 bg-slate-50 rounded-[2.5rem] border-2 border-dashed border-slate-100">
              <span className="material-symbols-outlined text-6xl text-slate-200 mb-6">calendar_today</span>
              <h3 className="text-xl font-extrabold text-slate-900 mb-2">No appointments found</h3>
              <p className="text-slate-400 max-w-xs mx-auto">Your fitting schedule is currently clear. New bookings will appear here.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
              {displayedAppointments.map((apt) => {
                const date = new Date(apt.scheduledAt);
                const day = date.getDate();
                const month = date.toLocaleString('default', { month: 'short' });
                const time = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                
                return (
                  <div key={apt._id} className="bg-white border border-slate-100 rounded-[2rem] p-8 shadow-sm hover:shadow-xl hover:border-[#FF3366]/5 transition-all group flex gap-8 items-center">
                    <div className="w-20 h-24 rounded-2xl bg-slate-50 border border-slate-100 flex flex-col items-center justify-center flex-shrink-0 group-hover:bg-[#FF3366]/5 group-hover:border-[#FF3366]/10 transition-colors">
                      <span className="text-2xl font-black text-[#FF3366] leading-none">{day}</span>
                      <span className="text-[10px] font-extrabold text-slate-400 uppercase mt-1">{month}</span>
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="material-symbols-outlined text-lg text-[#FF3366]">schedule</span>
                        <span className="text-xs font-black text-slate-900 uppercase tracking-wider">{time}</span>
                        <span className="ml-auto inline-flex items-center px-3 py-1 rounded-full bg-slate-50 text-[10px] font-extrabold text-slate-500 border border-slate-100">
                          {apt.status.toUpperCase()}
                        </span>
                      </div>
                      
                      <h4 className="text-xl font-extrabold text-slate-900 mb-1 truncate">
                        {apt.customer?.name || 'Private Client'}
                      </h4>
                      <p className="text-sm text-slate-400 font-bold uppercase tracking-tight mb-4 flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#FF3366]"></span>
                        {apt.service} {apt.relatedOrder && `• ${apt.relatedOrder.itemType}`}
                      </p>

                      {/* Specific Order Details */}
                      {apt.relatedOrder && (
                        <div className="mb-4 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                          <div className="grid grid-cols-2 gap-4 mb-2">
                            <div>
                              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Garment</p>
                              <p className="text-sm font-bold text-slate-700">{apt.relatedOrder.itemType}</p>
                            </div>
                            <div>
                              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Order ID</p>
                              <p className="text-sm font-bold text-slate-700">#{apt.relatedOrder.orderNumber || apt.relatedOrder._id?.slice(-6).toUpperCase()}</p>
                            </div>
                          </div>
                          {apt.relatedOrder.notes && (
                            <div className="mt-2 pt-2 border-t border-slate-100">
                              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Order Notes</p>
                              <p className="text-xs text-slate-500 italic">"{apt.relatedOrder.notes}"</p>
                            </div>
                          )}
                        </div>
                      )}

                      <div className="flex items-center gap-4">
                        {apt.relatedOrder && (
                          <button 
                            onClick={() => navigate(`/dashboard/tailor/order/${apt.relatedOrder?._id}`)}
                            className="px-5 py-2.5 bg-slate-900 text-white rounded-xl text-[10px] font-extrabold tracking-widest uppercase hover:bg-[#FF3366] transition-all shadow-md"
                          >
                            View Order Details
                          </button>
                        )}
                        <button className="px-5 py-2.5 bg-white border border-slate-200 text-slate-400 rounded-xl text-[10px] font-extrabold tracking-widest uppercase hover:border-[#FF3366] hover:text-[#FF3366] transition-all">
                          Mark Done
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default TailorAppointments;
