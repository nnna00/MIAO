import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export type Category = '衣' | '食' | '住' | '行' | '其他';

export interface Account {
  id: string;
  name: string;
  balance: number;
  icon: string;
}

export interface Transaction {
  id: string;
  amount: number;
  category: Category;
  note: string;
  date: string; // ISO string
  type: 'expense' | 'income';
  accountId?: string;
}

export interface AIPersona {
  id: string;
  name: string;
  personality: string;
  greeting: string;
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
  timestamp: string;
}

export const CATEGORY_ICONS: Record<Category, string> = {
  '衣': '👕',
  '食': '🍜',
  '住': '🏠',
  '行': '🚗',
  '其他': '🐾',
};

export const CATEGORY_COLORS: Record<Category, string> = {
  '衣': 'bg-blue-100 text-blue-600',
  '食': 'bg-orange-100 text-orange-600',
  '住': 'bg-green-100 text-green-600',
  '行': 'bg-purple-100 text-purple-600',
  '其他': 'bg-gray-100 text-gray-600',
};
