import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { Room, Booking, RoomStatus, BookingStatus, RoomCategory, ServiceCharge, Guest, AuditLog, PaymentStatus, PaymentMethod, User, ServiceItem, Expense, ExpenseCategoryItem } from '../types';
import { useAuth } from './AuthContext';
import { getTodayStr } from '../utils';
import { sendConfirmationEmail } from '../services/emailService';
import { fetchExchangeRates } from '../services/currencyService';
import { uploadReceiptToCloud } from '../services/storageService';
import { api } from '../services/api';

export interface ReceiptInfo {
  hotelName: string;
  address: string;
  phone: string;
  email: string;
  website?: string;
  taxInfo?: string;
  footerNote?: string;
  updatedAt?: string;
  updatedBy?: string;
}

interface DataContextType {
  rooms: Room[];
  bookings: Booking[];
  guests: Guest[];
  auditLogs: AuditLog[];
  users: User[];
  services: ServiceItem[];
  expenses: Expense[];
  expenseCategories: ExpenseCategoryItem[];
  
  // Currency
  currency: string;
  setCurrency: (code: string) => void;
  exchangeRates: Record<string, number>;
  formatCurrency: (amount: number) => string;

  refreshData: () => Promise<void>;
  checkInGuest: (bookingId: string, roomId: string, identity: { type: string, number: string }, payment: { method: PaymentMethod, amount: number }) => Promise<void>;
  checkOutGuest: (bookingId: string) => Promise<void>;
  createBooking: (newBooking: Omit<Booking, 'id' | 'status' | 'totalAmount' | 'charges' | 'paymentStatus' | 'amountPaid'> & { roomId?: string | null, guestEmail?: string, guestPhone?: string }) => Promise<boolean>;
  cancelBooking: (bookingId: string) => Promise<void>;
  updateBooking: (bookingId: string, updates: Partial<Booking>) => Promise<boolean>;
  addServiceCharge: (bookingId: string, serviceName: string, amount: number) => Promise<void>;
  addServiceCharges: (bookingId: string, items: { serviceName: string, amount: number, quantity: number }[]) => Promise<void>;
  getAvailableRooms: (category: RoomCategory) => Room[];
  getAvailableRoomsForRange: (category: RoomCategory, checkIn: string, checkOut: string, excludeBookingId?: string) => Room[];
  updateRoomStatus: (roomId: string, status: RoomStatus) => Promise<void>;
  isRoomAvailable: (roomId: string, checkIn: string, checkOut: string, excludeBookingId?: string) => boolean;
  
  // Admin Operations
  addUser: (user: User) => Promise<void>;
  updateUser: (user: User) => Promise<void>;
  deleteUser: (userId: string) => Promise<void>;
  addServiceItem: (item: ServiceItem) => Promise<void>;
  updateServiceItem: (item: ServiceItem) => Promise<void>;
  deleteServiceItem: (id: string) => Promise<void>;
  updateCategoryPrice: (category: RoomCategory, price: number) => Promise<void>;
  
  // Expense Operations
  addExpense: (expense: Omit<Expense, 'id' | 'recordedBy'>) => Promise<void>;
  updateExpense: (expense: Expense) => Promise<void>;
  deleteExpense: (id: string) => Promise<void>;
  addExpenseCategory: (name: string) => Promise<void>;
  updateExpenseCategory: (id: string, name: string) => Promise<void>;
  deleteExpenseCategory: (id: string) => Promise<void>;

  // Receipt Information
  receiptInfo: ReceiptInfo | null;
  updateReceiptInfo: (info: Partial<ReceiptInfo>) => Promise<void>;
  
