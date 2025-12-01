
import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { UserRole } from '../types';

interface LayoutProps {
  children: React.ReactNode;
  currentView: string;
  setView: (view: string) => void;
}

const Layout: React.FC<LayoutProps> = ({ children, currentView, setView }) => {
  const { user, logout } = useAuth();
  const { currency, setCurrency, exchangeRates, guests, bookings, rooms, formatCurrency } = useData();
  const [isSidebarOpen, setSidebarOpen] = useState(true);
  
  // Search State
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<{type: string, label: string, sub: string, action: () => void}[]>([]);
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowSearchDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Global Search Logic
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }

    const query = searchQuery.toLowerCase();
    const results: typeof searchResults = [];

    // Search Guests
    guests.forEach(g => {
      if (g.fullName.toLowerCase().includes(query) || g.email.toLowerCase().includes(query)) {
        results.push({
          type: 'Guest',
          label: g.fullName,
          sub: g.email,
          action: () => { setView('guests'); setShowSearchDropdown(false); } // Navigation logic could be improved with routing
        });
      }
    });

    // Search Bookings
    bookings.forEach(b => {
      if (b.guestName.toLowerCase().includes(query) || b.id.toLowerCase().includes(query)) {
        results.push({
          type: 'Booking',
          label: `Booking #${b.id} - ${b.guestName}`,
          sub: `${b.status} • ${b.checkInDate}`,
          action: () => { setView('bookings'); setShowSearchDropdown(false); }
        });
      }
    });

    // Search Rooms
    rooms.forEach(r => {
      if (r.number.toLowerCase().includes(query)) {
        results.push({
          type: 'Room',
          label: `Room ${r.number}`,
          sub: `${r.category} • ${r.status}`,
          action: () => { setView('rooms'); setShowSearchDropdown(false); }
        });
      }
    });

    setSearchResults(results.slice(0, 5)); // Limit to 5 results
  }, [searchQuery, guests, bookings, rooms, setView]);


  if (!user) return <>{children}</>;

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: <path d="M3 13.2V6a2 2 0 012-2h4a2 2 0 012 2v7.2a2 2 0 00.5 1.7 2.3 2.3 0 001.5.1 2.3 2.3 0 001.5-.1 2 2 0 00.5-1.7V6a2 2 0 012-2h4a2 2 0 012 2v7.2a2 2 0 01-.6 1.4L18 19a2 2 0 01-1.6.8H7.6a2 2 0 01-1.6-.8l-2.4-4.4a2 2 0 01-.6-1.4z" />, roles: [UserRole.ADMIN, UserRole.MANAGER, UserRole.RECEPTIONIST] },
    { id: 'bookings', label: 'Reservations', icon: <path d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />, roles: [UserRole.ADMIN, UserRole.MANAGER, UserRole.RECEPTIONIST] },
    { id: 'guests', label: 'Guests', icon: <path d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />, roles: [UserRole.ADMIN, UserRole.MANAGER, UserRole.RECEPTIONIST] },
    { id: 'rooms', label: 'Rooms', icon: <path d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />, roles: [UserRole.ADMIN, UserRole.MANAGER, UserRole.RECEPTIONIST] },
    { id: 'expenses', label: 'Expenses', icon: <path d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />, roles: [UserRole.ADMIN, UserRole.MANAGER] },
    { id: 'reports', label: 'Reports', icon: <path d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />, roles: [UserRole.ADMIN, UserRole.MANAGER] },
    { id: 'settings', label: 'Settings', icon: <path d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z M15 12a3 3 0 11-6 0 3 3 0 016 0z" />, roles: [UserRole.ADMIN] },
  ];

  const allowedItems = menuItems.filter(item => item.roles.includes(user.role));
  const currencies = Object.keys(exchangeRates).length > 0 ? Object.keys(exchangeRates) : ['USD', 'UGX', 'EUR', 'GBP'];

  return (
    <div className="flex h-screen bg-gray-50 font-sans text-gray-900">
      
      {/* DESKTOP SIDEBAR */}
      <aside 
        className={`${isSidebarOpen ? 'w-64' : 'w-20'} bg-[#0f172a] text-white transition-all duration-300 ease-in-out hidden md:flex flex-col fixed inset-y-0 left-0 z-30 shadow-xl border-r border-slate-800`}
      >
        {/* Logo Area */}
        <div className="h-16 flex items-center px-4 bg-[#0f172a] border-b border-slate-800">
          <div className="flex items-center gap-3 w-full">
             <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shrink-0 shadow-lg shadow-indigo-500/20">
                <span className="text-xl font-bold text-white">M</span>
             </div>
             <div className={`overflow-hidden transition-all duration-300 ${isSidebarOpen ? 'w-auto opacity-100' : 'w-0 opacity-0'}`}>
                <h1 className="text-lg font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400 whitespace-nowrap">Mirona Ma</h1>
                <p className="text-[10px] text-slate-500 uppercase tracking-widest whitespace-nowrap">Hotel Manager</p>
             </div>
          </div>
        </div>

        {/* Nav Items */}
        <nav className="flex-1 px-3 py-6 space-y-1">
          {allowedItems.map(item => (
            <button
              key={item.id}
              onClick={() => setView(item.id)}
              className={`w-full flex items-center gap-4 px-3 py-3 rounded-lg transition-all duration-200 group relative
                ${currentView === item.id 
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/30' 
                  : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                }`}
            >
              <svg className={`w-6 h-6 shrink-0 transition-transform ${currentView === item.id ? 'scale-110' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                {item.icon}
              </svg>
              
              <span className={`font-medium transition-all duration-300 whitespace-nowrap ${isSidebarOpen ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-4 absolute pointer-events-none'}`}>
                {item.label}
              </span>

              {/* Tooltip for collapsed state */}
              {!isSidebarOpen && (
                 <div className="absolute left-full ml-2 px-2 py-1 bg-slate-800 text-white text-xs rounded opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50 whitespace-nowrap border border-slate-700">
                    {item.label}
                 </div>
              )}
            </button>
          ))}
        </nav>

        {/* Sidebar Footer (Collapse Toggle) */}
        <div className="p-4 border-t border-slate-800">
            <button 
                onClick={() => setSidebarOpen(!isSidebarOpen)}
                className="w-full flex items-center justify-center p-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
            >
                <svg className={`w-5 h-5 transition-transform duration-300 ${!isSidebarOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
                </svg>
            </button>
        </div>
      </aside>


      {/* MAIN CONTENT AREA */}
      <div className={`flex-1 flex flex-col min-h-screen transition-all duration-300 ${isSidebarOpen ? 'md:ml-64' : 'md:ml-20'}`}>
        
        {/* TOP HEADER */}
        <header className="h-16 bg-white border-b border-gray-100 flex items-center justify-between px-4 sm:px-6 sticky top-0 z-20 shadow-sm">
           
           {/* Mobile Menu & Title */}
           <div className="flex items-center gap-3 md:hidden">
              <span className="font-bold text-lg text-indigo-900">Mirona Ma</span>
           </div>

           {/* Global Search Bar */}
           <div className="hidden md:block flex-1 max-w-xl relative" ref={searchRef}>
              <div className="relative group">
                 <span className="absolute left-3 top-2.5 text-gray-400 group-focus-within:text-indigo-500 transition-colors">
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                 </span>
                 <input 
                    type="text" 
                    value={searchQuery}
                    onChange={(e) => { setSearchQuery(e.target.value); setShowSearchDropdown(true); }}
                    onFocus={() => setShowSearchDropdown(true)}
                    placeholder="Search for anything..." 
                    className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400 transition-all shadow-sm"
                 />
              </div>

              {/* Search Dropdown Results */}
              {showSearchDropdown && searchQuery && (
                  <div className="absolute top-full mt-2 left-0 w-full bg-white rounded-xl shadow-xl border border-gray-100 overflow-hidden animate-fade-in z-50">
                     {searchResults.length > 0 ? (
                        <div className="py-2">
                           <div className="px-4 py-2 text-xs font-semibold text-gray-400 uppercase tracking-wider">Results</div>
                           {searchResults.map((result, idx) => (
                              <button 
                                key={idx}
                                onClick={result.action}
                                className="w-full text-left px-4 py-3 hover:bg-gray-50 flex items-center gap-3 transition-colors border-b border-gray-50 last:border-0"
                              >
                                 <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                                     result.type === 'Guest' ? 'bg-blue-100 text-blue-600' :
                                     result.type === 'Booking' ? 'bg-green-100 text-green-600' :
                                     'bg-orange-100 text-orange-600'
                                 }`}>
                                     {result.type === 'Guest' ? '👤' : result.type === 'Booking' ? '📅' : '🛏️'}
                                 </div>
                                 <div>
                                    <p className="text-sm font-medium text-gray-800">{result.label}</p>
                                    <p className="text-xs text-gray-500">{result.sub}</p>
                                 </div>
                              </button>
                           ))}
                        </div>
                     ) : (
                        <div className="p-4 text-center text-sm text-gray-400">No results found for "{searchQuery}"</div>
                     )}
                  </div>
              )}
           </div>

           {/* Right Actions */}
           <div className="flex items-center gap-4">
              
              {/* Currency Selector */}
              <div className="hidden sm:flex items-center gap-2 bg-gray-50 px-3 py-1.5 rounded-full border border-gray-200">
                  <span className="text-xs text-gray-400 font-medium">CURRENCY</span>
                  <select 
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="bg-transparent text-sm font-bold text-gray-700 outline-none cursor-pointer"
                  >
                     {currencies.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
              </div>

              <div className="h-6 w-px bg-gray-200 mx-1 hidden sm:block"></div>

              {/* Notifications (Mock) */}
              <button className="relative p-2 text-gray-400 hover:text-indigo-600 transition-colors rounded-full hover:bg-gray-50">
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                  </svg>
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border border-white"></span>
              </button>

              {/* User Profile */}
              <div className="flex items-center gap-3 pl-2 cursor-pointer group relative">
                 <div className="text-right hidden sm:block">
                    <p className="text-sm font-bold text-gray-800">{user.name}</p>
                    <p className="text-xs text-gray-500">{user.role}</p>
                 </div>
                 <img src={user.avatar} alt="User" className="w-9 h-9 rounded-full ring-2 ring-white shadow-sm object-cover" />
                 
                 {/* Dropdown */}
                 <div className="absolute top-full right-0 mt-2 w-48 bg-white rounded-xl shadow-xl border border-gray-100 py-1 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50">
                    <button onClick={logout} className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 flex items-center gap-2">
                       <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
                       Sign Out
                    </button>
                 </div>
              </div>
           </div>
        </header>

        {/* PAGE CONTENT */}
        <main className="flex-1 p-4 md:p-8 overflow-y-auto">
          {children}
        </main>

        {/* MOBILE BOTTOM NAV */}
        <nav className="md:hidden fixed bottom-0 w-full bg-white border-t border-gray-200 flex justify-around p-2 z-30 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.1)] pb-safe">
            {allowedItems.slice(0, 5).map(item => (
            <button
                key={item.id}
                onClick={() => setView(item.id)}
                className={`flex flex-col items-center p-2 rounded-lg transition-all ${
                currentView === item.id ? 'text-indigo-600 bg-indigo-50' : 'text-gray-400'
                }`}
            >
                <svg className="w-6 h-6 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    {item.icon}
                </svg>
                <span className="text-[10px] font-medium">{item.label}</span>
            </button>
            ))}
        </nav>

      </div>
    </div>
  );
};

export default Layout;
