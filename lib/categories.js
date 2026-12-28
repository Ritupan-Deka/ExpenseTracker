const KEYWORDS = {
  Food: ['swiggy', 'zomato', 'restaurant', 'cafe', 'coffee', 'chai', 'tea', 'lunch', 'dinner', 'breakfast', 'snacks', 'grocery', 'groceries', 'blinkit', 'zepto', 'bigbasket', 'milk', 'vegetables', 'bakery', 'pizza', 'biryani'],
  Transport: ['uber', 'ola', 'rapido', 'cab', 'taxi', 'auto', 'bus', 'train', 'irctc', 'metro', 'petrol', 'diesel', 'fuel', 'parking', 'toll', 'fastag', 'flight'],
  Shopping: ['amazon', 'flipkart', 'myntra', 'meesho', 'ajio', 'clothes', 'shoes', 'mall'],
  Bills: ['rent', 'electricity', 'recharge', 'airtel', 'jio', 'vi', 'bsnl', 'wifi', 'broadband', 'internet', 'gas', 'water', 'emi', 'insurance', 'bill'],
  Health: ['pharmacy', 'medicine', 'medicines', 'medical', 'doctor', 'hospital', 'apollo', 'pharmeasy', 'gym', 'clinic'],
  Fun: ['netflix', 'spotify', 'hotstar', 'prime', 'movie', 'movies', 'bookmyshow', 'pvr', 'game', 'games', 'party'],
};

export const guessCategory = (description, history) => {
  const text = description.trim().toLowerCase();
  const past = history.findLast((entry) => !entry.isIncome && entry.category && entry.description.trim().toLowerCase() === text);
  if (past) return past.category;
  const words = text.split(/[^a-z]+/);
  const match = Object.entries(KEYWORDS).find(([, keywords]) => keywords.some((keyword) => words.includes(keyword)));
  return match ? match[0] : 'Other';
};
