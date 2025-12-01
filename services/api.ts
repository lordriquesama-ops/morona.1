import { Room, Booking, Guest, User, ServiceItem, Expense, ExpenseCategoryItem, AuditLog, RoomStatus, BookingStatus } from '../types';
import { INITIAL_ROOMS, INITIAL_BOOKINGS, INITIAL_GUESTS, MOCK_USERS, SERVICE_CATALOG } from '../constants';

// CONSTANTS FOR STORAGE KEYS
const KEYS = {
  ROOMS: 'mironama_rooms',
  BOOKINGS: 'mironama_bookings',
  GUESTS: 'mironama_guests',
  USERS: 'mironama_users',
  SERVICES: 'mironama_services',
  EXPENSES: 'mironama_expenses',
  EXP_CATS: 'mironama_expense_categories',
  LOGS: 'mironama_logs'
};

// HELPER: Simulate Network Delay
const delay = (ms: number = 300) => new Promise(resolve => setTimeout(resolve, ms));

// --- GENERIC LOCAL STORAGE HELPERS ---
const getFromStorage = <T>(key: string, defaultVal: T): T => {
  const stored = localStorage.getItem(key);
  return stored ? JSON.parse(stored) : defaultVal;
};

const saveToStorage = <T>(key: string, data: T): void => {
  localStorage.setItem(key, JSON.stringify(data));
};

// --- API METHODS ---

export const api = {
  // ROOMS
  rooms: {
    list: async (): Promise<Room[]> => {
      await delay();
      return getFromStorage<Room[]>(KEYS.ROOMS, INITIAL_ROOMS);
    },
    update: async (room: Room): Promise<Room> => {
      await delay();
      const rooms = getFromStorage<Room[]>(KEYS.ROOMS, INITIAL_ROOMS);
      const updated = rooms.map(r => r.id === room.id ? room : r);
      saveToStorage(KEYS.ROOMS, updated);
      return room;
    },
    bulkUpdatePrice: async (category: string, price: number): Promise<void> => {
      await delay();
      const rooms = getFromStorage<Room[]>(KEYS.ROOMS, INITIAL_ROOMS);
      const updated = rooms.map(r => r.category === category ? { ...r, pricePerNight: price } : r);
      saveToStorage(KEYS.ROOMS, updated);
    }
  },

  // BOOKINGS
  bookings: {
    list: async (): Promise<Booking[]> => {
      await delay();
      return getFromStorage<Booking[]>(KEYS.BOOKINGS, INITIAL_BOOKINGS);
    },
    create: async (booking: Booking): Promise<Booking> => {
      await delay();
      const list = getFromStorage<Booking[]>(KEYS.BOOKINGS, INITIAL_BOOKINGS);
      list.push(booking);
      saveToStorage(KEYS.BOOKINGS, list);
      return booking;
    },
    update: async (booking: Booking): Promise<Booking> => {
      await delay();
      const list = getFromStorage<Booking[]>(KEYS.BOOKINGS, INITIAL_BOOKINGS);
      const updated = list.map(b => b.id === booking.id ? booking : b);
      saveToStorage(KEYS.BOOKINGS, updated);
      return booking;
    },
    cancel: async (id: string): Promise<void> => {
      await delay();
      const list = getFromStorage<Booking[]>(KEYS.BOOKINGS, INITIAL_BOOKINGS);
      const updated = list.map(b => b.id === id ? { ...b, status: BookingStatus.CANCELLED } : b);
      saveToStorage(KEYS.BOOKINGS, updated);
    }
  },

  // GUESTS
  guests: {
    list: async (): Promise<Guest[]> => {
      await delay();
      return getFromStorage<Guest[]>(KEYS.GUESTS, INITIAL_GUESTS);
    },
    create: async (guest: Guest): Promise<Guest> => {
      await delay();
      const list = getFromStorage<Guest[]>(KEYS.GUESTS, INITIAL_GUESTS);
      // Check for duplicate
      if (!list.find(g => g.id === guest.id)) {
          list.push(guest);
          saveToStorage(KEYS.GUESTS, list);
      }
      return guest;
    },
    update: async (guest: Guest): Promise<Guest> => {
      await delay();
      const list = getFromStorage<Guest[]>(KEYS.GUESTS, INITIAL_GUESTS);
      const updated = list.map(g => g.id === guest.id ? guest : g);
      saveToStorage(KEYS.GUESTS, updated);
      return guest;
    }
  },

  // EXPENSES
  expenses: {
    list: async (): Promise<Expense[]> => {
      await delay();
      return getFromStorage<Expense[]>(KEYS.EXPENSES, []);
    },
    create: async (item: Expense): Promise<Expense> => {
      await delay();
      const list = getFromStorage<Expense[]>(KEYS.EXPENSES, []);
      list.unshift(item); // Newest first
      saveToStorage(KEYS.EXPENSES, list);
      return item;
    },
    update: async (item: Expense): Promise<Expense> => {
      await delay();
      const list = getFromStorage<Expense[]>(KEYS.EXPENSES, []);
      const updated = list.map(e => e.id === item.id ? item : e);
      saveToStorage(KEYS.EXPENSES, updated);
      return item;
    },
    delete: async (id: string): Promise<void> => {
      await delay();
      const list = getFromStorage<Expense[]>(KEYS.EXPENSES, []);
      const updated = list.filter(e => e.id !== id);
      saveToStorage(KEYS.EXPENSES, updated);
    }
  },

  // EXPENSE CATEGORIES
  expenseCategories: {
    list: async (): Promise<ExpenseCategoryItem[]> => {
      await delay();
      // Default categories
      const defaults = [
          { id: 'cat-1', name: 'Utilities' },
          { id: 'cat-2', name: 'Maintenance' },
          { id: 'cat-3', name: 'Supplies' },
          { id: 'cat-4', name: 'Salaries' },
          { id: 'cat-5', name: 'Marketing' },
          { id: 'cat-6', name: 'Other' }
      ];
      return getFromStorage<ExpenseCategoryItem[]>(KEYS.EXP_CATS, defaults);
    },
    saveAll: async (cats: ExpenseCategoryItem[]): Promise<void> => {
      await delay();
      saveToStorage(KEYS.EXP_CATS, cats);
    }
  },

  // SERVICES (CATALOG)
  services: {
    list: async (): Promise<ServiceItem[]> => {
      await delay();
      const defaults = SERVICE_CATALOG.map((s, i) => ({ id: `svc-${i}`, name: s.name, price: s.price }));
      return getFromStorage<ServiceItem[]>(KEYS.SERVICES, defaults);
    },
    saveAll: async (items: ServiceItem[]): Promise<void> => {
      await delay();
      saveToStorage(KEYS.SERVICES, items);
    }
  },

  // USERS
  users: {
    list: async (): Promise<User[]> => {
      await delay();
      return getFromStorage<User[]>(KEYS.USERS, MOCK_USERS);
    },
    saveAll: async (users: User[]): Promise<void> => {
      await delay();
      saveToStorage(KEYS.USERS, users);
    }
  },

  // AUDIT LOGS
  logs: {
    list: async (): Promise<AuditLog[]> => {
      // Logs don't need artificial delay usually, but for consistency
      return getFromStorage<AuditLog[]>(KEYS.LOGS, []);
    },
    add: async (log: AuditLog): Promise<void> => {
      const list = getFromStorage<AuditLog[]>(KEYS.LOGS, []);
      list.unshift(log);
      saveToStorage(KEYS.LOGS, list);
    }
  }
};
