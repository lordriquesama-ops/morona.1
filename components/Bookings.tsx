
import React, { useState, useMemo, useEffect } from 'react';
import { useData } from '../context/DataContext';
import { Booking, BookingStatus, RoomCategory, PaymentMethod, PaymentStatus, UserRole } from '../types';
import { useAuth } from '../context/AuthContext';
import { validateID, getTodayStr, getNextDayStr } from '../utils';

const Bookings: React.FC = () => {
  const { 
    bookings, 
    checkInGuest, 
    checkOutGuest, 
    createBooking, 
    cancelBooking, 
    updateBooking, 
    addServiceCharges, 
    getAvailableRoomsForRange, 
    rooms, 
    services, 
    formatCurrency, 
    uploadBookingReceipt, 
    receiptInfo 
  } = useData();
  const { user } = useAuth();
  const [filter, setFilter] = useState<'ACTIVE' | 'ARRIVALS' | 'DEPARTURES' | 'HISTORY'>('ACTIVE');
  
  // Modals State
  const [showNewBookingModal, setShowNewBookingModal] = useState(false);
  const [showEditBookingModal, setShowEditBookingModal] = useState<Booking | null>(null);
  const [showCheckInModal, setShowCheckInModal] = useState<Booking | null>(null);
  const [showServiceModal, setShowServiceModal] = useState<string | null>(null); // holds booking ID
  const [showInvoiceModal, setShowInvoiceModal] = useState<string | null>(null); // holds booking ID
  const [isUploading, setIsUploading] = useState(false);
  
  // New Booking Form State
  const [newGuestName, setNewGuestName] = useState('');
  const [newGuestEmail, setNewGuestEmail] = useState(''); 
  const [newGuestPhone, setNewGuestPhone] = useState(''); 
  const [newRoomCat, setNewRoomCat] = useState<RoomCategory>(RoomCategory.STANDARD);
  const [newRoomId, setNewRoomId] = useState(''); 
  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');
  const [newIdType, setNewIdType] = useState('Passport');
  const [newIdNumber, setNewIdNumber] = useState('');

  // Check In Form State
  const [checkInRoomId, setCheckInRoomId] = useState('');
  const [checkInIdType, setCheckInIdType] = useState('Passport');
  const [checkInIdNumber, setCheckInIdNumber] = useState('');
  // Payment Form State
  const [checkInPaymentMethod, setCheckInPaymentMethod] = useState<PaymentMethod>(PaymentMethod.CASH);
  const [checkInAmountPaid, setCheckInAmountPaid] = useState<number>(0);

  // Edit Form State (Mirrors New Booking but initialized with existing data)
  const [editGuestName, setEditGuestName] = useState('');
  const [editGuestEmail, setEditGuestEmail] = useState('');
  const [editGuestPhone, setEditGuestPhone] = useState('');
  const [editRoomCat, setEditRoomCat] = useState<RoomCategory>(RoomCategory.STANDARD);
  const [editCheckIn, setEditCheckIn] = useState('');
  const [editCheckOut, setEditCheckOut] = useState('');

  // Service Form State
  const [serviceCart, setServiceCart] = useState<Record<string, number>>({});

  const todayStr = getTodayStr();

  // Validation States
  const newIdError = useMemo(() => validateID(newIdType, newIdNumber, false), [newIdType, newIdNumber]);
  const checkInIdError = useMemo(() => validateID(checkInIdType, checkInIdNumber, true), [checkInIdType, checkInIdNumber]);

  const filteredBookings = useMemo(() => {
    let result = bookings;
    
    // Filter Logic
    if (filter === 'ACTIVE') {
        result = bookings.filter(b => b.status === BookingStatus.CONFIRMED || b.status === BookingStatus.CHECKED_IN);
    } else if (filter === 'ARRIVALS') {
        result = bookings.filter(b => b.checkInDate === todayStr && b.status === BookingStatus.CONFIRMED);
    } else if (filter === 'DEPARTURES') {
        result = bookings.filter(b => b.checkOutDate === todayStr && b.status === BookingStatus.CHECKED_IN);
    } else if (filter === 'HISTORY') {
        result = bookings.filter(b => b.status === BookingStatus.CHECKED_OUT || b.status === BookingStatus.CANCELLED || b.status === BookingStatus.NO_SHOW);
    }

    // Sort by Check-In Date (Newest First)
    return result.sort((a, b) => new Date(b.checkInDate).getTime() - new Date(a.checkInDate).getTime());
  }, [bookings, filter, todayStr]);

  // Helper to get friendly room number
  const getRoomNumber = (id: string | null) => {
    if (!id) return 'Unassigned';
    const r = rooms.find(room => room.id === id);
    return r ? r.number : id;
  };

  // Calculate available rooms for New Booking Modal
  const availableRoomsForNewBooking = useMemo(() => {
    if (!checkIn || !checkOut || checkIn >= checkOut) return [];
    return getAvailableRoomsForRange(newRoomCat, checkIn, checkOut);
  }, [newRoomCat, checkIn, checkOut, getAvailableRoomsForRange]);

  // Calculate estimated price for New Booking Modal
  const estimatedTotal = useMemo(() => {
    if (!checkIn || !checkOut || checkIn >= checkOut) return null;
    
    // Find representative room to get price
    const categoryRoom = rooms.find(r => r.category === newRoomCat);
    const pricePerNight = categoryRoom ? categoryRoom.pricePerNight : 0;

    const start = new Date(checkIn);
    const end = new Date(checkOut);
    const diffTime = Math.abs(end.getTime() - start.getTime());
    const nights = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
    
    return {
        nights,
        pricePerNight,
        total: nights * pricePerNight
    };
  }, [newRoomCat, checkIn, checkOut, rooms]);

  useEffect(() => {
    setNewRoomId('');
  }, [checkIn, checkOut, newRoomCat]);

  useEffect(() => {
    if (!showServiceModal) setServiceCart({});
  }, [showServiceModal]);

  // Initialize Edit Form when modal opens
  useEffect(() => {
    if (showEditBookingModal) {
      setEditGuestName(showEditBookingModal.guestName);
      setEditRoomCat(showEditBookingModal.roomCategory);
      setEditCheckIn(showEditBookingModal.checkInDate);
      setEditCheckOut(showEditBookingModal.checkOutDate);
    }
  }, [showEditBookingModal]);

  const resetNewBookingForm = () => {
    setNewGuestName('');
    setNewGuestEmail('');
    setNewGuestPhone('');
    setCheckIn('');
    setCheckOut('');
    setNewIdType('Passport');
    setNewIdNumber('');
    setNewRoomId('');
    setNewRoomCat(RoomCategory.STANDARD);
    setShowNewBookingModal(false);
  };

  const handleCreateBooking = async (e: React.FormEvent) => {
    e.preventDefault();

    if (newIdError) return; // Block submit if ID is invalid

    const success = await createBooking({
      guestName: newGuestName,
      guestEmail: newGuestEmail, 
      guestPhone: newGuestPhone,
      guestId: 'temp-' + Date.now(), 
      roomCategory: newRoomCat,
      roomId: newRoomId || null, 
      checkInDate: checkIn,
      checkOutDate: checkOut,
      identityType: newIdType,
      identityNumber: newIdNumber
    });

    if (success) {
      resetNewBookingForm();
    }
  };

  const handleUpdateBooking = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!showEditBookingModal) return;

      const success = await updateBooking(showEditBookingModal.id, {
          guestName: editGuestName,
          roomCategory: editRoomCat,
          checkInDate: editCheckIn,
          checkOutDate: editCheckOut,
      });

      if (success) {
          setShowEditBookingModal(null);
      }
  };

  const handleCancelBooking = async (booking: Booking) => {
      if (window.confirm(`Are you sure you want to cancel the booking for ${booking.guestName}?`)) {
          await cancelBooking(booking.id);
      }
  };

  const availableRoomsForCheckIn = useMemo(() => {
    if (!showCheckInModal) return [];
    const rooms = getAvailableRoomsForRange(
        showCheckInModal.roomCategory, 
        showCheckInModal.checkInDate, 
        showCheckInModal.checkOutDate,
        showCheckInModal.id 
    );
    return rooms;
  }, [showCheckInModal, getAvailableRoomsForRange]);

  const handleOpenCheckIn = (booking: Booking) => {
      // Allow early check-in. The checkInGuest function in context/backend handles validation,
      // but UI should warn if dates seem off.
      if (booking.checkInDate > todayStr) {
          if (!window.confirm(`This booking is for ${booking.checkInDate} (Future). Do you want to check them in early today?`)) {
              return;
          }
      }
      setShowCheckInModal(booking);
      setCheckInRoomId(booking.roomId || '');
      setCheckInIdType(booking.identityType || 'Passport');
      setCheckInIdNumber(booking.identityNumber || '');
      setCheckInPaymentMethod(PaymentMethod.CASH);
      setCheckInAmountPaid(booking.totalAmount);
  };

  const submitCheckIn = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!showCheckInModal) return;
      if (!checkInRoomId) {
          alert("Please select a room.");
          return;
      }
      
      if (checkInIdError) return;

      await checkInGuest(
        showCheckInModal.id, 
        checkInRoomId, 
        { type: checkInIdType, number: checkInIdNumber },
        { method: checkInPaymentMethod, amount: checkInAmountPaid }
      );
      setShowCheckInModal(null);
  };

  const updateServiceCart = (serviceName: string, delta: number) => {
    setServiceCart(prev => {
        const currentQty = prev[serviceName] || 0;
        const newQty = currentQty + delta;
        
        if (newQty <= 0) {
            const { [serviceName]: _, ...rest } = prev;
            return rest;
        }
        return { ...prev, [serviceName]: newQty };
    });
  };

  const handleConfirmServices = async () => {
    if (!showServiceModal) return;
    
    // Prepare items array
    const items = Object.entries(serviceCart).map(([name, qty]) => {
        const catalogItem = services.find(s => s.name === name);
        return {
            serviceName: name,
            amount: catalogItem ? catalogItem.price : 0,
            quantity: qty
        };
    });

    if (items.length > 0) {
        await addServiceCharges(showServiceModal, items);
    }
    setShowServiceModal(null);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleUploadReceipt = async (bookingId: string) => {
    setIsUploading(true);
    await uploadBookingReceipt(bookingId);
    setIsUploading(false);
  };

  const renderInvoice = () => {
    if (!showInvoiceModal) return null;
    const booking = bookings.find(b => b.id === showInvoiceModal);
    if (!booking) return null;

    const nights = Math.ceil((new Date(booking.checkOutDate).getTime() - new Date(booking.checkInDate).getTime()) / (1000 * 60 * 60 * 24)) || 1;
    const roomTotal = booking.totalAmount;
    const serviceTotal = booking.charges.reduce((acc: number, curr) => acc + curr.amount, 0);
    const subtotal = roomTotal + serviceTotal;
    const tax = subtotal * 0.10; 
    const total = subtotal + tax;
    
    const amountPaid = booking.amountPaid || 0;
    const balanceDue = total - amountPaid;

    // Format the current date and time
    const now = new Date();
    const formattedDate = now.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
    const formattedTime = now.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 overflow-y-auto print:p-0 print:overflow-visible print:bg-white print:block">
            <div id="printable-receipt" className="bg-white rounded-xl shadow-xl max-w-lg w-full p-8 animate-fade-in print:shadow-none print:w-full print:max-w-none print:p-0">
                <div className="text-center border-b-2 border-dashed border-gray-300 pb-4 mb-4 print:mb-2 print:pb-2">
                    <h1 className="text-xl font-bold text-black uppercase tracking-wider print:text-lg">
                      {receiptInfo?.hotelName || 'Mirona Ma Hotel'}
                    </h1>
                    {receiptInfo?.address && (
                      <p className="text-xs text-gray-600 print:text-black">{receiptInfo.address}</p>
                    )}
                    {receiptInfo?.phone && (
                      <p className="text-xs text-gray-600 print:text-black">{receiptInfo.phone}</p>
                    )}
                    {receiptInfo?.email && (
                      <p className="text-xs text-gray-600 print:text-black">{receiptInfo.email}</p>
                    )}
                    {receiptInfo?.website && (
                      <p className="text-xs text-gray-600 print:text-black">{receiptInfo.website}</p>
                    )}
                    <p className="text-xs mt-2 font-mono">Inv: {booking.id.toUpperCase()}</p>
                    <p className="text-xs font-mono">{formattedDate} at {formattedTime}</p>
                </div>

                <div className="mb-4 text-sm font-mono print:mb-2">
                    <div className="flex justify-between">
                      <span className="text-gray-500 print:text-black">Guest:</span>
                      <span className="font-bold text-black text-right break-words max-w-[60%]">{booking.guestName}</span>
                    </div>
                    <div className="flex justify-between mt-1">
                      <span className="text-gray-500 print:text-black">Room:</span>
                      <span className="text-black">{getRoomNumber(booking.roomId)}</span>
                    </div>
                    <div className="flex justify-between mt-1">
                      <span className="text-gray-500 print:text-black">In:</span>
                      <span className="text-black">{booking.checkInDate}</span>
                    </div>
                    <div className="flex justify-between mt-1">
                      <span className="text-gray-500 print:text-black">Out:</span>
                      <span className="text-black">{booking.checkOutDate}</span>
                    </div>
                </div>

                <div className="border-t-2 border-dashed border-gray-300 my-4 print:my-2"></div>

                <table className="w-full text-sm font-mono mb-4 print:mb-2 table-fixed">
                    <thead>
                        <tr>
                            <th className="text-left py-1 text-xs uppercase text-gray-500 print:text-black w-[70%]">Item</th>
                            <th className="text-right py-1 text-xs uppercase text-gray-500 print:text-black w-[30%]">Amt</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td className="py-1 text-black break-words pr-2">
                                {booking.roomCategory} ({nights}N)
                            </td>
                            <td className="py-1 text-right text-black align-top">{formatCurrency(roomTotal)}</td>
                        </tr>
                        {booking.charges.map(charge => (
                            <tr key={charge.id}>
                                <td className="py-1 text-gray-600 print:text-black break-words pr-2">{charge.serviceName}</td>
                                <td className="py-1 text-right text-gray-600 print:text-black align-top">{formatCurrency(charge.amount)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                <div className="border-t-2 border-dashed border-gray-300 my-4 print:my-2"></div>

                <div className="font-mono text-sm space-y-1">
                    <div className="flex justify-between">
                        <span className="text-gray-600 print:text-black">Subtotal</span>
                        <span className="text-black">{formatCurrency(subtotal)}</span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-gray-600 print:text-black">Tax (10%)</span>
                        <span className="text-black">{formatCurrency(tax)}</span>
                    </div>
                    <div className="flex justify-between font-bold text-lg mt-2">
                        <span className="text-black">TOTAL</span>
                        <span className="text-black">{formatCurrency(total)}</span>
                    </div>
                    <div className="flex justify-between mt-2 text-xs">
                        <span className="text-gray-600 print:text-black">Paid ({booking.paymentMethod?.replace('_', ' ')})</span>
                        <span className="text-black">-{formatCurrency(amountPaid)}</span>
                    </div>
                    <div className="flex justify-between font-bold border-t border-gray-300 pt-2 mt-2">
                        <span className="text-black">BALANCE</span>
                        <span className="text-black">{formatCurrency(balanceDue)}</span>
                    </div>
                </div>

                <div className="signature-section hidden print:block mt-8 pt-4">
                     <p className="text-xs text-center mb-8">Guest Signature:</p>
                     <div className="border-b border-black w-3/4 mx-auto"></div>
                     <p className="text-center text-[10px] mt-4 font-bold">THANK YOU FOR YOUR VISIT!</p>
                     <p className="text-center text-[10px]">www.mironamahotel.com</p>
                </div>

                <div className="print:hidden mt-8 space-y-2">
                   {/* Actions Row */}
                   <div className="flex gap-3">
                      <button onClick={() => setShowInvoiceModal(null)} className="flex-1 py-2 text-gray-600 hover:bg-gray-50 rounded-lg">Close</button>
                      <button onClick={handlePrint} className="flex-1 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 shadow-sm flex items-center justify-center gap-2">
                        <span>🖨️</span> Print POS
                      </button>
                   </div>
                   
                   {/* Cloud / Digital Actions */}
                   <div className="flex justify-center border-t border-gray-100 pt-3">
                       {booking.receiptUrl ? (
                           <a 
                             href={booking.receiptUrl} 
                             target="_blank" 
                             rel="noopener noreferrer"
                             className="text-sm text-indigo-600 hover:text-indigo-800 flex items-center gap-1 font-medium"
                           >
                              <span>☁️</span> View Cloud Receipt
                           </a>
                       ) : (
                           <button 
                             onClick={() => handleUploadReceipt(booking.id)}
                             disabled={isUploading}
                             className="text-sm text-gray-500 hover:text-gray-800 flex items-center gap-1 transition-colors disabled:opacity-50"
                           >
                             {isUploading ? (
                                <><span>⏳</span> Uploading to Cloud...</>
                             ) : (
                                <><span>☁️</span> Save to Cloud</>
                             )}
                           </button>
                       )}
                   </div>
                </div>
            </div>
        </div>
    );
  };

  // Check if the pre-assigned room is actually in the available list for check-in
  const isPreAssignedAvailable = useMemo(() => {
    if (!showCheckInModal || !showCheckInModal.roomId) return true;
    return availableRoomsForCheckIn.some(r => r.id === showCheckInModal.roomId);
  }, [showCheckInModal, availableRoomsForCheckIn]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h1 className="text-2xl font-bold text-gray-800">Reservations</h1>
        <button 
          onClick={() => setShowNewBookingModal(true)}
          className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition shadow-sm flex items-center gap-2"
        >
          <span>+</span> New Booking
        </button>
      </div>

      <div className="flex gap-2 border-b border-gray-200 pb-1 overflow-x-auto">
        {(['ACTIVE', 'ARRIVALS', 'DEPARTURES', 'HISTORY'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setFilter(tab)}
            className={`px-4 py-2 text-sm font-medium rounded-t-lg transition-colors whitespace-nowrap ${
              filter === tab 
                ? 'bg-indigo-50 text-indigo-700 border-b-2 border-indigo-600' 
                : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
            }`}
          >
            {tab === 'ACTIVE' ? 'Active Bookings' : 
             tab === 'ARRIVALS' ? "Today's Arrivals" : 
             tab === 'DEPARTURES' ? "Today's Departures" : 'History / Archives'}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-gray-600 border-b border-gray-100">
              <tr>
                <th className="px-6 py-4 font-semibold">Guest</th>
                <th className="px-6 py-4 font-semibold">Room</th>
                <th className="px-6 py-4 font-semibold">Status</th>
                <th className="px-6 py-4 font-semibold">Payment</th>
                <th className="px-6 py-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredBookings.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-gray-400">
                    No bookings found.
                  </td>
                </tr>
              ) : (
                filteredBookings.map(booking => (
                  <tr key={booking.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="font-medium text-gray-900">{booking.guestName}</div>
                      <div className="text-xs text-gray-500">{booking.checkInDate} - {booking.checkOutDate}</div>
                      <div className="text-[10px] text-gray-400 font-mono mt-0.5">#{booking.id}</div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="font-medium text-gray-700">
                         {getRoomNumber(booking.roomId)}
                      </span>
                      <div className="text-xs text-gray-400">{booking.roomCategory}</div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 rounded-full text-xs font-semibold
                        ${booking.status === BookingStatus.CONFIRMED ? 'bg-blue-100 text-blue-700' :
                          booking.status === BookingStatus.CHECKED_IN ? 'bg-green-100 text-green-700' :
                          booking.status === BookingStatus.CHECKED_OUT ? 'bg-gray-100 text-gray-600' :
                          booking.status === BookingStatus.CANCELLED ? 'bg-red-100 text-red-600' : 'bg-yellow-100 text-yellow-700'
                        }
                      `}>
                        {booking.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                             <div className={`text-xs font-bold px-2 py-0.5 rounded border 
                                ${booking.paymentStatus === PaymentStatus.PAID ? 'bg-green-50 text-green-700 border-green-200' : 
                                  booking.paymentStatus === PaymentStatus.PARTIAL ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-gray-50 text-gray-600 border-gray-200'}`}>
                                {booking.paymentStatus}
                             </div>
                             {booking.paymentStatus !== PaymentStatus.PAID && (
                                 <span className="text-xs text-gray-400">Due: {formatCurrency(booking.totalAmount - booking.amountPaid)}</span>
                             )}
                        </div>
                        {booking.receiptUrl && (
                             <a href={booking.receiptUrl} target="_blank" rel="noreferrer" className="text-[10px] flex items-center gap-1 text-indigo-500 mt-1 hover:underline">
                                 <span>📎</span> Receipt
                             </a>
                        )}
                    </td>
                    <td className="px-6 py-4 text-right space-x-2 whitespace-nowrap">
                      {booking.status === BookingStatus.CONFIRMED && (
                        <button 
                          onClick={() => handleOpenCheckIn(booking)}
                          className="text-green-600 hover:text-green-800 font-medium text-xs border border-green-200 bg-green-50 px-2 py-1 rounded transition-colors"
                        >
                          Check In
                        </button>
                      )}
                      
                      {booking.status === BookingStatus.CHECKED_IN && (
                        <button 
                          onClick={() => {
                            if(window.confirm(`Check out ${booking.guestName}?`)) checkOutGuest(booking.id);
                          }}
                          className="text-blue-600 hover:text-blue-800 font-medium text-xs border border-blue-200 bg-blue-50 px-2 py-1 rounded transition-colors"
                        >
                          Check Out
                        </button>
                      )}

                      {/* Invoice Icon - Visible to everyone */}
                      <button 
                        onClick={() => setShowInvoiceModal(booking.id)}
                        className="text-gray-400 hover:text-indigo-600 p-1 transition-colors"
                        title="View Receipt"
                      >
                        🧾
                      </button>
                      
                      {/* Add Services - Visible to everyone (Receptionists need this) */}
                      {booking.status === BookingStatus.CHECKED_IN && (
                          <button 
                            onClick={() => {
                                setShowServiceModal(booking.id);
                                setServiceCart({});
                            }}
                            className="text-gray-400 hover:text-orange-500 p-1 transition-colors"
                            title="Add Service Charge"
                          >
                            🍽️
                          </button>
                      )}

                      {/* Restricted Actions: Edit / Cancel (Hidden for Receptionist) */}
                      {user?.role !== UserRole.RECEPTIONIST && (
                        <>
                            <button 
                                onClick={() => {
                                    setEditGuestName(booking.guestName);
                                    setEditRoomCat(booking.roomCategory);
                                    setEditCheckIn(booking.checkInDate);
                                    setEditCheckOut(booking.checkOutDate);
                                    setShowEditBookingModal(booking);
                                }}
                                className="text-gray-400 hover:text-indigo-600 p-1 transition-colors"
                                title="Edit Booking"
                            >
                                ✏️
                            </button>

                            {(booking.status === BookingStatus.CONFIRMED || booking.status === BookingStatus.CHECKED_IN) && (
                                <button 
                                    onClick={() => handleCancelBooking(booking)}
                                    className="text-gray-400 hover:text-red-600 p-1 transition-colors"
                                    title="Cancel Booking"
                                >
                                    ❌
                                </button>
                            )}
                        </>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* New Booking Modal */}
      {showNewBookingModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full p-6 animate-fade-in max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-bold text-gray-800">New Reservation</h3>
                <button onClick={resetNewBookingForm} className="text-gray-400 hover:text-gray-600">✕</button>
            </div>
            
            <form onSubmit={handleCreateBooking} className="space-y-4">
              {/* Guest Details */}
              <div className="space-y-4 border-b border-gray-100 pb-4">
                  <h4 className="text-sm font-semibold text-gray-500 uppercase tracking-wider">Guest Information</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                        <input 
                          type="text" required autoFocus
                          value={newGuestName} onChange={e => setNewGuestName(e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                          placeholder="e.g. John Doe"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                        <input 
                          type="email" 
                          value={newGuestEmail} onChange={e => setNewGuestEmail(e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                          placeholder="john@example.com"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                        <input 
                          type="tel" 
                          value={newGuestPhone} onChange={e => setNewGuestPhone(e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                          placeholder="+1 234 567 890"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">ID Type</label>
                        <select value={newIdType} onChange={e => setNewIdType(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none">
                            <option value="Passport">Passport</option>
                            <option value="National ID">National ID</option>
                            <option value="Driver License">Driver License</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">ID Number</label>
                        <input 
                          type="text" 
                          value={newIdNumber} 
                          onChange={e => setNewIdNumber(e.target.value)} 
                          className={`w-full px-3 py-2 border rounded-lg outline-none ${newIdNumber && newIdError ? 'border-red-500 ring-1 ring-red-500' : 'border-gray-300'}`}
                          placeholder={newIdType === 'Passport' ? 'A1234567' : ''}
                        />
                         {newIdNumber && newIdError && (
                            <p className="text-[10px] text-red-500 mt-1">{newIdError}</p>
                         )}
                      </div>
                  </div>
              </div>

              {/* Booking Details */}
              <div className="space-y-4">
                  <h4 className="text-sm font-semibold text-gray-500 uppercase tracking-wider">Stay Details</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Check In</label>
                      <input 
                        type="date" required 
                        min={todayStr}
                        value={checkIn} onChange={e => setCheckIn(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none" 
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Check Out</label>
                      <input 
                        type="date" required 
                        min={checkIn ? getNextDayStr(checkIn) : todayStr}
                        value={checkOut} onChange={e => setCheckOut(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none" 
                      />
                    </div>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Room Category</label>
                    <select 
                      value={newRoomCat} onChange={e => setNewRoomCat(e.target.value as RoomCategory)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                    >
                      {Object.values(RoomCategory).map(cat => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Assign Specific Room (Optional)</label>
                    <select 
                        value={newRoomId} 
                        onChange={e => setNewRoomId(e.target.value)}
                        disabled={!checkIn || !checkOut}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none disabled:bg-gray-50 disabled:text-gray-400"
                    >
                        <option value="">-- Auto Assign at Check In --</option>
                        {availableRoomsForNewBooking.map(room => (
                            <option key={room.id} value={room.id}>
                                Room {room.number} ({room.status === 'AVAILABLE' ? 'Ready' : room.status.toLowerCase()})
                            </option>
                        ))}
                    </select>
                    {(!checkIn || !checkOut) && <p className="text-xs text-gray-400 mt-1">Select dates first to see available rooms</p>}
                  </div>

                  {estimatedTotal && (
                      <div className="bg-indigo-50 p-4 rounded-lg flex justify-between items-center border border-indigo-100">
                          <div>
                              <p className="text-xs text-indigo-600 font-semibold uppercase">Estimated Cost</p>
                              <p className="text-sm text-indigo-800">{estimatedTotal.nights} Night(s) @ {formatCurrency(estimatedTotal.pricePerNight)}</p>
                          </div>
                          <p className="text-2xl font-bold text-indigo-700">{formatCurrency(estimatedTotal.total)}</p>
                      </div>
                  )}
              </div>

              <div className="flex gap-3 pt-4">
                <button type="button" onClick={resetNewBookingForm} className="flex-1 py-2.5 bg-gray-100 text-gray-700 rounded-lg font-medium hover:bg-gray-200 transition">Cancel</button>
                <button type="submit" disabled={!!newIdError && !!newIdNumber} className="flex-1 py-2.5 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 transition shadow-lg shadow-indigo-500/30 disabled:opacity-50 disabled:shadow-none">Confirm Booking</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Check In Modal */}
      {showCheckInModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
              <div className="bg-white rounded-xl shadow-xl max-w-lg w-full p-6 animate-fade-in">
                  <h3 className="text-lg font-bold mb-4">Check In Guest</h3>
                  <form onSubmit={submitCheckIn} className="space-y-4">
                      <div className="bg-gray-50 p-3 rounded-lg text-sm text-gray-700 grid grid-cols-2 gap-2">
                          <div><span className="text-gray-400 text-xs block">Guest</span> <span className="font-semibold">{showCheckInModal.guestName}</span></div>
                          <div><span className="text-gray-400 text-xs block">Category</span> <span className="font-semibold">{showCheckInModal.roomCategory}</span></div>
                          <div><span className="text-gray-400 text-xs block">In</span> {showCheckInModal.checkInDate}</div>
                          <div><span className="text-gray-400 text-xs block">Out</span> {showCheckInModal.checkOutDate}</div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">ID Type</label>
                            <select value={checkInIdType} onChange={e => setCheckInIdType(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none">
                                <option value="Passport">Passport</option>
                                <option value="National ID">National ID</option>
                                <option value="Driver License">Driver License</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">ID Number</label>
                            <input 
                              type="text" 
                              value={checkInIdNumber} 
                              onChange={e => setCheckInIdNumber(e.target.value)} 
                              className={`w-full px-3 py-2 border rounded-lg outline-none ${checkInIdNumber && checkInIdError ? 'border-red-500 ring-1 ring-red-500' : 'border-gray-300'}`}
                            />
                             {checkInIdNumber && checkInIdError && (
                                <p className="text-[10px] text-red-500 mt-1">{checkInIdError}</p>
                             )}
                          </div>
                      </div>

                      <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Assign Room</label>
                          
                          {!isPreAssignedAvailable && showCheckInModal.roomId && (
                             <div className="mb-2 p-2 bg-amber-50 text-amber-700 text-xs rounded border border-amber-200">
                                ⚠️ Pre-assigned Room <b>{getRoomNumber(showCheckInModal.roomId)}</b> is not available (Maintenance/Cleaning/Occupied). Please select another.
                             </div>
                          )}

                          <select 
                            value={checkInRoomId} 
                            onChange={e => setCheckInRoomId(e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                            required
                          >
                              <option value="">-- Select Available Room --</option>
                              {availableRoomsForCheckIn.map(room => (
                                  <option key={room.id} value={room.id}>
                                      Room {room.number}
                                  </option>
                              ))}
                          </select>
                          {availableRoomsForCheckIn.length === 0 && (
                              <p className="text-xs text-red-500 mt-1">No rooms available in this category!</p>
                          )}
                      </div>

                      {/* Payment Section */}
                      <div className="border-t border-gray-100 pt-4 mt-2">
                        <h4 className="text-sm font-bold text-gray-800 mb-3">Payment Confirmation</h4>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-xs font-medium text-gray-500 mb-1">Method</label>
                                <select 
                                    value={checkInPaymentMethod}
                                    onChange={e => setCheckInPaymentMethod(e.target.value as PaymentMethod)}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                                >
                                    {Object.values(PaymentMethod).map(m => (
                                        <option key={m} value={m}>{m.replace('_', ' ')}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-gray-500 mb-1">Amount Paid Now</label>
                                <div className="relative">
                                    <input 
                                        type="number" min="0" step="0.01"
                                        value={checkInAmountPaid}
                                        onChange={e => setCheckInAmountPaid(parseFloat(e.target.value))}
                                        className="w-full pl-3 pr-3 py-2 border border-gray-300 rounded-lg text-sm"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Payment Summary Box */}
                        <div className="mt-4 bg-indigo-50 rounded-lg p-3 border border-indigo-100">
                            <div className="flex justify-between text-xs mb-1">
                                <span className="text-gray-500">Total Booking Cost:</span>
                                <span className="font-bold text-gray-800">{formatCurrency(showCheckInModal.totalAmount)}</span>
                            </div>
                            <div className="flex justify-between text-xs mb-2 pb-2 border-b border-indigo-200">
                                <span className="text-gray-500">Amount Paying:</span>
                                <span className="font-bold text-indigo-700">{formatCurrency(checkInAmountPaid)}</span>
                            </div>
                            <div className="flex justify-between text-sm">
                                <span className="font-medium text-gray-700">Remaining Balance:</span>
                                <span className={`font-bold ${showCheckInModal.totalAmount - checkInAmountPaid > 0 ? 'text-red-500' : 'text-green-600'}`}>
                                    {formatCurrency(showCheckInModal.totalAmount - checkInAmountPaid)}
                                </span>
                            </div>
                        </div>
                      </div>

                      <div className="flex gap-3 pt-2">
                          <button type="button" onClick={() => setShowCheckInModal(null)} className="flex-1 py-2 bg-gray-100 rounded-lg">Cancel</button>
                          <button type="submit" disabled={!checkInRoomId} className="flex-1 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50">Confirm Check In</button>
                      </div>
                  </form>
              </div>
          </div>
      )}

      {/* Edit Booking Modal */}
      {showEditBookingModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
              <div className="bg-white rounded-xl shadow-xl max-w-lg w-full p-6 animate-fade-in">
                  <h3 className="text-lg font-bold mb-4">Edit Reservation</h3>
                  <form onSubmit={handleUpdateBooking} className="space-y-4">
                      <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Guest Name</label>
                          <input 
                              type="text" required
                              value={editGuestName} onChange={e => setEditGuestName(e.target.value)}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                          />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Check In</label>
                          <input 
                            type="date" required 
                            value={editCheckIn} onChange={e => setEditCheckIn(e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg" 
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Check Out</label>
                          <input 
                            type="date" required 
                            min={editCheckIn ? getNextDayStr(editCheckIn) : todayStr}
                            value={editCheckOut} onChange={e => setEditCheckOut(e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg" 
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Room Category</label>
                        <select 
                          value={editRoomCat} onChange={e => setEditRoomCat(e.target.value as RoomCategory)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                        >
                          {Object.values(RoomCategory).map(cat => (
                            <option key={cat} value={cat}>{cat}</option>
                          ))}
                        </select>
                      </div>

                      <div className="flex gap-3 pt-4">
                          <button type="button" onClick={() => setShowEditBookingModal(null)} className="flex-1 py-2 bg-gray-100 rounded-lg">Cancel</button>
                          <button type="submit" className="flex-1 py-2 bg-indigo-600 text-white rounded-lg">Save Changes</button>
                      </div>
                  </form>
              </div>
          </div>
      )}

      {/* Add Service Charge Modal */}
      {showServiceModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
              <div className="bg-white rounded-xl shadow-xl max-w-4xl w-full h-[80vh] flex flex-col md:flex-row overflow-hidden animate-fade-in">
                  
                  {/* Left: Service Catalog */}
                  <div className="flex-1 p-6 overflow-y-auto border-r border-gray-100 bg-gray-50">
                      <div className="flex justify-between items-center mb-4">
                          <h3 className="text-lg font-bold text-gray-800">Service Catalog</h3>
                      </div>
                      
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {services.map(service => {
                              const qty = serviceCart[service.name] || 0;
                              return (
                                <div key={service.name} className={`p-4 rounded-xl border transition-all cursor-pointer ${qty > 0 ? 'bg-white border-indigo-500 ring-1 ring-indigo-500 shadow-md' : 'bg-white border-gray-200 hover:border-indigo-300 shadow-sm'}`} onClick={() => updateServiceCart(service.name, 1)}>
                                    <div className="flex justify-between items-start mb-2">
                                        <h4 className="font-semibold text-gray-800">{service.name}</h4>
                                        <span className="font-bold text-indigo-600">{formatCurrency(service.price)}</span>
                                    </div>
                                    <div className="flex items-center justify-between mt-2">
                                        {qty > 0 ? (
                                            <div className="flex items-center bg-indigo-50 rounded-lg" onClick={(e) => e.stopPropagation()}>
                                                <button onClick={() => updateServiceCart(service.name, -1)} className="w-8 h-8 flex items-center justify-center text-indigo-600 font-bold hover:bg-indigo-100 rounded-l-lg">-</button>
                                                <span className="w-8 text-center text-sm font-semibold">{qty}</span>
                                                <button onClick={() => updateServiceCart(service.name, 1)} className="w-8 h-8 flex items-center justify-center text-indigo-600 font-bold hover:bg-indigo-100 rounded-r-lg">+</button>
                                            </div>
                                        ) : (
                                            <span className="text-xs text-gray-400">Tap to add</span>
                                        )}
                                    </div>
                                </div>
                              );
                          })}
                      </div>
                  </div>

                  {/* Right: Cart & Confirm */}
                  <div className="w-full md:w-1/3 bg-white p-6 flex flex-col">
                      <div className="flex justify-between items-center mb-6">
                          <h3 className="text-lg font-bold text-gray-800">Current Order</h3>
                          <button onClick={() => setShowServiceModal(null)} className="text-gray-400 hover:text-gray-600">✕</button>
                      </div>

                      <div className="flex-1 overflow-y-auto space-y-3 mb-4">
                          {Object.keys(serviceCart).length === 0 ? (
                              <div className="h-full flex flex-col items-center justify-center text-gray-400 opacity-50">
                                  <span className="text-4xl mb-2">🛒</span>
                                  <p>Select items from catalog</p>
                              </div>
                          ) : (
                              Object.entries(serviceCart).map(([name, qty]) => {
                                  const item = services.find(s => s.name === name) || { price: 0 };
                                  const price = item.price;
                                  const quantity = typeof qty === 'number' ? qty : 0;
                                  return (
                                      <div key={name} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg border border-gray-100">
                                          <div>
                                              <p className="font-medium text-sm text-gray-800">{name}</p>
                                              <p className="text-xs text-gray-500">{quantity} x {formatCurrency(price)}</p>
                                          </div>
                                          <div className="text-right">
                                              <p className="font-bold text-gray-800">{formatCurrency(price * quantity)}</p>
                                              <button onClick={() => updateServiceCart(name, -qty)} className="text-xs text-red-400 hover:text-red-600 mt-1">Remove</button>
                                          </div>
                                      </div>
                                  );
                              })
                          )}
                      </div>

                      <div className="border-t border-gray-100 pt-4">
                          <div className="flex justify-between text-lg font-bold mb-4">
                              <span>Total</span>
                              <span>{formatCurrency(Object.entries(serviceCart).reduce((acc, [name, qty]) => {
                                  const item = services.find(s => s.name === name);
                                  const quantity = typeof qty === 'number' ? qty : 0;
                                  return acc + (item ? item.price * quantity : 0);
                              }, 0))}</span>
                          </div>
                          <div className="flex gap-3">
                              <button onClick={() => setShowServiceModal(null)} className="flex-1 py-3 bg-gray-100 text-gray-700 rounded-xl font-medium">Cancel</button>
                              <button 
                                onClick={handleConfirmServices}
                                disabled={Object.keys(serviceCart).length === 0}
                                className="flex-1 py-3 bg-indigo-600 text-white rounded-xl font-bold shadow-lg shadow-indigo-200 disabled:opacity-50 disabled:shadow-none hover:bg-indigo-700 transition"
                              >
                                Charge Room
                              </button>
                          </div>
                      </div>
                  </div>

              </div>
          </div>
      )}

      {/* Invoice Modal */}
      {renderInvoice()}

    </div>
  );
};

export default Bookings;
