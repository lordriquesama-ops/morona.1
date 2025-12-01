
export const getTodayStr = () => {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const getNextDayStr = (dateStr: string) => {
  const d = new Date(dateStr);
  d.setDate(d.getDate() + 1);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const validateID = (type: string, number: string, required: boolean = false): string | null => {
  const val = number.trim();
  if (required && !val) return "ID Number is required.";
  if (!val) return null; // If optional and empty, valid

  if (type === 'Passport' && !/^[A-Z0-9]{6,12}$/i.test(val)) return "Passport must be 6-12 alphanumeric characters.";
  // Relaxed National ID to 5-20 digits to allow more flexibility during testing/demos
  if (type === 'National ID' && !/^\d{5,20}$/.test(val)) return "National ID must be 5-20 numeric digits.";
  if (type === 'Driver License' && !/^[A-Z0-9]{5,15}$/i.test(val)) return "Driver License must be 5-15 alphanumeric characters.";
  
  return null;
};

// Returns an array of date strings (YYYY-MM-DD) between start and end (inclusive)
export const getDatesInRange = (startDate: string, endDate: string): string[] => {
  const dateArray = [];
  const currentDate = new Date(startDate);
  const stopDate = new Date(endDate);
  
  while (currentDate <= stopDate) {
    dateArray.push(currentDate.toISOString().split('T')[0]);
    currentDate.setDate(currentDate.getDate() + 1);
  }
  return dateArray;
};

export const formatDisplayDate = (dateStr: string): string => {
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};
