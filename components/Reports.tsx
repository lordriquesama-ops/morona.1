
import React, { useState, useMemo } from 'react';
import { 
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, PieChart, Pie, Cell, AreaChart, Area, ComposedChart 
} from 'recharts';
import { useData } from '../context/DataContext';
import { getDatesInRange, getTodayStr, formatDisplayDate } from '../utils';
import { BookingStatus } from '../types';

const Reports: React.FC = () => {
  const { bookings, expenses, formatCurrency } = useData();
  
  // Date Range State
  const [dateRange, setDateRange] = useState({
    start: new Date(new Date().setDate(new Date().getDate() - 30)).toISOString().split('T')[0], // Last 30 days
    end: getTodayStr()
  });
  const [rangeType, setRangeType] = useState<'WEEK' | 'MONTH' | 'CUSTOM'>('MONTH');

  // Helper to set presets
  const applyPreset = (type: 'WEEK' | 'MONTH' | 'YEAR') => {
    const end = getTodayStr();
    const start = new Date();
    if (type === 'WEEK') start.setDate(start.getDate() - 7);
    if (type === 'MONTH') start.setDate(start.getDate() - 30);
    if (type === 'YEAR') start.setFullYear(start.getFullYear() - 1);
    
    setDateRange({ start: start.toISOString().split('T')[0], end });
    setRangeType(type as any);
  };

  // --- DATA PROCESSING LOGIC ---
  const processedData = useMemo(() => {
    const dates = getDatesInRange(dateRange.start, dateRange.end);
    
    return dates.map(date => {
        // 1. Calculate Daily Room Revenue (Accrual Basis)
        // Find bookings that cover this date (CheckIn <= Date < CheckOut)
        // Exclude Cancelled/NoShow
        const activeBookings = bookings.filter(b => 
            b.status !== BookingStatus.CANCELLED && 
            b.status !== BookingStatus.NO_SHOW &&
            date >= b.checkInDate && 
            date < b.checkOutDate
        );

        const roomRevenue = activeBookings.reduce((acc, b) => {
            // Calculate nightly rate for this specific booking
            const nights = Math.max(1, (new Date(b.checkOutDate).getTime() - new Date(b.checkInDate).getTime()) / (1000 * 3600 * 24));
            const nightlyRate = b.totalAmount / nights;
            return acc + nightlyRate;
        }, 0);

        // 2. Calculate Service Revenue
        // Sum charges that happened strictly on this date
        const serviceRevenue = bookings.reduce((acc, b) => {
            const daysCharges = b.charges.filter(c => c.date.startsWith(date));
            return acc + daysCharges.reduce((sum, c) => sum + c.amount, 0);
        }, 0);

        // 3. Calculate Expenses
        const dailyExpenses = expenses
            .filter(e => e.date === date)
            .reduce((acc, e) => acc + e.amount, 0);

        const totalRevenue = roomRevenue + serviceRevenue;

        return {
            date,
            displayDate: formatDisplayDate(date),
            roomRevenue,
            serviceRevenue,
            totalRevenue,
            expenses: dailyExpenses,
            netProfit: totalRevenue - dailyExpenses,
            occupancyCount: activeBookings.length
        };
    });
  }, [bookings, expenses, dateRange]);

  // --- AGGREGATE TOTALS ---
  const totals = useMemo(() => {
    return processedData.reduce((acc, curr) => ({
        revenue: acc.revenue + curr.totalRevenue,
        expenses: acc.expenses + curr.expenses,
        profit: acc.profit + curr.netProfit,
        roomRev: acc.roomRev + curr.roomRevenue,
        svcRev: acc.svcRev + curr.serviceRevenue
    }), { revenue: 0, expenses: 0, profit: 0, roomRev: 0, svcRev: 0 });
  }, [processedData]);

  // --- PIE CHART DATA ---
  const PIE_DATA = [
    { name: 'Room Revenue', value: totals.roomRev },
    { name: 'Services', value: totals.svcRev },
  ];
  
  const COLORS = ['#4f46e5', '#f59e0b', '#ef4444', '#10b981'];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
           <h1 className="text-2xl font-bold text-gray-800">Financial Reports</h1>
           <p className="text-sm text-gray-500">Track revenue, expenses, and profitability.</p>
        </div>
        
        {/* Date Controls */}
        <div className="bg-white p-1.5 rounded-lg border border-gray-200 flex flex-wrap gap-2 shadow-sm">
            <button 
                onClick={() => applyPreset('WEEK')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${rangeType === 'WEEK' ? 'bg-indigo-100 text-indigo-700' : 'text-gray-600 hover:bg-gray-50'}`}
            >
                Last 7 Days
            </button>
            <button 
                onClick={() => applyPreset('MONTH')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${rangeType === 'MONTH' ? 'bg-indigo-100 text-indigo-700' : 'text-gray-600 hover:bg-gray-50'}`}
            >
                Last 30 Days
            </button>
            <div className="h-6 w-px bg-gray-200 mx-1 hidden sm:block"></div>
            <div className="flex items-center gap-2">
                <input 
                    type="date" 
                    value={dateRange.start}
                    onChange={(e) => { setDateRange(prev => ({ ...prev, start: e.target.value })); setRangeType('CUSTOM'); }}
                    className="text-xs border border-gray-300 rounded px-2 py-1 outline-none focus:border-indigo-500"
                />
                <span className="text-gray-400 text-xs">to</span>
                <input 
                    type="date" 
                    value={dateRange.end}
                    onChange={(e) => { setDateRange(prev => ({ ...prev, end: e.target.value })); setRangeType('CUSTOM'); }}
                    className="text-xs border border-gray-300 rounded px-2 py-1 outline-none focus:border-indigo-500"
                />
            </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <ReportCard 
            title="Total Revenue" 
            value={formatCurrency(totals.revenue)} 
            sub="Gross Income" 
            color="text-indigo-600" 
        />
        <ReportCard 
            title="Total Expenses" 
            value={formatCurrency(totals.expenses)} 
            sub="Operational Costs" 
            color="text-red-500" 
        />
        <ReportCard 
            title="Net Profit" 
            value={formatCurrency(totals.profit)} 
            sub={totals.revenue > 0 ? `${((totals.profit / totals.revenue) * 100).toFixed(1)}% Margin` : '0% Margin'} 
            color={totals.profit >= 0 ? "text-emerald-600" : "text-red-600"} 
        />
        <ReportCard 
            title="Avg Daily Rev" 
            value={formatCurrency(processedData.length > 0 ? totals.revenue / processedData.length : 0)} 
            sub="Per Day Average" 
            color="text-purple-600" 
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Main Profit/Loss Chart */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex flex-col lg:col-span-2">
          <h3 className="text-lg font-semibold mb-4 text-gray-700">Financial Performance</h3>
          <div className="h-80 w-full min-w-0">
            <ResponsiveContainer width="99%" height="100%">
              <ComposedChart data={processedData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="displayDate" axisLine={false} tickLine={false} tick={{fontSize: 12}} minTickGap={30} />
                <YAxis axisLine={false} tickLine={false} tickFormatter={(val) => val >= 1000 ? `${val/1000}k` : val} width={50} />
                <Tooltip 
                    formatter={(value: number) => [formatCurrency(value), '']}
                    labelStyle={{ color: '#374151', fontWeight: 'bold' }}
                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                />
                <Legend iconType="circle" />
                <Bar dataKey="totalRevenue" name="Revenue" fill="#4f46e5" radius={[4, 4, 0, 0]} barSize={20} />
                <Bar dataKey="expenses" name="Expenses" fill="#fca5a5" radius={[4, 4, 0, 0]} barSize={20} />
                <Line type="monotone" dataKey="netProfit" name="Net Profit" stroke="#10b981" strokeWidth={3} dot={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Revenue Breakdown */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex flex-col">
          <h3 className="text-lg font-semibold mb-2 text-gray-700">Revenue Sources</h3>
          <div className="flex-1 h-56 w-full min-w-0 relative">
             <ResponsiveContainer width="99%" height="100%">
                <PieChart>
                    <Pie
                        data={PIE_DATA}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={70}
                        paddingAngle={5}
                        dataKey="value"
                    >
                        {PIE_DATA.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                    </Pie>
                    <Tooltip formatter={(value: number) => formatCurrency(value)} />
                </PieChart>
             </ResponsiveContainer>
             <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                 <span className="text-xs text-gray-400">Total</span>
                 <span className="font-bold text-gray-800 text-sm">{formatCurrency(totals.revenue)}</span>
             </div>
          </div>
          <div className="space-y-3 mt-4">
              {PIE_DATA.map((entry, index) => (
                  <div key={entry.name} className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2">
                          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[index] }}></div>
                          <span className="text-gray-600">{entry.name}</span>
                      </div>
                      <span className="font-bold text-gray-800">{formatCurrency(entry.value)}</span>
                  </div>
              ))}
          </div>
        </div>

      </div>

      {/* Detailed Data Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100">
              <h3 className="font-bold text-gray-800">Daily Breakdown</h3>
          </div>
          <div className="overflow-x-auto max-h-[400px]">
              <table className="w-full text-left text-sm">
                  <thead className="bg-gray-50 text-gray-600 sticky top-0 z-10">
                      <tr>
                          <th className="px-6 py-3 font-semibold">Date</th>
                          <th className="px-6 py-3 font-semibold text-right text-indigo-700">Revenue</th>
                          <th className="px-6 py-3 font-semibold text-right text-red-600">Expenses</th>
                          <th className="px-6 py-3 font-semibold text-right text-emerald-700">Net Profit</th>
                          <th className="px-6 py-3 font-semibold text-right text-gray-600">Occupancy</th>
                      </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                      {[...processedData].reverse().map((day) => (
                          <tr key={day.date} className="hover:bg-gray-50">
                              <td className="px-6 py-3 font-medium text-gray-800">{day.date}</td>
                              <td className="px-6 py-3 text-right font-medium">{formatCurrency(day.totalRevenue)}</td>
                              <td className="px-6 py-3 text-right text-red-500">{formatCurrency(day.expenses)}</td>
                              <td className={`px-6 py-3 text-right font-bold ${day.netProfit >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                                  {formatCurrency(day.netProfit)}
                              </td>
                              <td className="px-6 py-3 text-right text-gray-500">{day.occupancyCount} Rooms</td>
                          </tr>
                      ))}
                  </tbody>
              </table>
          </div>
      </div>

    </div>
  );
};

const ReportCard = ({ title, value, sub, color }: { title: string, value: string, sub: string, color: string }) => (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 overflow-hidden">
      <p className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-1 truncate">{title}</p>
      <h2 className={`text-2xl font-bold ${color} mb-1 truncate`} title={value}>{value}</h2>
      <p className="text-xs text-gray-400 truncate">{sub}</p>
    </div>
);

export default Reports;
