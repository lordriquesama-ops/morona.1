import { Booking } from "../types";

export const sendConfirmationEmail = async (to: string, booking: Partial<Booking>): Promise<boolean> => {
  // Simulate network delay
  console.log(`📧 preparing email dispatch to ${to}...`);
  await new Promise(resolve => setTimeout(resolve, 800));

  const emailBody = `
    Dear ${booking.guestName},
    
    Thank you for choosing Mirona Ma Hotel! 
    Your reservation has been confirmed.
    
    --- Booking Details ---
    Check-In:  ${booking.checkInDate}
    Check-Out: ${booking.checkOutDate}
    Room Type: ${booking.roomCategory}
    ${booking.roomId ? `Room No:   ${booking.roomId}` : 'Room:      Assigned at Check-In'}
    Total Est: $${booking.totalAmount}
    
    We look forward to hosting you!
    
    Warm regards,
    The Mirona Ma Team
  `;

  console.log("📨 EMAIL SENT SUCCESSFULLY");
  console.log("---------------------------------------------------");
  console.log(`To: ${to}`);
  console.log(emailBody);
  console.log("---------------------------------------------------");

  return true;
};