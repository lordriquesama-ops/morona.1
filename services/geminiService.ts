import { GoogleGenAI } from "@google/genai";
import { Booking, Room } from "../types";

const API_KEY = process.env.API_KEY || '';

const ai = new GoogleGenAI({ apiKey: API_KEY });

export const getHotelInsights = async (
  bookings: Booking[],
  rooms: Room[],
  query: string
): Promise<string> => {
  if (!API_KEY) {
    return "API Key is missing. AI features are unavailable.";
  }

  // Create a context string from the data
  const dataContext = JSON.stringify({
    totalRooms: rooms.length,
    occupiedRooms: rooms.filter(r => r.status === 'OCCUPIED').length,
    bookingsCount: bookings.length,
    todaysArrivals: bookings.filter(b => b.checkInDate === new Date().toISOString().split('T')[0]).length,
    bookingSample: bookings.slice(0, 5),
    roomSample: rooms.slice(0, 5)
  });

  const prompt = `
    You are an AI Hotel Assistant for "LuxeStay PMS".
    Here is the current operational data in JSON format:
    ${dataContext}

    User Query: "${query}"

    Please provide a helpful, concise answer or insight based on this data. 
    If asking for a report summary, analyze the occupancy and revenue potential.
    Keep the tone professional and hospitable.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    return response.text || "I couldn't generate an insight at this time.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "Sorry, I am having trouble connecting to the AI service.";
  }
};
