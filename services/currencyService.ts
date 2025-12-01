
export const fetchExchangeRates = async (): Promise<Record<string, number>> => {
  // Robust Fallback rates
  const fallbackRates: Record<string, number> = {
    USD: 1,
    UGX: 3750, // Ugandan Shilling
    EUR: 0.92, // Euro
    GBP: 0.78, // British Pound
    KES: 130,  // Kenyan Shilling
    RWF: 1280, // Rwandan Franc
    TZS: 2550  // Tanzanian Shilling
  };

  try {
    // Using a stable, public free API for exchange rates (Base USD)
    const res = await fetch('https://api.exchangerate-api.com/v4/latest/USD');
    if (res.ok) {
        const data = await res.json();
        // Merge with fallback to ensure our specific currencies exist even if API misses them
        return { ...fallbackRates, ...data.rates };
    }
  } catch (e) {
    console.warn('Currency API failed/offline. Using fallback rates.');
  }
  return fallbackRates;
};
