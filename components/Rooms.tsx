
import React, { useState, useMemo } from 'react';
import { useData } from '../context/DataContext';
import { RoomCategory, RoomStatus, BookingStatus, Room } from '../types';
import { useAuth } from '../context/AuthContext';
import { validateID, getTodayStr, getNextDayStr } from '../utils';

const Rooms: React.FC = () => {
  const { rooms, bookings, createBooking, isRoomAvailable, formatCurrency } = useData();
  const { user } = useAuth();
  
  // View State
  const [viewMode, setViewMode] = useState<'GRID' | 'CALENDAR'>('GRID');
  const [showWalkInModal, setShowWalkInModal] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  // Filter State
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<RoomCategory | 'ALL'>('ALL');
  const [statusFilter, setStatusFilter] = useState<RoomStatus | 'ALL'>('ALL');
  const [priceRange, setPriceRange] = useState({ min: 0, max: 1000 });
  const [selectedFeatures, setSelectedFeatures] = useState<string[]>([]);

  // Booking Modal State (Cell Click)
  const [selectedSlot, setSelectedSlot] = useState<{ room: Room; date: string } | null>(null);
  const [newGuestName, setNewGuestName] = useState('');
  const [newGuestEmail, setNewGuestEmail] = useState(''); 
  const [newGuestPhone, setNewGuestPhone] = useState(''); 
  const [newCheckOut, setNewCheckOut] = useState('');
  const [slotIdType, setSlotIdType] = useState('Passport');
  const [slotIdNumber, setSlotIdNumber] = useState('');

  // Walk-In / Upgrade Logic State
  const [walkInData, setWalkInData] = useState({
    guestName: '',
    guestEmail: '',
    guestPhone: '', 
    category: RoomCategory.STANDARD,
    checkIn: '',
    checkOut: '',
    idType: 'Passport',
    idNumber: ''
  });
  const [upgradeProposal, setUpgradeProposal] = useState<{
    targetRoom: Room;
    originalCategory: RoomCategory;
    priceDiff: number;
  } | null>(null);

  const todayStr = getTodayStr();

  // Validation
  const slotIdError = useMemo(() => validateID(slotIdType, slotIdNumber, false), [slotIdType, slotIdNumber]);
  const walkInIdError = useMemo(() => validateID(walkInData.idType, walkInData.idNumber, false), [walkInData.idType, walkInData.idNumber]);

  // Extract all unique features for the filter list
  const allFeatures = useMemo(() => {
    const features = new Set<string>();
    rooms.forEach(r => r.features.forEach(f => features.add(f)));
    return Array.from(features).sort();
  }, [rooms]);

  // Filter Logic
  const filteredRooms = useMemo(() => {
    const result = rooms.filter(r => {
      // 1. Search Term
      const matchesSearch = r.number.toLowerCase().includes(searchTerm.toLowerCase());
      
      // 2. Category
      const matchesCategory = categoryFilter === 'ALL' || r.category === categoryFilter;
      
      // 3. Status
      const matchesStatus = statusFilter === 'ALL' || r.status === statusFilter;
      
      // 4. Price Range
      const matchesPrice = r.pricePerNight >= priceRange.min && r.pricePerNight <= priceRange.max;

      // 5. Features
      const matchesFeatures = selectedFeatures.length === 0 || selectedFeatures.every(f => r.features.includes(f));

      return matchesSearch && matchesCategory && matchesStatus && matchesPrice && matchesFeatures;
    });

    return result;
  }, [rooms, searchTerm, categoryFilter, statusFilter, priceRange, selectedFeatures]);

  const toggleFeature = (feature: string) => {
    setSelectedFeatures(prev => 
      prev.includes(feature) ? prev.filter(f => f !== feature) : [...prev, feature]
    );
  };

  // Calendar Logic: Generate next 14 days
  const dates = useMemo(() => {
    const arr = [];
    const today = new Date();
    for (let i = 0; i < 14; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() + i);
      arr.push(d.toISOString().split('T')[0]);
    }
    return arr;
  }, []);

  const getBookingForRoomDate = (roomId: string, dateStr: string) => {
    return bookings.find(b => 
      b.roomId === roomId && 
      (b.status === BookingStatus.CONFIRMED || b.status === BookingStatus.CHECKED_IN) &&
      dateStr >= b.checkInDate && 
      dateStr < b.checkOutDate
    );
  };

  const handleCellClick = (room: Room, date: string) => {
    setSelectedSlot({ room, date });
    setNewGuestName('');
    setNewGuestEmail('');
    setNewGuestPhone('');
    setSlotIdType('Passport');
    setSlotIdNumber('');
    // Default CheckOut is next day
    const d = new Date(date);
    d.setDate(d.getDate() + 1);
    setNewCheckOut(d.toISOString().split('T')[0]);
  };

  const handleCreateBooking = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSlot) return;

    if (slotIdError) return;

    const checkIn = selectedSlot.date;
    const checkOut = newCheckOut;
    const originalRoom = selectedSlot.room;

    // 1. Check if the originally selected room is available for the *entire* duration
    if (isRoomAvailable(originalRoom.id, checkIn, checkOut)) {
        const success = createBooking({
            guestName: newGuestName,
            guestEmail: newGuestEmail,
            guestPhone: newGuestPhone,
            guestId: 'temp-' + Date.now(),
            roomCategory: originalRoom.category,
            roomId: originalRoom.id,
            checkInDate: checkIn,
            checkOutDate: checkOut,
            identityType: slotIdType,
            identityNumber: slotIdNumber
        });
    
        if (success) {
          setSelectedSlot(null);
        }
        return;
    }

    // 2. Room is unavailable for extended dates. Search for alternative.
    const hierarchy = [RoomCategory.STANDARD, RoomCategory.DELUXE, RoomCategory.EXECUTIVE, RoomCategory.SUITE];
    const startIndex = hierarchy.indexOf(originalRoom.category);
    
    let alternativeRoom: Room | undefined;

    // Iterate from current category upwards
    for (let i = startIndex; i < hierarchy.length; i++) {
        const cat = hierarchy[i];
        const catRooms = rooms.filter(r => r.category === cat);
        // Find a room in this category that IS available for the dates
        alternativeRoom = catRooms.find(r => isRoomAvailable(r.id, checkIn, checkOut));
        
        if (alternativeRoom) break; // Found one
    }

    if (alternativeRoom) {
        const isUpgrade = alternativeRoom.category !== originalRoom.category;
        const msg = `Room ${originalRoom.number} is unavailable for the selected dates.\n\n` +
                    `We found an available ${isUpgrade ? 'UPGRADE' : 'alternative'}:\n` +
                    `Room: ${alternativeRoom.number} (${alternativeRoom.category})\n` +
                    `Rate: ${formatCurrency(alternativeRoom.pricePerNight)}/night\n\n` +
                    `Do you want to book this room instead?`;

        if (window.confirm(msg)) {
             const success = createBooking({
                guestName: newGuestName,
                guestEmail: newGuestEmail,
                guestPhone: newGuestPhone,
                guestId: 'temp-' + Date.now(),
                roomCategory: alternativeRoom.category,
                roomId: alternativeRoom.id,
                checkInDate: checkIn,
                checkOutDate: checkOut,
                identityType: slotIdType,
                identityNumber: slotIdNumber
            });
            
            if (success) {
              setSelectedSlot(null);
            }
        }
    } else {
        alert("Sorry, this room is unavailable for the selected dates, and we couldn't find a suitable alternative in this or higher categories.");
    }
  };

  // Walk-In Logic
  const handleWalkInSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const { category, checkIn, checkOut, guestName, guestEmail, guestPhone, idType, idNumber } = walkInData;

    if (walkInIdError) return;

    // 1. Try to find a room in requested category
    const catRooms = rooms.filter(r => r.category === category);
    const availableRoom = catRooms.find(r => isRoomAvailable(r.id, checkIn, checkOut));

    if (availableRoom) {
      // Success: Book immediately
      const success = createBooking({
        guestName,
        guestEmail,
        guestPhone,
        guestId: 'temp-' + Date.now(),
        roomCategory: category,
        roomId: availableRoom.id,
        checkInDate: checkIn,
        checkOutDate: checkOut,
        identityType: idType,
        identityNumber: idNumber
      });
      
      if (success) {
        setShowWalkInModal(false);
        resetWalkInForm();
      }
    } else {
      // 2. Check for Upgrade in higher categories
      const hierarchy = [RoomCategory.STANDARD, RoomCategory.DELUXE, RoomCategory.EXECUTIVE, RoomCategory.SUITE];
      const currentIdx = hierarchy.indexOf(category);
      
      let upgradeRoom: Room | undefined;
      // let upgradeCat: RoomCategory | undefined;

      // Iterate through higher categories to find the first available upgrade
      for (let i = currentIdx + 1; i < hierarchy.length; i++) {
        const nextCat = hierarchy[i];
        const nextCatRooms = rooms.filter(r => r.category === nextCat);
        const found = nextCatRooms.find(r => isRoomAvailable(r.id, checkIn, checkOut));
        
        if (found) {
            upgradeRoom = found;
            // upgradeCat = nextCat;
            break; // Found the nearest upgrade
        }
      }

      if (upgradeRoom) {
          // Found upgrade - Show Proposal
          const originalPrice = catRooms.length > 0 
            ? catRooms[0].pricePerNight 
            : (rooms.find(r => r.category === category)?.pricePerNight || 0);

          setUpgradeProposal({
            targetRoom: upgradeRoom,
            originalCategory: category,
            priceDiff: upgradeRoom.pricePerNight - originalPrice
          });
          setShowWalkInModal(false);
      } else {
          alert(`No rooms available in ${category} or any higher categories for these dates.`);
      }
    }
  };

  const confirmUpgrade = () => {
    if (!upgradeProposal) return;
    const success = createBooking({
      guestName: walkInData.guestName,
      guestEmail: walkInData.guestEmail,
      guestPhone: walkInData.guestPhone,
      guestId: 'temp-' + Date.now(),
      roomCategory: upgradeProposal.targetRoom.category,
      roomId: upgradeProposal.targetRoom.id,
      checkInDate: walkInData.checkIn,
      checkOutDate: walkInData.checkOut,
      identityType: walkInData.idType,
      identityNumber: walkInData.idNumber
    });
    
    if (success) {
      setUpgradeProposal(null);
      resetWalkInForm();
    }
  };

  const resetWalkInForm = () => {
    setWalkInData({
      guestName: '',
      guestEmail: '',
      guestPhone: '',
      category: RoomCategory.STANDARD,
      checkIn: '',
      checkOut: '',
      idType: 'Passport',
      idNumber: ''
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <h1 className="text-2xl font-bold text-gray-800">Room Management</h1>
        
        <div className="flex flex-wrap gap-4 w-full sm:w-auto">
          {/* Walk In Button */}
          <button 
            onClick={() => setShowWalkInModal(true)}
            className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition shadow-sm flex items-center gap-2"
          >
            <span>🏨</span> Walk-In Booking
          </button>

          {/* View Toggle */}
          <div className="bg-white p-1 rounded-lg border border-gray-200 flex shadow-sm">
            <button
              onClick={() => setViewMode('GRID')}
              className={`px-3 py-1.5 text-sm font-medium rounded-md transition-all ${
                viewMode === 'GRID' ? 'bg-indigo-100 text-indigo-700' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Grid
            </button>
            <button
              onClick={() => setViewMode('CALENDAR')}
              className={`px-3 py-1.5 text-sm font-medium rounded-md transition-all ${
                viewMode === 'CALENDAR' ? 'bg-indigo-100 text-indigo-700' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Calendar
            </button>
          </div>
        </div>
      </div>

      {/* Primary Filters Bar */}
      <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex flex-col md:flex-row gap-4 items-center">
         {/* Search */}
         <div className="relative flex-1 w-full">
            <span className="absolute left-3 top-2.5 text-gray-400">🔍</span>
            <input 
               type="text" 
               placeholder="Search Room Number..." 
               value={searchTerm}
               onChange={e => setSearchTerm(e.target.value)}
               className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
            />
         </div>
         
         {/* Category */}
         <select 
            value={categoryFilter} 
            onChange={e => setCategoryFilter(e.target.value as RoomCategory | 'ALL')} 
            className="w-full md:w-auto px-4 py-2 border border-gray-300 rounded-lg bg-white outline-none focus:ring-2 focus:ring-indigo-500"
         >
            <option value="ALL">All Categories</option>
            {Object.values(RoomCategory).map(cat => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
         </select>

         {/* Status Filter */}
         <select 
            value={statusFilter} 
            onChange={e => setStatusFilter(e.target.value as RoomStatus | 'ALL')} 
            className="w-full md:w-auto px-4 py-2 border border-gray-300 rounded-lg bg-white outline-none focus:ring-2 focus:ring-indigo-500"
         >
            <option value="ALL">All Statuses</option>
            {Object.values(RoomStatus).map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
         </select>

         {/* Filter Toggle */}
         <button 
           onClick={() => setShowFilters(!showFilters)}
           className={`w-full md:w-auto px-4 py-2 rounded-lg border transition-colors flex justify-center items-center gap-2 whitespace-nowrap ${showFilters ? 'bg-indigo-50 border-indigo-200 text-indigo-700' : 'border-gray-300 text-gray-600 hover:bg-gray-50'}`}
         >
           <span>⚙️</span> More Filters
         </button>
      </div>

      {/* Advanced Filters Panel */}
      {showFilters && (
         <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 animate-fade-in grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Price Range */}
            <div>
               <label className="block text-sm font-semibold text-gray-700 mb-3">Price Range (Base USD)</label>
               <div className="flex items-center gap-3">
                  <div className="relative flex-1">
                      <span className="absolute left-3 top-2 text-gray-500">$</span>
                      <input 
                        type="number" 
                        value={priceRange.min} 
                        onChange={e => setPriceRange({...priceRange, min: Number(e.target.value)})} 
                        className="w-full pl-6 pr-2 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" 
                      />
                  </div>
                  <span className="text-gray-400 font-medium">to</span>
                  <div className="relative flex-1">
                      <span className="absolute left-3 top-2 text-gray-500">$</span>
                      <input 
                        type="number" 
                        value={priceRange.max} 
                        onChange={e => setPriceRange({...priceRange, max: Number(e.target.value)})} 
                        className="w-full pl-6 pr-2 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" 
                      />
                  </div>
               </div>
            </div>
            
            {/* Features */}
            <div>
               <label className="block text-sm font-semibold text-gray-700 mb-3">Room Amenities</label>
               <div className="flex flex-wrap gap-2">
                  {allFeatures.map(feature => (
                     <button
                       key={feature}
                       onClick={() => toggleFeature(feature)}
                       className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
                         selectedFeatures.includes(feature) 
                           ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm' 
                           : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                       }`}
                     >
                       {feature}
                     </button>
                  ))}
               </div>
            </div>
         </div>
      )}

      {viewMode === 'GRID' ? (
        /* GRID VIEW */
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 animate-fade-in">
          {filteredRooms.length === 0 ? (
            <div className="col-span-full py-12 text-center text-gray-400 bg-white rounded-xl border border-dashed border-gray-200">
               No rooms match your search criteria.
            </div>
          ) : (
            filteredRooms.map(room => (
            <div key={room.id} className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition-shadow flex flex-col">
              <div className={`h-2 w-full ${getStatusColor(room.status)}`}></div>
              <div className="p-5 flex-1">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="text-xl font-bold text-gray-800">Room {room.number}</h3>
                  <span className={`px-2 py-0.5 rounded text-xs font-semibold ${getStatusBadgeColor(room.status)}`}>
                    {room.status.replace('_', ' ')}
                  </span>
                </div>
                <p className="text-sm text-gray-500 mb-4">{room.category}</p>
                
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-400">Rate:</span>
                    <span className="font-medium text-gray-700">{formatCurrency(room.pricePerNight)}/night</span>
                  </div>
                  <div className="flex flex-wrap gap-1 mt-3">
                    {room.features.map(f => (
                      <span key={f} className="text-[10px] bg-gray-100 text-gray-500 px-2 py-1 rounded">
                        {f}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )))}
        </div>
      ) : (
        /* CALENDAR VIEW */
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden animate-fade-in">
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr>
                  <th className="p-4 bg-gray-50 border-b border-r border-gray-200 text-left font-semibold text-gray-600 min-w-[120px] sticky left-0 z-10">
                    Room
                  </th>
                  {dates.map(date => {
                    const d = new Date(date);
                    return (
                      <th key={date} className="p-2 bg-gray-50 border-b border-gray-200 font-medium text-gray-600 min-w-[60px] text-center">
                        <div className="text-xs uppercase">{d.toLocaleDateString('en-US', { weekday: 'short' })}</div>
                        <div className="text-lg font-bold">{d.getDate()}</div>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {filteredRooms.length === 0 ? (
                    <tr><td colSpan={15} className="p-8 text-center text-gray-400">No rooms match filters.</td></tr>
                ) : filteredRooms.map(room => (
                  <tr key={room.id} className="hover:bg-gray-50">
                    <td className="p-3 border-b border-r border-gray-200 bg-white sticky left-0 z-10">
                      <div className="font-bold text-gray-800">{room.number}</div>
                      <div className="text-xs text-gray-400">{room.category}</div>
                    </td>
                    {dates.map(date => {
                      const booking = getBookingForRoomDate(room.id, date);
                      const isStart = booking && booking.checkInDate === date;
                      
                      return (
                        <td key={date} className="p-1 border-b border-gray-100 text-center relative h-12">
                          {booking ? (
                            <div 
                              className={`h-full w-full rounded flex items-center justify-center text-[10px] font-medium text-white shadow-sm overflow-hidden px-1
                                ${booking.status === BookingStatus.CHECKED_IN ? 'bg-green-500' : 'bg-blue-500'}
                              `}
                              title={`${booking.guestName} (${booking.status})`}
                            >
                              {isStart ? booking.guestName.split(' ')[0] : ''}
                            </div>
                          ) : (
                            <div 
                              onClick={() => handleCellClick(room, date)}
                              className="h-full w-full bg-gray-50/50 rounded-sm hover:bg-indigo-50 hover:border hover:border-indigo-200 cursor-pointer transition-colors"
                              title="Click to book"
                            ></div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Grid Cell Click Modal */}
      {selectedSlot && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl max-w-sm w-full p-6 animate-fade-in">
            <h3 className="text-lg font-bold mb-4">Book Room {selectedSlot.room.number}</h3>
            <form onSubmit={handleCreateBooking} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Guest Name</label>
                <input 
                  type="text" required autoFocus
                  value={newGuestName} onChange={e => setNewGuestName(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>
              <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                  <input 
                    type="email" 
                    value={newGuestEmail} onChange={e => setNewGuestEmail(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                    placeholder="guest@email.com"
                  />
              </div>
              <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                  <input 
                    type="tel" 
                    value={newGuestPhone} onChange={e => setNewGuestPhone(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                    placeholder="+1 234 567"
                  />
              </div>
              <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">ID Type</label>
                    <select value={slotIdType} onChange={e => setSlotIdType(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none">
                        <option value="Passport">Passport</option>
                        <option value="National ID">National ID</option>
                        <option value="Driver License">Driver License</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">ID Number</label>
                    <input 
                      type="text" 
                      value={slotIdNumber} 
                      onChange={e => setSlotIdNumber(e.target.value)} 
                      className={`w-full px-3 py-2 border rounded-lg outline-none ${slotIdNumber && slotIdError ? 'border-red-500 ring-1 ring-red-500' : 'border-gray-300'}`}
                      placeholder={slotIdType === 'Passport' ? 'A1234567' : ''}
                    />
                    {slotIdNumber && slotIdError && (
                        <p className="text-[10px] text-red-500 mt-1">{slotIdError}</p>
                    )}
                  </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Check In</label>
                  <input 
                    type="date" disabled value={selectedSlot.date}
                    className="w-full px-3 py-2 border border-gray-200 bg-gray-50 rounded-lg text-gray-500" 
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Check Out</label>
                  <input 
                    type="date" required 
                    min={getNextDayStr(selectedSlot.date)}
                    value={newCheckOut} onChange={e => setNewCheckOut(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none" 
                  />
                </div>
              </div>
              <div className="bg-gray-50 p-3 rounded-lg text-sm text-gray-600">
                <div className="flex justify-between">
                   <span>Rate:</span>
                   <span className="font-medium">{formatCurrency(selectedSlot.room.pricePerNight)} / night</span>
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <button 
                  type="button" onClick={() => setSelectedSlot(null)}
                  className="flex-1 py-2 text-gray-600 hover:bg-gray-50 rounded-lg border border-gray-200"
                >
                  Cancel
                </button>
                <button 
                  type="submit" disabled={!!slotIdError && !!slotIdNumber}
                  className="flex-1 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 shadow-sm disabled:bg-gray-400"
                >
                  Confirm
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Walk-In Booking Modal */}
      {showWalkInModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
           <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 animate-fade-in">
              <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                <span>🏨</span> Walk-In Reservation
              </h2>
              <form onSubmit={handleWalkInSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Guest Name</label>
                  <input 
                    type="text" required
                    value={walkInData.guestName} onChange={e => setWalkInData({...walkInData, guestName: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                  <input 
                    type="email" 
                    value={walkInData.guestEmail} onChange={e => setWalkInData({...walkInData, guestEmail: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                    placeholder="guest@email.com"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                  <input 
                    type="tel" 
                    value={walkInData.guestPhone} onChange={e => setWalkInData({...walkInData, guestPhone: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                    placeholder="+1 234 567"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">ID Type</label>
                    <select value={walkInData.idType} onChange={e => setWalkInData({...walkInData, idType: e.target.value})} className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none">
                        <option value="Passport">Passport</option>
                        <option value="National ID">National ID</option>
                        <option value="Driver License">Driver License</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">ID Number</label>
                    <input 
                      type="text" 
                      value={walkInData.idNumber} 
                      onChange={e => setWalkInData({...walkInData, idNumber: e.target.value})} 
                      className={`w-full px-3 py-2 border rounded-lg outline-none ${walkInData.idNumber && walkInIdError ? 'border-red-500 ring-1 ring-red-500' : 'border-gray-300'}`}
                      placeholder={walkInData.idType === 'Passport' ? 'A1234567' : ''}
                    />
                    {walkInData.idNumber && walkInIdError && (
                        <p className="text-[10px] text-red-500 mt-1">{walkInIdError}</p>
                    )}
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Room Category</label>
                  <select 
                    value={walkInData.category} onChange={e => setWalkInData({...walkInData, category: e.target.value as RoomCategory})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                  >
                    {Object.values(RoomCategory).map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                   <div>
                     <label className="block text-sm font-medium text-gray-700 mb-1">Check In</label>
                     <input type="date" required 
                       min={todayStr}
                       value={walkInData.checkIn} onChange={e => setWalkInData({...walkInData, checkIn: e.target.value})}
                       className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none" />
                   </div>
                   <div>
                     <label className="block text-sm font-medium text-gray-700 mb-1">Check Out</label>
                     <input type="date" required 
                       min={walkInData.checkIn ? getNextDayStr(walkInData.checkIn) : todayStr}
                       value={walkInData.checkOut} onChange={e => setWalkInData({...walkInData, checkOut: e.target.value})}
                       className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none" />
                   </div>
                </div>
                <div className="flex gap-3 pt-4">
                  <button type="button" onClick={() => setShowWalkInModal(false)} className="flex-1 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg">Cancel</button>
                  <button type="submit" disabled={!!walkInIdError && !!walkInData.idNumber} className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg disabled:bg-gray-400">Check Availability</button>
                </div>
              </form>
           </div>
        </div>
      )}

      {/* Upgrade Approval Modal */}
      {upgradeProposal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
           <div className="bg-white rounded-xl shadow-2xl max-w-md w-full overflow-hidden animate-fade-in ring-4 ring-indigo-500/20">
              <div className="bg-gradient-to-r from-indigo-600 to-purple-600 p-6 text-white">
                 <h2 className="text-xl font-bold flex items-center gap-2">
                   <span>✨</span> Upgrade Opportunity
                 </h2>
                 <p className="text-indigo-100 text-sm mt-1">
                   Requested category <b>{upgradeProposal.originalCategory}</b> is fully booked.
                 </p>
              </div>
              <div className="p-6 space-y-4">
                 <div className="bg-indigo-50 border border-indigo-100 rounded-lg p-4">
                    <p className="text-xs text-indigo-600 font-bold uppercase tracking-wide">Suggested Upgrade</p>
                    <div className="flex justify-between items-end mt-1">
                       <div>
                         <p className="text-lg font-bold text-gray-800">{upgradeProposal.targetRoom.category}</p>
                         <p className="text-sm text-gray-600">Room {upgradeProposal.targetRoom.number}</p>
                       </div>
                       <div className="text-right">
                          <p className="text-xs text-gray-500">Rate Difference</p>
                          <p className="font-bold text-green-600">+{formatCurrency(upgradeProposal.priceDiff)}/night</p>
                       </div>
                    </div>
                 </div>

                 <div className="space-y-2">
                    <p className="text-sm font-medium text-gray-700">Room Features:</p>
                    <div className="flex flex-wrap gap-2">
                       {upgradeProposal.targetRoom.features.slice(0, 4).map(f => (
                          <span key={f} className="text-xs bg-gray-100 px-2 py-1 rounded text-gray-600">{f}</span>
                       ))}
                    </div>
                 </div>

                 <div className="border-t border-gray-100 pt-4 mt-2">
                    <label className="flex items-center gap-2 mb-4 cursor-pointer">
                        <input type="checkbox" className="rounded text-indigo-600 focus:ring-indigo-500" />
                        <span className="text-sm text-gray-600">Apply courtesy rate (Charge as {upgradeProposal.originalCategory})</span>
                    </label>

                    <div className="flex gap-3">
                       <button onClick={() => setUpgradeProposal(null)} className="flex-1 py-2 text-gray-600 hover:bg-gray-50 rounded-lg border border-gray-200">
                          Decline
                       </button>
                       <button 
                         onClick={confirmUpgrade}
                         className="flex-1 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 shadow-md flex justify-center items-center gap-2"
                       >
                         {user?.role === 'RECEPTIONIST' ? 'Request Approval' : 'Approve Upgrade'}
                       </button>
                    </div>
                    {user?.role === 'RECEPTIONIST' && (
                       <p className="text-xs text-center text-gray-400 mt-2">Manager override required</p>
                    )}
                 </div>
              </div>
           </div>
        </div>
      )}

    </div>
  );
};

const getStatusColor = (status: RoomStatus) => {
  switch (status) {
    case RoomStatus.AVAILABLE: return 'bg-green-500';
    case RoomStatus.OCCUPIED: return 'bg-red-500';
    case RoomStatus.CLEANING: return 'bg-yellow-400';
    case RoomStatus.MAINTENANCE: return 'bg-gray-500';
  }
};

const getStatusBadgeColor = (status: RoomStatus) => {
  switch (status) {
    case RoomStatus.AVAILABLE: return 'bg-green-100 text-green-700';
    case RoomStatus.OCCUPIED: return 'bg-red-100 text-red-700';
    case RoomStatus.CLEANING: return 'bg-yellow-100 text-yellow-700';
    case RoomStatus.MAINTENANCE: return 'bg-gray-100 text-gray-700';
  }
};

export default Rooms;
