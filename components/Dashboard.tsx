
import React, { useMemo, useState } from 'react';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import { RoomStatus, BookingStatus } from '../types';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { getHotelInsights } from '../services/geminiService';

const Dashboard: React.FC = () => {
  const { bookings, rooms, formatCurrency } = useData();
  const { user } = useAuth();
  const [aiInsight, setAiInsight] = useState<string>("");
  const [loadingAi, setLoadingAi] = useState(false);

  const todayStr = new Date().toISOString().split('T')[0];

  const metrics = useMemo(() => {
    const arrivals = bookings.filter(b => b.checkInDate === todayStr && b.status === BookingStatus.CONFIRMED).length;
    const departures = bookings.filter(b => b.checkOutDate === todayStr && b.status === BookingStatus.CHECKED_IN).length;
    const occupied = rooms.filter(r => r.status === RoomStatus.OCCUPIED).length;
    const occupancyRate = Math.round((occupied / rooms.length) * 100) || 0;
    
    // Mock revenue calculation for visualization
    const revenue = bookings.reduce((acc, curr) => {
      // Simplified: if checked in or out today, count partial revenue
      if (curr.status === BookingStatus.CHECKED_IN || curr.status === BookingStatus.CHECKED_OUT) {
         return acc + (curr.totalAmount / 2); // Roughly
      }
      return acc;
    }, 0);

    return { arrivals, departures, occupied, occupancyRate, revenue };
  }, [bookings, rooms, todayStr]);

  const roomStatusData = useMemo(() => {
    const counts = rooms.reduce((acc, room) => {
      acc[room.status] = (acc[room.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return Object.keys(counts).map(key => ({ name: key, value: counts[key] }));
  }, [rooms]);

  const COLORS = ['#10b981', '#ef4444', '#f59e0b', '#3b82f6']; // Tailwind Green, Red, Amber, Blue

  const handleAskAI = async () => {
    setLoadingAi(true);
    const result = await getHotelInsights(bookings, rooms, "Summarize today's performance and any critical actions needed.");
    setAiInsight(result);
    setLoadingAi(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-800">Dashboard</h1>
        <button 
          onClick={handleAskAI}
          disabled={loadingAi}
          className="flex items-center gap-2 bg-gradient-to-r from-indigo-500 to-purple-600 text-white px-4 py-2 rounded-lg shadow hover:opacity-90 transition disabled:opacity-50"
        >
          {loadingAi ? 'Thinking...' : '✨ Ask AI Analyst'}
        </button>
      </div>

      {aiInsight && (
        <div className="bg-indigo-50 border-l-4 border-indigo-500 p-4 rounded animate-fade-in">
          <p className="text-indigo-900 whitespace-pre-line">{aiInsight}</p>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Arrivals Today" value={metrics.arrivals} icon="🛬" color="bg-blue-100 text-blue-800" />
        <StatCard title="Departures Today" value={metrics.departures} icon="🛫" color="bg-orange-100 text-orange-800" />
        <StatCard title="Occupancy Rate" value={`${metrics.occupancyRate}%`} icon="🏨" color="bg-green-100 text-green-800" />
        {user?.role !== 'RECEPTIONIST' && (
          <StatCard title="Est. Revenue" value={formatCurrency(metrics.revenue)} icon="💰" color="bg-emerald-100 text-emerald-800" />
        )}
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Occupancy Chart */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex flex-col">
          <h3 className="text-lg font-semibold mb-4 text-gray-700">Room Status Distribution</h3>
          <div className="h-64 w-full min-w-0">
            <ResponsiveContainer width="99%" height="100%">
              <PieChart>
                <Pie
                  data={roomStatusData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  fill="#8884d8"
                  paddingAngle={5}
                  dataKey="value"
                >
                  {roomStatusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-center gap-4 text-sm text-gray-500 mt-2 flex-wrap">
            {roomStatusData.map((entry, index) => (
              <div key={entry.name} className="flex items-center gap-1">
                <span className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }}></span>
                <span className="capitalize">{entry.name.toLowerCase()}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Revenue/Activity Chart (Mock Data for Demo) */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex flex-col">
          <h3 className="text-lg font-semibold mb-4 text-gray-700">Weekly Bookings</h3>
          <div className="h-64 w-full min-w-0">
            <ResponsiveContainer width="99%" height="100%">
              <BarChart data={[
                { day: 'Mon', bookings: 4 },
                { day: 'Tue', bookings: 3 },
                { day: 'Wed', bookings: 7 },
                { day: 'Thu', bookings: 5 },
                { day: 'Fri', bookings: 12 },
                { day: 'Sat', bookings: 15 },
                { day: 'Sun', bookings: 10 },
              ]}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="day" axisLine={false} tickLine={false} />
                <YAxis axisLine={false} tickLine={false} />
                <Tooltip cursor={{ fill: '#f3f4f6' }} />
                <Bar dataKey="bookings" fill="#4f46e5" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

const StatCard = ({ title, value, icon, color }: { title: string, value: string | number, icon: string, color: string }) => (
  <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex items-center justify-between overflow-hidden">
    <div className="min-w-0 flex-1">
      <p className="text-sm font-medium text-gray-500 mb-1 truncate" title={title}>{title}</p>
      <h2 className="text-2xl font-bold text-gray-800 truncate" title={String(value)}>{value}</h2>
    </div>
    <div className={`w-12 h-12 flex-shrink-0 rounded-full flex items-center justify-center text-xl ml-4 ${color}`}>
      {icon}
    </div>
  </div>
);

export default Dashboard;