  // Cloud Operations
  uploadBookingReceipt: (bookingId: string) => Promise<boolean>;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export const DataProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [rooms, setRooms] = useState<Room[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [guests, setGuests] = useState<Guest[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [expenseCategories, setExpenseCategories] = useState<ExpenseCategoryItem[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(true);
  
  // Receipt Information State
  const [receiptInfo, setReceiptInfo] = useState<ReceiptInfo | null>(null);
  
  // Currency State - UGX as default
  const [currency, setCurrency] = useState<string>(() => {
    return localStorage.getItem('mironama_currency') || 'UGX';
  });
  const [exchangeRates, setExchangeRates] = useState<Record<string, number>>({ USD: 1, UGX: 3750 });

  const CHANNEL_NAME = 'mironama_sync_channel';
  
  // --- INITIALIZATION ---

  const refreshData = async () => {
    try {
      const [r, b, g, u, s, e, ec, l] = await Promise.all([
        api.rooms.list(),
        api.bookings.list(),
        api.guests.list(),
        api.users.list(),
        api.services.list(),
        api.expenses.list(),
        api.expenseCategories.list(),
        api.logs.list()
      ]);

      setRooms(r);
      setBookings(b);
      setGuests(g);
      setUsers(u);
      setServices(s);
      setExpenses(e);
      setExpenseCategories(ec);
      setAuditLogs(l);
      setIsLoadingData(false);
    } catch (error) {
      console.error("Failed to load data", error);
    }
  };

  useEffect(() => {
    const loadInitialData = async () => {
      await refreshData();
      // Load receipt info if exists in local storage
      const savedReceiptInfo = localStorage.getItem('mironama_receipt_info');
      if (savedReceiptInfo) {
        try {
          setReceiptInfo(JSON.parse(savedReceiptInfo));
        } catch (e) {
          console.error('Failed to parse receipt info:', e);
        }
      } else {
        // Set default receipt info
        const defaultInfo: ReceiptInfo = {
          hotelName: 'Mirona Hotel',
          address: 'Kampala, Uganda',
          phone: '+256 700 123456',
          email: 'info@mironahotel.com',
          website: 'https://mironahotel.com',
          taxInfo: 'VAT No: 123456789',
          footerNote: 'Thank you for staying with us! We hope to see you again soon.',
          updatedAt: new Date().toISOString(),
          updatedBy: 'system'
        };
        setReceiptInfo(defaultInfo);
        localStorage.setItem('mironama_receipt_info', JSON.stringify(defaultInfo));
      }
    };
    
    loadInitialData();
    
    // Fetch Exchange Rates
    fetchExchangeRates().then(rates => setExchangeRates(rates));

    // Setup Sync Listener
    const channel = new BroadcastChannel(CHANNEL_NAME);
    channel.onmessage = (event) => {
      if (event.data === 'DATA_UPDATED') {
        console.log('🔄 Remote update detected, refreshing...');
        refreshData();
      }
    };

    return () => channel.close();
  }, []);

  useEffect(() => {
    localStorage.setItem('mironama_currency', currency);
  }, [currency]);

  // Helper to broadcast changes
  const broadcastChange = () => {
    const channel = new BroadcastChannel(CHANNEL_NAME);
    channel.postMessage('DATA_UPDATED');
    channel.close();
  };

  // Helper to log actions (Now Async)
  const logAction = async (action: string, details: string) => {
    const newLog: AuditLog = {
      id: Math.random().toString(36).substr(2, 9),
      timestamp: new Date().toISOString(),
      userId: user?.id || 'system',
      userName: user?.name || 'System',
      action,
      details
    };
    await api.logs.add(newLog);
    setAuditLogs(prev => [newLog, ...prev]);
  };

  // --- RECEIPT INFO ---
  const updateReceiptInfo = async (info: Partial<ReceiptInfo>) => {
    const updatedInfo = {
      ...receiptInfo,
      ...info,
      updatedAt: new Date().toISOString(),
      updatedBy: user?.id || 'system'
    } as ReceiptInfo;
    
    // In a real app, you would save this to your backend
    localStorage.setItem('mironama_receipt_info', JSON.stringify(updatedInfo));
    setReceiptInfo(updatedInfo);
  };

  // --- CURRENCY ---
  const formatCurrency = useCallback((amount: number) => {
    const rate = exchangeRates[currency] || 1;
    const converted = amount * rate;
    
    // Special handling for UGX to always show as UGX 50,000 (without decimals)
    if (currency === 'UGX') {
      return `UGX ${Math.round(converted).toLocaleString()}`;
    }
    
    try {
      return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: currency,
        maximumFractionDigits: ['KES', 'RWF', 'TZS', 'JPY'].includes(currency) ? 0 : 2
      }).format(converted);
    } catch (e) {
      return `${currency} ${converted.toFixed(2)}`;
    }
  }, [currency, exchangeRates]);

  // --- ROOM HELPERS ---
  const updateRoomStatus = async (roomId: string, status: RoomStatus) => {
    const room = rooms.find(r => r.id === roomId);
    if (room) {
      const updated = { ...room, status };
      await api.rooms.update(updated);
      setRooms(prev => prev.map(r => r.id === roomId ? updated : r));
      broadcastChange();
    }
  };

  const getAvailableRooms = useCallback((category: RoomCategory) => {
    return rooms.filter(r => r.category === category && r.status === RoomStatus.AVAILABLE);
  }, [rooms]);

  const isRoomAvailable = (roomId: string, checkIn: string, checkOut: string, excludeBookingId?: string) => {
    const room = rooms.find(r => r.id === roomId);
    if (!room) return false;
    
    const todayStr = getTodayStr();
    
    // Strict Status Logic: If booking starts today/past, room MUST be functionally available
    if (checkIn <= todayStr) {
        if (room.status === RoomStatus.CLEANING || room.status === RoomStatus.MAINTENANCE) {
            return false;
        }
    } else {
        // Future booking: Block only if maintenance
        if (room.status === RoomStatus.MAINTENANCE) {
            return false;
        }
    }

    const roomBookings = bookings.filter(b => 
      b.roomId === roomId && 
      b.id !== excludeBookingId &&
      b.status !== BookingStatus.CANCELLED && 
      b.status !== BookingStatus.CHECKED_OUT &&
      b.status !== BookingStatus.NO_SHOW // Also exclude no-shows from blocking
    );
    
    // Check Date Overlap
    return !roomBookings.some(b => checkIn < b.checkOutDate && checkOut > b.checkInDate);
  };

  const getAvailableRoomsForRange = useCallback((category: RoomCategory, checkIn: string, checkOut: string, excludeBookingId?: string) => {
    return rooms.filter(r => {
      if (r.category !== category) return false;
      return isRoomAvailable(r.id, checkIn, checkOut, excludeBookingId);
    });
  }, [rooms, bookings, isRoomAvailable]);

  // --- BOOKING OPERATIONS ---

  const createBooking = async (data: Omit<Booking, 'id' | 'status' | 'totalAmount' | 'charges' | 'paymentStatus' | 'amountPaid'> & { roomId?: string | null, guestEmail?: string, guestPhone?: string }): Promise<boolean> => {
    if (data.checkInDate >= data.checkOutDate) {
        alert("Check-out date must be after check-in date.");
        return false;
    }

    // 1. Global Capacity Check
    const totalRoomsInCat = rooms.filter(r => r.category === data.roomCategory && r.status !== RoomStatus.MAINTENANCE).length;
    const overlappingBookings = bookings.filter(b => 
        b.roomCategory === data.roomCategory &&
        b.status !== BookingStatus.CANCELLED &&
        b.status !== BookingStatus.CHECKED_OUT &&
        b.status !== BookingStatus.NO_SHOW &&
        (data.checkInDate < b.checkOutDate && data.checkOutDate > b.checkInDate)
    );

    if (totalRoomsInCat - overlappingBookings.length <= 0) {
        alert(`Inventory Full: No ${data.roomCategory} rooms are available for these dates.`);
        return false;
    }

    // 2. Specific Room Check
    if (data.roomId) {
        if (!isRoomAvailable(data.roomId, data.checkInDate, data.checkOutDate)) {
             alert("The specific room selected is unavailable.");
             return false;
        }
    }

    // 3. Prepare Data
    const nights = Math.max(1, Math.ceil((new Date(data.checkOutDate).getTime() - new Date(data.checkInDate).getTime()) / (1000 * 60 * 60 * 24)));
    const basePrice = rooms.find(r => r.category === data.roomCategory)?.pricePerNight || 100;

    let guestId = data.guestId;
    if (guestId.startsWith('temp-')) {
         const newGuest: Guest = {
             id: guestId,
             fullName: data.guestName,
             email: data.guestEmail || '',
             phone: data.guestPhone || '',
             totalStays: 0,
             lastStayDate: '',
             vipStatus: false
         };
         await api.guests.create(newGuest);
         setGuests(prev => [...prev, newGuest]);
    }

    const newBooking: Booking = {
      ...data,
      id: Math.random().toString(36).substr(2, 9),
      roomId: data.roomId || null,
      status: BookingStatus.CONFIRMED,
      totalAmount: basePrice * nights,
      charges: [],
      paymentStatus: PaymentStatus.PENDING,
      amountPaid: 0
    };

    await api.bookings.create(newBooking);
    setBookings(prev => [...prev, newBooking]);
    logAction('CREATE_BOOKING', `Booking created for ${data.guestName}. Room Cat: ${data.roomCategory}.`);
    broadcastChange();

    if (data.guestEmail) {
        sendConfirmationEmail(data.guestEmail, newBooking);
    }
    
    return true;
  };

  const cancelBooking = async (bookingId: string) => {
    const booking = bookings.find(b => b.id === bookingId);
    if (!booking) return;

    if (booking.status === BookingStatus.CANCELLED || booking.status === BookingStatus.CHECKED_OUT) {
        return;
    }

    await api.bookings.cancel(bookingId);
    setBookings(prev => prev.map(b => b.id === bookingId ? { ...b, status: BookingStatus.CANCELLED } : b));
    
    // If room was physically occupied, free it
    if (booking.roomId && booking.status === BookingStatus.CHECKED_IN) {
        await updateRoomStatus(booking.roomId, RoomStatus.AVAILABLE);
    }

    logAction('CANCEL_BOOKING', `Booking #${bookingId} for ${booking.guestName} was cancelled.`);
    broadcastChange();
  };

  const updateBooking = async (bookingId: string, updates: Partial<Booking>): Promise<boolean> => {
      const original = bookings.find(b => b.id === bookingId);
      if (!original) return false;

      // Validation Logic for dates/rooms...
      if (updates.checkInDate || updates.checkOutDate || updates.roomCategory || (updates.roomId !== undefined)) {
          const newCheckIn = updates.checkInDate || original.checkInDate;
          const newCheckOut = updates.checkOutDate || original.checkOutDate;
          const newCategory = updates.roomCategory || original.roomCategory;
          const newRoomId = updates.roomId !== undefined ? updates.roomId : original.roomId;

          if (newCheckIn >= newCheckOut) {
              alert("Check-out date must be after check-in date.");
              return false;
          }

          const totalRoomsInCat = rooms.filter(r => r.category === newCategory && r.status !== RoomStatus.MAINTENANCE).length;
          const overlapping = bookings.filter(b => 
            b.id !== bookingId &&
            b.roomCategory === newCategory &&
            b.status !== BookingStatus.CANCELLED &&
            b.status !== BookingStatus.CHECKED_OUT &&
            b.status !== BookingStatus.NO_SHOW &&
            (newCheckIn < b.checkOutDate && newCheckOut > b.checkInDate)
          );

          if (totalRoomsInCat - overlapping.length <= 0) {
              alert(`Inventory Full: No ${newCategory} rooms available for these dates.`);
              return false;
          }

          if (newRoomId) {
              if (!isRoomAvailable(newRoomId, newCheckIn, newCheckOut, bookingId)) {
                  alert("The assigned room is not available for the new dates.");
                  return false;
              }
              const roomObj = rooms.find(r => r.id === newRoomId);
              if (roomObj && roomObj.category !== newCategory) {
                   alert("Assigned room does not match the new category.");
                   return false;
              }
          }
      }

      // Recalculate Total
      let newTotalAmount = original.totalAmount;
      if (updates.checkInDate || updates.checkOutDate || updates.roomCategory) {
          const checkIn = updates.checkInDate || original.checkInDate;
          const checkOut = updates.checkOutDate || original.checkOutDate;
          const category = updates.roomCategory || original.roomCategory;
          
          const nights = Math.max(1, Math.ceil((new Date(checkOut).getTime() - new Date(checkIn).getTime()) / (1000 * 60 * 60 * 24)));
          const basePrice = rooms.find(r => r.category === category)?.pricePerNight || 100;
          newTotalAmount = basePrice * nights;
      }

      const updatedBooking = { ...original, ...updates, totalAmount: newTotalAmount };
      await api.bookings.update(updatedBooking);
      setBookings(prev => prev.map(b => b.id === bookingId ? updatedBooking : b));
      logAction('UPDATE_BOOKING', `Updated booking #${bookingId} for ${updatedBooking.guestName}`);
      broadcastChange();
      return true;
  };

  const checkInGuest = async (
    bookingId: string, 
    roomId: string, 
    identity: { type: string, number: string },
    payment: { method: PaymentMethod, amount: number }
  ) => {
    const booking = bookings.find(b => b.id === bookingId);
    if (!booking) return;

    if (!roomId) { alert("Room required."); return; }
    if (!isRoomAvailable(roomId, booking.checkInDate, booking.checkOutDate, bookingId)) {
        alert("Room unavailable.");
        return;
    }

    let payStatus = PaymentStatus.PENDING;
    if (payment.amount >= booking.totalAmount) payStatus = PaymentStatus.PAID;
    else if (payment.amount > 0) payStatus = PaymentStatus.PARTIAL;

    const updatedBooking = { 
      ...booking, 
      status: BookingStatus.CHECKED_IN, 
      roomId: roomId,
      identityType: identity.type,
      identityNumber: identity.number,
      paymentMethod: payment.method,
      amountPaid: payment.amount,
      paymentStatus: payStatus
    };

    await api.bookings.update(updatedBooking);
    await updateRoomStatus(roomId, RoomStatus.OCCUPIED);
    setBookings(prev => prev.map(b => b.id === bookingId ? updatedBooking : b));
    
    logAction('CHECK_IN', `Guest ${booking.guestName} checked into Room.`);
    broadcastChange();
  };

  const checkOutGuest = async (bookingId: string) => {
    const booking = bookings.find(b => b.id === bookingId);
    if (!booking || !booking.roomId) return;

    const updatedBooking = { ...booking, status: BookingStatus.CHECKED_OUT };
    await api.bookings.update(updatedBooking);
    await updateRoomStatus(booking.roomId, RoomStatus.CLEANING);
    setBookings(prev => prev.map(b => b.id === bookingId ? updatedBooking : b));

    // Update Guest Stats
    const guest = guests.find(g => g.id === booking.guestId);
    if (guest) {
        const updatedGuest = { ...guest, totalStays: guest.totalStays + 1, lastStayDate: getTodayStr() };
        await api.guests.update(updatedGuest);
        setGuests(prev => prev.map(g => g.id === guest.id ? updatedGuest : g));
    }

    logAction('CHECK_OUT', `Guest ${booking.guestName} checked out.`);
    broadcastChange();
  };

  // --- SERVICE CHARGES ---

  const addServiceCharge = async (bookingId: string, serviceName: string, amount: number) => {
      await addServiceCharges(bookingId, [{serviceName, amount, quantity: 1}]);
  };

  const addServiceCharges = async (bookingId: string, items: { serviceName: string, amount: number, quantity: number }[]) => {
      const booking = bookings.find(b => b.id === bookingId);
      if (!booking) return;

      const newCharges: ServiceCharge[] = items.map(item => ({
          id: Math.random().toString(36).substr(2, 9),
          serviceName: `${item.serviceName}${item.quantity > 1 ? ` (x${item.quantity})` : ''}`,
          amount: item.amount * item.quantity,
          date: new Date().toISOString()
      }));

      const updatedBooking = {
          ...booking,
          charges: [...booking.charges, ...newCharges]
      };

      await api.bookings.update(updatedBooking);
      setBookings(prev => prev.map(b => b.id === bookingId ? updatedBooking : b));
      logAction('ADD_SERVICE', `Added ${items.length} services to booking #${bookingId}`);
      broadcastChange();
  };

  // --- ADMIN & EXPENSES ---
  
  const addUser = async (user: User) => {
      const newList = [...users, user];
      await api.users.saveAll(newList);
      setUsers(newList);
      logAction('USER_CREATE', `Created user ${user.name}`);
  };

  const updateUser = async (updatedUser: User) => {
      const newList = users.map(u => u.id === updatedUser.id ? updatedUser : u);
      await api.users.saveAll(newList);
      setUsers(newList);
      logAction('USER_UPDATE', `Updated user ${updatedUser.name}`);
  };

  const deleteUser = async (userId: string) => {
      const newList = users.filter(u => u.id !== userId);
      await api.users.saveAll(newList);
      setUsers(newList);
      logAction('USER_DELETE', `Deleted user`);
  };

  const addServiceItem = async (item: ServiceItem) => {
      const newList = [...services, item];
      await api.services.saveAll(newList);
      setServices(newList);
      logAction('SERVICE_CREATE', `Created service ${item.name}`);
  };

  const updateServiceItem = async (item: ServiceItem) => {
      const newList = services.map(s => s.id === item.id ? item : s);
      await api.services.saveAll(newList);
      setServices(newList);
      logAction('SERVICE_UPDATE', `Updated service ${item.name}`);
  };

  const deleteServiceItem = async (id: string) => {
      const newList = services.filter(s => s.id !== id);
      await api.services.saveAll(newList);
      setServices(newList);
      logAction('SERVICE_DELETE', `Deleted service`);
  };

  const updateCategoryPrice = async (category: RoomCategory, price: number) => {
      await api.rooms.bulkUpdatePrice(category, price);
      // Re-fetch rooms to get updated prices
      const updatedRooms = await api.rooms.list();
      setRooms(updatedRooms);
      broadcastChange();
      logAction('PRICE_UPDATE', `Updated base price for ${category}`);
  };

  const addExpense = async (expense: Omit<Expense, 'id' | 'recordedBy'>) => {
      const newExpense: Expense = {
          ...expense,
          id: Math.random().toString(36).substr(2, 9),
          recordedBy: user?.name || 'Unknown'
      };
      await api.expenses.create(newExpense);
      setExpenses(prev => [newExpense, ...prev]);
      logAction('EXPENSE_ADD', `Added expense: ${expense.category}`);
      broadcastChange();
  };

  const updateExpense = async (expense: Expense) => {
      await api.expenses.update(expense);
      setExpenses(prev => prev.map(e => e.id === expense.id ? expense : e));
      logAction('EXPENSE_UPDATE', `Updated expense: ${expense.description}`);
      broadcastChange();
  };

  const deleteExpense = async (id: string) => {
      await api.expenses.delete(id);
      setExpenses(prev => prev.filter(e => e.id !== id));
      logAction('EXPENSE_DELETE', `Deleted expense`);
      broadcastChange();
  };

  const addExpenseCategory = async (name: string) => {
      const newCat = { id: Math.random().toString(36).substr(2, 9), name };
      const newList = [...expenseCategories, newCat];
      await api.expenseCategories.saveAll(newList);
      setExpenseCategories(newList);
      broadcastChange();
  };

  const updateExpenseCategory = async (id: string, name: string) => {
      const newList = expenseCategories.map(c => c.id === id ? { ...c, name } : c);
      await api.expenseCategories.saveAll(newList);
      setExpenseCategories(newList);
      broadcastChange();
  };

  const deleteExpenseCategory = async (id: string) => {
      const newList = expenseCategories.filter(c => c.id !== id);
      await api.expenseCategories.saveAll(newList);
      setExpenseCategories(newList);
      broadcastChange();
  };

  const uploadBookingReceipt = async (bookingId: string) => {
     const booking = bookings.find(b => b.id === bookingId);
     if (!booking) return false;
     
     const url = await uploadReceiptToCloud(bookingId, booking.guestName);
     const updatedBooking = { ...booking, receiptUrl: url };
     await api.bookings.update(updatedBooking);
     setBookings(prev => prev.map(b => b.id === bookingId ? updatedBooking : b));
     logAction('UPLOAD_RECEIPT', `Uploaded receipt for booking #${bookingId}`);
     broadcastChange();
     return true;
  };

  return (
    <DataContext.Provider value={{
      rooms, bookings, guests, auditLogs, users, services, expenses, expenseCategories,
      currency, setCurrency, exchangeRates, formatCurrency,
      refreshData, checkInGuest, checkOutGuest, createBooking, cancelBooking, updateBooking,
      addServiceCharge,
      addServiceCharges, getAvailableRooms, getAvailableRoomsForRange, updateRoomStatus, isRoomAvailable,
      addUser, updateUser, deleteUser,
      addServiceItem, updateServiceItem, deleteServiceItem,
      updateCategoryPrice,
      addExpense, updateExpense, deleteExpense,
      addExpenseCategory, updateExpenseCategory, deleteExpenseCategory,
      receiptInfo,
      updateReceiptInfo,
      uploadBookingReceipt
    }}>
      {children}
    </DataContext.Provider>
  );
};

export const useData = () => {
  const context = useContext(DataContext);
  if (!context) throw new Error('useData must be used within a DataProvider');
  return context;
};
