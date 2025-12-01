
import { Room, RoomCategory, RoomStatus, User, UserRole, Booking, BookingStatus, Guest, PaymentStatus, PaymentMethod } from './types';

export const APP_NAME = "Mirona Ma Hotel";

export const MOCK_USERS: User[] = [
  {
    id: '1',
    name: 'Alice Admin',
    username: 'admin',
    password: 'password123',
    email: 'admin@mironama.com',
    role: UserRole.ADMIN,
    avatar: 'https://picsum.photos/id/64/100/100',
    isActive: true
  },
  {
    id: '2',
    name: 'Bob Manager',
    username: 'manager',
    password: 'password123',
    email: 'manager@mironama.com',
    role: UserRole.MANAGER,
    avatar: 'https://picsum.photos/id/65/100/100',
    isActive: true
  },
  {
    id: '3',
    name: 'Charlie Reception',
    username: 'reception',
    password: 'password123',
    email: 'reception@mironama.com',
    role: UserRole.RECEPTIONIST,
    avatar: 'https://picsum.photos/id/66/100/100',
    isActive: true
  }
];

export const SERVICE_CATALOG = [
  { name: 'Room Service - Breakfast', price: 25 },
  { name: 'Room Service - Dinner', price: 45 },
  { name: 'Laundry Service', price: 15 },
  { name: 'Mini-Bar Refill', price: 30 },
  { name: 'Spa Treatment', price: 120 },
  { name: 'Airport Shuttle', price: 50 },
];

// Helper to generate room configuration
const generateRooms = (): Room[] => {
  const rooms: Room[] = [];

  // 1. Suite: 10 Rooms (A1 - A10)
  for (let i = 1; i <= 10; i++) {
    rooms.push({
      id: `suite-${i}`,
      number: `A${i}`,
      category: RoomCategory.SUITE,
      pricePerNight: 500,
      status: i === 1 ? RoomStatus.OCCUPIED : RoomStatus.AVAILABLE,
      features: ['Wifi', 'TV', 'Jacuzzi', 'Mini-bar', 'Ocean View', 'Butler Service']
    });
  }

  // 2. Executive: 20 Rooms (B1 - B20)
  for (let i = 1; i <= 20; i++) {
    rooms.push({
      id: `exec-${i}`,
      number: `B${i}`,
      category: RoomCategory.EXECUTIVE,
      pricePerNight: 250,
      status: i <= 3 ? RoomStatus.OCCUPIED : (i === 4 ? RoomStatus.MAINTENANCE : RoomStatus.AVAILABLE),
      features: ['Wifi', 'TV', 'Balcony', 'Mini-bar', 'Work Desk', 'Lounge Access']
    });
  }

  // 3. Deluxe: 20 Rooms (C1 - C20)
  for (let i = 1; i <= 20; i++) {
    rooms.push({
      id: `deluxe-${i}`,
      number: `C${i}`,
      category: RoomCategory.DELUXE,
      pricePerNight: 150,
      status: i <= 2 ? RoomStatus.OCCUPIED : (i === 3 ? RoomStatus.CLEANING : RoomStatus.AVAILABLE),
      features: ['Wifi', 'TV', 'Balcony', 'Coffee Machine']
    });
  }

  // 4. Standard: 15 Rooms (Animals/Reptiles)
  const animals = [
    'Lion', 'Tiger', 'Bear', 'Wolf', 'Fox',
    'Eagle', 'Hawk', 'Owl', 
    'Cobra', 'Python', 'Viper', 'Gecko', 'Iguana', 'Turtle', 'Chameleon'
  ];

  animals.forEach((name, index) => {
    rooms.push({
      id: `std-${index + 1}`,
      number: name,
      category: RoomCategory.STANDARD,
      pricePerNight: 100,
      status: index === 0 ? RoomStatus.OCCUPIED : RoomStatus.AVAILABLE,
      features: ['Wifi', 'TV']
    });
  });

  return rooms;
};

export const INITIAL_ROOMS: Room[] = generateRooms();

export const INITIAL_GUESTS: Guest[] = [
  { id: 'g1', fullName: 'John Doe', email: 'john@example.com', phone: '+1 555-0101', totalStays: 3, lastStayDate: '2023-10-01', vipStatus: false },
  { id: 'g2', fullName: 'Jane Smith', email: 'jane@example.com', phone: '+1 555-0102', totalStays: 1, lastStayDate: '2023-10-25', vipStatus: false },
  { id: 'g3', fullName: 'Robert Brown', email: 'rob@example.com', phone: '+1 555-0103', totalStays: 12, lastStayDate: '2023-09-15', vipStatus: true },
];

// Helper to generate dates relative to today
const today = new Date();
const tomorrow = new Date(today);
tomorrow.setDate(today.getDate() + 1);
const yesterday = new Date(today);
yesterday.setDate(today.getDate() - 1);

export const INITIAL_BOOKINGS: Booking[] = [
  {
    id: 'b1',
    guestId: 'g1',
    guestName: 'John Doe',
    roomId: 'std-1', // Lion
    roomCategory: RoomCategory.STANDARD,
    checkInDate: yesterday.toISOString().split('T')[0],
    checkOutDate: tomorrow.toISOString().split('T')[0],
    status: BookingStatus.CHECKED_IN,
    totalAmount: 200,
    charges: [],
    paymentStatus: PaymentStatus.PAID,
    amountPaid: 200,
    paymentMethod: PaymentMethod.CASH
  },
  {
    id: 'b2',
    guestId: 'g2',
    guestName: 'Jane Smith',
    roomId: null,
    roomCategory: RoomCategory.DELUXE,
    checkInDate: today.toISOString().split('T')[0],
    checkOutDate: tomorrow.toISOString().split('T')[0],
    status: BookingStatus.CONFIRMED,
    totalAmount: 150,
    charges: [],
    paymentStatus: PaymentStatus.PENDING,
    amountPaid: 0
  },
  {
    id: 'b3',
    guestId: 'g3',
    guestName: 'Robert Brown',
    roomId: 'suite-1', // A1
    roomCategory: RoomCategory.SUITE,
    checkInDate: yesterday.toISOString().split('T')[0],
    checkOutDate: today.toISOString().split('T')[0],
    status: BookingStatus.CHECKED_IN, // Ready to check out
    totalAmount: 500,
    charges: [
        { id: 's1', serviceName: 'Room Service - Dinner', amount: 45, date: yesterday.toISOString() },
        { id: 's2', serviceName: 'Mini-Bar Refill', amount: 30, date: today.toISOString() }
    ],
    paymentStatus: PaymentStatus.PARTIAL,
    amountPaid: 500,
    paymentMethod: PaymentMethod.CREDIT_CARD
  }
];
