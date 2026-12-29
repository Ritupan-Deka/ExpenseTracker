import { guessCategory } from './categories.js';
import { parseAmount, toDateInput } from './summary.js';

const DEBIT = /\b(debited|spent|paid|sent|withdrawn|purchase)\b/i;
const CREDIT = /\b(credited|received|deposited|refunded)\b/i;
const IGNORE = /\b(otp|one time password|declined|failed|has requested|requested (?:you|rs\.?|inr|₹)|will be (?:debited|charged)|payment due)\b/i;
const MONEY = /(?:\brs\.?|\binr|₹)\s*(\d[\d,]*(?:\.\d{1,2})?)/i;
const MONEY_AFTER_VERB = /\b(?:debited|credited)\s+(?:by|for|with)\s+(\d[\d,]*(?:\.\d{1,2})?)/i;
const REFERENCE = /\b(?:ref|refno|utr|rrn|upi)\b\D{0,14}(\d{6,})/i;
const NAME = String.raw`(?!a\/?c\b|acct\b|account\b|your\b|\d{4,}\b)([a-z0-9][^\n;,(]*?)(?=\s+(?:on|ref\w*|upi|via|using|avl|bal\w*|info|dated?|from|thru|if|not)\b|\.\s|\.?$|\s*[\n;,(])`;
const PAID_TO = [
  /;\s*([^;.\n]+?)\s+credited/i,
  new RegExp(String.raw`\b(?:trf|transferred)\s+to\s+${NAME}`, 'im'),
  new RegExp(String.raw`\b(?:to|at|towards)\s+${NAME}`, 'im'),
];
const RECEIVED_FROM = [new RegExp(String.raw`\b(?:from|by)\s+${NAME}`, 'im'), /\bvpa\s+(\S+)/i];
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

const findDay = (text, today) => {
  const iso = text.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
  const named = text.match(/\b(\d{1,2})[-/ ]?(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*[-/ ]?(\d{4}|\d{2})\b/i);
  const plain = text.match(/\b(\d{1,2})[-/](\d{1,2})[-/](\d{4}|\d{2})\b/);
  let parts;
  if (iso) parts = [iso[1], iso[2], iso[3]];
  else if (named) parts = [named[3], MONTHS.indexOf(named[2].toLowerCase()) + 1, named[1]];
  else if (plain) parts = [plain[3], plain[2], plain[1]];
  else return today;
  const [year, month, day] = parts.map(Number);
  const date = new Date(year < 100 ? 2000 + year : year, month - 1, day, 12);
  const found = toDateInput(date);
  return date.getMonth() === month - 1 && date.getDate() === day && found <= today ? found : today;
};

const cleanName = (name) => {
  const text = name.replace(/^vpa\s+/i, '').replace(/@\S*$/, '').trim();
  return text === text.toUpperCase() ? text.toLowerCase().replace(/\b[a-z]/g, (letter) => letter.toUpperCase()) : text;
};

const readMessage = (text, today, history) => {
  const debit = text.search(DEBIT);
  const credit = text.search(CREDIT);
  const money = text.match(MONEY) || text.match(MONEY_AFTER_VERB);
  if (IGNORE.test(text) || !money || (debit < 0 && credit < 0)) return null;
  const amount = parseAmount(money[1].replace(/,$/, ''));
  if (!amount) return null;
  const isIncome = debit < 0 || (credit >= 0 && credit < debit);
  const name = (isIncome ? RECEIVED_FROM : PAID_TO).map((pattern) => text.match(pattern)?.[1]).find(Boolean);
  const description = (name && cleanName(name)) || (isIncome ? 'Bank credit' : 'Bank payment');
  const day = findDay(text, today);
  return {
    amount,
    description,
    day,
    isIncome,
    category: isIncome ? undefined : guessCategory(description, history),
    ref: text.match(REFERENCE)?.[1] || `${day}|${amount}|${isIncome}|${description.toLowerCase()}`,
  };
};

export const readMessages = (text, today, history) => {
  const seen = new Set(history.map((entry) => entry.ref).filter(Boolean));
  const result = { found: [], repeated: 0, unread: 0 };
  const blocks = text.replace(/\r/g, '').split(/\n\s*\n/).filter((block) => block.trim());
  const messages = blocks.flatMap((block) => {
    const lines = block.split('\n').filter((line) => line.trim());
    if (lines.length <= 1) return [block];
    const parsedLines = lines.filter((line) => readMessage(line, today, history)).length;
    if (parsedLines > 1) return lines;
    if (parsedLines === 1 && !readMessage(block, today, history)) return lines;
    return [block];
  });
  for (const message of messages) {
    const payment = readMessage(message.trim(), today, history);
    if (!payment) result.unread += 1;
    else if (seen.has(payment.ref)) result.repeated += 1;
    else {
      seen.add(payment.ref);
      result.found.push(payment);
    }
  }
  return result;
};
