import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Plus, 
  Trash2, 
  PieChart as PieChartIcon, 
  List, 
  Wallet, 
  ChevronLeft, 
  ChevronRight,
  Cat,
  Calendar,
  TrendingUp,
  X,
  MessageSquare,
  Settings,
  Send,
  CreditCard,
  Smartphone,
  Banknote,
  Sparkles
} from 'lucide-react';
import { GoogleGenAI } from "@google/genai";
import { 
  format, 
  startOfMonth, 
  endOfMonth, 
  isSameDay, 
  parseISO, 
  startOfYear, 
  endOfYear,
  eachDayOfInterval,
  isWithinInterval,
  subMonths,
  isSameMonth
} from 'date-fns';
import { zhCN } from 'date-fns/locale';
import { 
  PieChart, 
  Pie, 
  Cell, 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  Legend 
} from 'recharts';
import { cn, Transaction, Category, CATEGORY_ICONS, CATEGORY_COLORS, Account, AIPersona, ChatMessage } from './types';

const ACCOUNT_ICONS = {
  '银行卡': <CreditCard size={18} />,
  '微信': <Smartphone size={18} />,
  '支付宝': <Smartphone size={18} />,
  '现金': <Banknote size={18} />,
  '其他': <Wallet size={18} />,
};

// --- AI Service ---
const genAI = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

const DEFAULT_PERSONA: AIPersona = {
  id: 'default',
  name: "墨喵",
  personality: "你是一只毒舌但心软的小黑猫记账管家。你对用户的消费非常敏感，如果用户花钱大手大脚，你会用傲娇的语气吐槽。如果用户省钱，你会勉为其难地夸奖一下。说话时经常带‘喵’。",
  greeting: "喵？又来记账了？让我看看你今天又往哪儿撒钱了喵！"
};

// --- Components ---

const CatAvatar = ({ className }: { className?: string }) => (
  <motion.div 
    className={cn("relative w-16 h-16 flex items-center justify-center", className)}
    animate={{ y: [0, -5, 0] }}
    transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }}
  >
    {/* Cat Ears */}
    <div className="absolute -top-1 left-2 w-4 h-4 bg-cat-black rotate-[-15deg] rounded-tl-full" />
    <div className="absolute -top-1 right-2 w-4 h-4 bg-cat-black rotate-[15deg] rounded-tr-full" />
    
    {/* Cat Head */}
    <div className="w-14 h-12 bg-cat-black rounded-full relative overflow-hidden">
      {/* Eyes */}
      <motion.div 
        className="absolute top-4 left-3 w-3 h-3 bg-cat-gold rounded-full flex items-center justify-center"
        animate={{ scaleY: [1, 0.1, 1] }}
        transition={{ repeat: Infinity, duration: 4, times: [0, 0.95, 1] }}
      >
        <div className="w-1 h-2 bg-black rounded-full" />
      </motion.div>
      <motion.div 
        className="absolute top-4 right-3 w-3 h-3 bg-cat-gold rounded-full flex items-center justify-center"
        animate={{ scaleY: [1, 0.1, 1] }}
        transition={{ repeat: Infinity, duration: 4, times: [0, 0.95, 1] }}
      >
        <div className="w-1 h-2 bg-black rounded-full" />
      </motion.div>
      
      {/* Nose */}
      <div className="absolute top-7 left-1/2 -translate-x-1/2 w-1.5 h-1 bg-cat-pink rounded-full" />
    </div>
    
    {/* Tail */}
    <motion.div 
      className="absolute -right-2 bottom-2 w-8 h-2 bg-cat-black rounded-full origin-left"
      animate={{ rotate: [0, 20, 0] }}
      transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
    />
  </motion.div>
);

function TransactionItem({ transaction, onDelete }: { transaction: Transaction, onDelete: (id: string) => void, key?: React.Key }) {
  return (
    <motion.div 
      layout
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      className="flex items-center justify-between p-4 bg-white rounded-2xl mb-3 cat-shadow group"
    >
      <div className="flex items-center gap-4">
        <div className={cn("w-12 h-12 rounded-xl flex items-center justify-center text-2xl", CATEGORY_COLORS[transaction.category])}>
          {CATEGORY_ICONS[transaction.category]}
        </div>
        <div>
          <h4 className="font-semibold text-cat-black">{transaction.note || transaction.category}</h4>
          <p className="text-xs text-gray-400">{format(parseISO(transaction.date), 'MM-dd HH:mm')}</p>
        </div>
      </div>
      <div className="flex items-center gap-4">
        <span className={cn("font-bold text-lg", transaction.type === 'income' ? 'text-green-500' : 'text-cat-black')}>
          {transaction.type === 'income' ? '+' : '-'}{transaction.amount.toFixed(2)}
        </span>
        <button 
          onClick={() => onDelete(transaction.id)}
          className="opacity-0 group-hover:opacity-100 p-2 text-gray-300 hover:text-red-500 transition-all"
        >
          <Trash2 size={18} />
        </button>
      </div>
    </motion.div>
  );
}

export default function App() {
  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    const saved = localStorage.getItem('ink-cat-transactions');
    return saved ? JSON.parse(saved) : [];
  });
  const [accounts, setAccounts] = useState<Account[]>(() => {
    const saved = localStorage.getItem('ink-cat-accounts');
    return saved ? JSON.parse(saved) : [
      { id: '1', name: '微信', balance: 0, icon: '微信' },
      { id: '2', name: '支付宝', balance: 0, icon: '支付宝' },
      { id: '3', name: '银行卡', balance: 0, icon: '银行卡' }
    ];
  });
  const [personas, setPersonas] = useState<AIPersona[]>(() => {
    const saved = localStorage.getItem('ink-cat-personas');
    return saved ? JSON.parse(saved) : [DEFAULT_PERSONA];
  });
  const [activePersonaId, setActivePersonaId] = useState<string>(() => {
    const saved = localStorage.getItem('ink-cat-active-persona-id');
    return saved || DEFAULT_PERSONA.id;
  });
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>(() => {
    const saved = localStorage.getItem('ink-cat-chat');
    return saved ? JSON.parse(saved) : [];
  });

  const activePersona = useMemo(() => 
    personas.find(p => p.id === activePersonaId) || personas[0] || DEFAULT_PERSONA
  , [personas, activePersonaId]);

  const [showAddModal, setShowAddModal] = useState(false);
  const [showBalanceModal, setShowBalanceModal] = useState(false);
  const [isAddingAccount, setIsAddingAccount] = useState(false);
  const [newAccountName, setNewAccountName] = useState('');
  const [newAccountIcon, setNewAccountIcon] = useState('其他');
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [view, setView] = useState<'list' | 'stats' | 'calendar' | 'chat'>('list');
  const [currentMonth, setCurrentMonth] = useState(new Date());

  // Form State
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<Category>('食');
  const [note, setNote] = useState('');
  const [type, setType] = useState<'expense' | 'income'>('expense');
  const [transactionDate, setTransactionDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [selectedAccountId, setSelectedAccountId] = useState(accounts[0]?.id || '');

  // AI Chat State
  const [userInput, setUserInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  useEffect(() => {
    localStorage.setItem('ink-cat-transactions', JSON.stringify(transactions));
  }, [transactions]);

  useEffect(() => {
    localStorage.setItem('ink-cat-accounts', JSON.stringify(accounts));
  }, [accounts]);

  useEffect(() => {
    localStorage.setItem('ink-cat-personas', JSON.stringify(personas));
  }, [personas]);

  useEffect(() => {
    localStorage.setItem('ink-cat-active-persona-id', activePersonaId);
  }, [activePersonaId]);

  useEffect(() => {
    localStorage.setItem('ink-cat-chat', JSON.stringify(chatHistory));
  }, [chatHistory]);

  useEffect(() => {
    if (accounts.length > 0 && !accounts.find(a => a.id === selectedAccountId)) {
      setSelectedAccountId(accounts[0].id);
    }
  }, [accounts, selectedAccountId]);

  const totalBalance = useMemo(() => {
    const initialSum = accounts.reduce((acc, a) => acc + a.balance, 0);
    const transSum = transactions.reduce((acc, t) => {
      return t.type === 'income' ? acc + t.amount : acc - t.amount;
    }, 0);
    return initialSum + transSum;
  }, [accounts, transactions]);

  const accountBalances = useMemo(() => {
    return accounts.map(acc => {
      const transSum = transactions
        .filter(t => t.accountId === acc.id)
        .reduce((sum, t) => t.type === 'income' ? sum + t.amount : sum - t.amount, 0);
      return { ...acc, currentBalance: acc.balance + transSum };
    });
  }, [accounts, transactions]);

  const filteredTransactions = useMemo(() => {
    const start = startOfMonth(currentMonth);
    const end = endOfMonth(currentMonth);
    return transactions
      .filter(t => isWithinInterval(parseISO(t.date), { start, end }))
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [transactions, currentMonth]);

  const monthlyStats = useMemo(() => {
    const stats: Record<Category, number> = { '衣': 0, '食': 0, '住': 0, '行': 0, '其他': 0 };
    filteredTransactions.filter(t => t.type === 'expense').forEach(t => {
      stats[t.category] += t.amount;
    });
    return Object.entries(stats).map(([name, value]) => ({ name, value }));
  }, [filteredTransactions]);

  const yearlyStats = useMemo(() => {
    const start = startOfYear(currentMonth);
    const end = endOfYear(currentMonth);
    const yearTransactions = transactions.filter(t => 
      isWithinInterval(parseISO(t.date), { start, end }) && t.type === 'expense'
    );
    
    const months = Array.from({ length: 12 }, (_, i) => format(new Date(currentMonth.getFullYear(), i, 1), 'MMM', { locale: zhCN }));
    const data = months.map((name, i) => {
      const monthTotal = yearTransactions
        .filter(t => parseISO(t.date).getMonth() === i)
        .reduce((acc, t) => acc + t.amount, 0);
      return { name, amount: monthTotal };
    });
    return data;
  }, [transactions, currentMonth]);

  const handleAddTransaction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount) return;

    const newTransaction: Transaction = {
      id: crypto.randomUUID(),
      amount: parseFloat(amount),
      category,
      note,
      date: new Date(transactionDate + 'T' + format(new Date(), 'HH:mm:ss')).toISOString(),
      type,
      accountId: selectedAccountId
    };

    setTransactions([newTransaction, ...transactions]);
    setShowAddModal(false);
    setAmount('');
    setNote('');
    setTransactionDate(format(new Date(), 'yyyy-MM-dd'));
  };

  const handleSendMessage = async (text?: string) => {
    const message = text || userInput;
    if (!message.trim() && !text) return;

    const newUserMsg: ChatMessage = { role: 'user', text: message, timestamp: new Date().toISOString() };
    setChatHistory(prev => [...prev, newUserMsg]);
    setUserInput('');
    setIsTyping(true);

    try {
      const recentSpending = transactions
        .filter(t => isSameMonth(parseISO(t.date), new Date()))
        .map(t => `${t.date.split('T')[0]} ${t.type === 'income' ? '收入' : '支出'} ${t.amount}元 (${t.category}: ${t.note})`)
        .join('\n');

      const prompt = `你的人设是：${activePersona.personality}
当前用户的本月账单如下：
${recentSpending || '本月暂无账单'}
当前总余额：${totalBalance.toFixed(2)}元

用户说：${message}
请根据你的人设进行回复。如果用户询问开支建议或提醒，请结合账单给出评价。回复要简短有力，保持人设的独特性。`;

      const model = genAI.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
      });

      const response = await model;
      const aiMsg: ChatMessage = { role: 'model', text: response.text || '喵... 我累了，不想说话。', timestamp: new Date().toISOString() };
      setChatHistory(prev => [...prev, aiMsg]);
    } catch (err) {
      console.error(err);
      setChatHistory(prev => [...prev, { role: 'model', text: '喵呜... 信号不好，听不清你在说什么。', timestamp: new Date().toISOString() }]);
    } finally {
      setIsTyping(false);
    }
  };

  const deleteTransaction = (id: string) => {
    setTransactions(transactions.filter(t => t.id !== id));
  };

  return (
    <div className="min-h-screen max-w-md mx-auto bg-cat-cream pb-24 relative overflow-x-hidden">
      {/* Header */}
      <header className="p-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <CatAvatar className="scale-75 -ml-2" />
          <div>
            <h1 className="font-display text-2xl tracking-wide">墨喵记账</h1>
            <p className="text-xs text-gray-500">喵~ 今天也要好好理财哦</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={() => setView('chat')}
            className={cn(
              "p-2 bg-white rounded-full cat-shadow hover:scale-110 transition-transform relative",
              view === 'chat' && "bg-cat-black text-white"
            )}
          >
            <MessageSquare size={20} />
            {isTyping && <span className="absolute -top-1 -right-1 w-3 h-3 bg-cat-pink rounded-full animate-ping" />}
          </button>
          <button 
            onClick={() => setShowBalanceModal(true)}
            className="p-2 bg-white rounded-full cat-shadow hover:scale-110 transition-transform"
          >
            <Wallet size={20} className="text-cat-black" />
          </button>
        </div>
      </header>

      {/* Balance Card */}
      <section className="px-6 mb-8">
        <motion.div 
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="bg-cat-black p-6 rounded-[2.5rem] text-white relative overflow-hidden"
        >
          <div className="relative z-10">
            <p className="text-gray-400 text-sm mb-1">总资产余额 (元)</p>
            <h2 className="text-4xl font-bold mb-6">¥ {totalBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })}</h2>
            
            <div className="flex gap-2 overflow-x-auto no-scrollbar pb-2">
              {accountBalances.map(acc => (
                <div key={acc.id} className="bg-white/10 p-3 rounded-2xl backdrop-blur-sm min-w-[100px]">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-cat-gold opacity-80">{(ACCOUNT_ICONS as any)[acc.icon] || <Wallet size={14}/>}</span>
                    <p className="text-[10px] text-gray-400 uppercase tracking-wider">{acc.name}</p>
                  </div>
                  <p className="font-semibold text-sm">¥{acc.currentBalance.toFixed(2)}</p>
                </div>
              ))}
            </div>
          </div>
          
          {/* Decorative Paw */}
          <div className="absolute -bottom-4 -right-4 opacity-10 rotate-12">
            <Cat size={120} />
          </div>
        </motion.div>
      </section>

      {/* View Toggle */}
      <div className="px-6 mb-6 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div className="flex bg-white p-1 rounded-2xl cat-shadow overflow-x-auto no-scrollbar">
            <button 
              onClick={() => setView('list')}
              className={cn(
                "px-4 py-2 rounded-xl text-sm font-medium transition-all flex items-center gap-2 whitespace-nowrap",
                view === 'list' ? "bg-cat-black text-white" : "text-gray-400 hover:text-cat-black"
              )}
            >
              <List size={16} /> 明细
            </button>
            <button 
              onClick={() => setView('calendar')}
              className={cn(
                "px-4 py-2 rounded-xl text-sm font-medium transition-all flex items-center gap-2 whitespace-nowrap",
                view === 'calendar' ? "bg-cat-black text-white" : "text-gray-400 hover:text-cat-black"
              )}
            >
              <Calendar size={16} /> 日历
            </button>
            <button 
              onClick={() => setView('stats')}
              className={cn(
                "px-4 py-2 rounded-xl text-sm font-medium transition-all flex items-center gap-2 whitespace-nowrap",
                view === 'stats' ? "bg-cat-black text-white" : "text-gray-400 hover:text-cat-black"
              )}
            >
              <PieChartIcon size={16} /> 统计
            </button>
          </div>

            <div className="flex items-center gap-2">
              {view === 'chat' && (
                <button 
                  onClick={() => {
                    if (confirm('确定要清空聊天记录吗喵？')) setChatHistory([]);
                  }}
                  className="p-2 bg-white rounded-xl cat-shadow text-gray-400 hover:text-red-500"
                  title="清空聊天"
                >
                  <Trash2 size={18} />
                </button>
              )}
              {view === 'chat' && (
                <button 
                  onClick={() => setShowSettingsModal(true)}
                  className="p-2 bg-white rounded-xl cat-shadow text-gray-400 hover:text-cat-black"
                >
                  <Settings size={18} />
                </button>
              )}
            <div className="flex items-center gap-2 bg-white px-3 py-2 rounded-xl cat-shadow">
              <button onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}><ChevronLeft size={16} /></button>
              <span className="text-sm font-bold min-w-[80px] text-center">{format(currentMonth, 'yyyy年MM月', { locale: zhCN })}</span>
              <button onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1))}><ChevronRight size={16} /></button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="px-6">
        <AnimatePresence mode="wait">
          {view === 'list' ? (
            <motion.div 
              key="list"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              {filteredTransactions.length > 0 ? (
                filteredTransactions.map(t => (
                  <TransactionItem key={t.id} transaction={t} onDelete={deleteTransaction} />
                ))
              ) : (
                <div className="py-20 flex flex-col items-center text-gray-400">
                  <Cat size={48} className="mb-4 opacity-20" />
                  <p>喵~ 这个月还没有账单呢</p>
                </div>
              )}
            </motion.div>
          ) : view === 'calendar' ? (
            <motion.div 
              key="calendar"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="bg-white p-6 rounded-[2rem] cat-shadow"
            >
              <div className="grid grid-cols-7 gap-2 mb-4">
                {['日', '一', '二', '三', '四', '五', '六'].map(d => (
                  <div key={d} className="text-center text-xs font-bold text-gray-400 py-2">{d}</div>
                ))}
                {(() => {
                  const start = startOfMonth(currentMonth);
                  const end = endOfMonth(currentMonth);
                  const days = eachDayOfInterval({ start, end });
                  const padding = start.getDay();
                  
                  return [
                    ...Array(padding).fill(null).map((_, i) => <div key={`pad-${i}`} />),
                    ...days.map(day => {
                      const dayTransactions = transactions.filter(t => isSameDay(parseISO(t.date), day));
                      const hasExpense = dayTransactions.some(t => t.type === 'expense');
                      const hasIncome = dayTransactions.some(t => t.type === 'income');
                      const isToday = isSameDay(day, new Date());
                      
                      return (
                        <div 
                          key={day.toISOString()} 
                          className={cn(
                            "aspect-square flex flex-col items-center justify-center rounded-xl relative transition-all cursor-default",
                            isToday ? "bg-cat-gold/20 text-cat-black font-bold" : "hover:bg-gray-50"
                          )}
                        >
                          <span className="text-sm">{day.getDate()}</span>
                          <div className="flex gap-0.5 mt-1">
                            {hasExpense && <div className="w-1 h-1 rounded-full bg-cat-black" />}
                            {hasIncome && <div className="w-1 h-1 rounded-full bg-green-500" />}
                          </div>
                        </div>
                      );
                    })
                  ];
                })()}
              </div>
              <div className="mt-6 pt-6 border-t border-gray-100">
                <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4">今日喵迹</h4>
                {transactions.filter(t => isSameDay(parseISO(t.date), new Date())).length > 0 ? (
                  transactions
                    .filter(t => isSameDay(parseISO(t.date), new Date()))
                    .map(t => (
                      <div key={t.id} className="flex items-center justify-between py-2">
                        <div className="flex items-center gap-2">
                          <span className="text-lg">{CATEGORY_ICONS[t.category]}</span>
                          <span className="text-sm font-medium">{t.note || t.category}</span>
                        </div>
                        <span className={cn("text-sm font-bold", t.type === 'income' ? 'text-green-500' : 'text-cat-black')}>
                          {t.type === 'income' ? '+' : '-'}{t.amount.toFixed(2)}
                        </span>
                      </div>
                    ))
                ) : (
                  <p className="text-xs text-gray-400 italic">今天还没有记账呢，快去记一笔吧喵~</p>
                )}
              </div>
            </motion.div>
          ) : view === 'chat' ? (
            <motion.div 
              key="chat"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="flex flex-col h-[50vh] bg-white rounded-[2rem] cat-shadow overflow-hidden"
            >
              <div className="flex-1 overflow-y-auto p-4 space-y-4 no-scrollbar">
                {chatHistory.length === 0 && (
                  <div className="flex flex-col items-center justify-center h-full text-center p-6">
                    <CatAvatar className="mb-4" />
                    <p className="text-sm font-bold text-cat-black mb-2">{activePersona.name}</p>
                    <p className="text-xs text-gray-400">{activePersona.greeting}</p>
                  </div>
                )}
                {chatHistory.map((msg, i) => (
                  <div key={i} className={cn("flex", msg.role === 'user' ? "justify-end" : "justify-start")}>
                    <div className={cn(
                      "max-w-[80%] p-3 rounded-2xl text-sm",
                      msg.role === 'user' ? "bg-cat-black text-white rounded-tr-none" : "bg-gray-100 text-cat-black rounded-tl-none"
                    )}>
                      {msg.text}
                    </div>
                  </div>
                ))}
                {isTyping && (
                  <div className="flex justify-start">
                    <div className="bg-gray-100 p-3 rounded-2xl rounded-tl-none flex gap-1">
                      <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" />
                      <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce delay-75" />
                      <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce delay-150" />
                    </div>
                  </div>
                )}
              </div>
              <div className="p-4 border-t border-gray-100 flex gap-2">
                <input 
                  type="text" 
                  value={userInput}
                  onChange={(e) => setUserInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                  placeholder="跟墨喵聊聊账单..."
                  className="flex-1 bg-gray-50 p-3 rounded-xl text-sm focus:outline-none focus:ring-1 ring-cat-gold"
                />
                <button 
                  onClick={() => handleSendMessage()}
                  disabled={isTyping}
                  className="p-3 bg-cat-black text-white rounded-xl hover:scale-105 active:scale-95 transition-all disabled:opacity-50"
                >
                  <Send size={18} />
                </button>
              </div>
            </motion.div>
          ) : (
            <motion.div 
              key="stats"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-8"
            >
              {/* Category Pie Chart */}
              <div className="bg-white p-6 rounded-[2rem] cat-shadow">
                <h3 className="font-bold mb-4 flex items-center gap-2">
                  <TrendingUp size={18} className="text-cat-gold" /> 支出分类
                </h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={monthlyStats.filter(s => s.value > 0)}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {monthlyStats.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={['#1A1A1A', '#F3C623', '#FF90BC', '#4ADE80', '#60A5FA'][index % 5]} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend verticalAlign="bottom" height={36}/>
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Yearly Bar Chart */}
              <div className="bg-white p-6 rounded-[2rem] cat-shadow">
                <h3 className="font-bold mb-4 flex items-center gap-2">
                  <Calendar size={18} className="text-cat-gold" /> 年度趋势
                </h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={yearlyStats}>
                      <XAxis dataKey="name" axisLine={false} tickLine={false} fontSize={12} />
                      <YAxis hide />
                      <Tooltip cursor={{ fill: '#f3f4f6' }} />
                      <Bar dataKey="amount" fill="#1A1A1A" radius={[10, 10, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Bottom Navigation / Add Button */}
      <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50">
        <motion.button 
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          onClick={() => setShowAddModal(true)}
          className="w-16 h-16 bg-cat-black text-white rounded-full flex items-center justify-center cat-shadow border-4 border-cat-cream"
        >
          <Plus size={32} />
        </motion.button>
      </div>

      {/* Add Transaction Modal */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAddModal(false)}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              className="relative w-full max-w-md bg-cat-cream rounded-t-[3rem] sm:rounded-[3rem] p-8 cat-shadow"
            >
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-2xl font-display">记一笔喵~</h2>
                <button onClick={() => setShowAddModal(false)} className="p-2 hover:bg-gray-100 rounded-full">
                  <X size={24} />
                </button>
              </div>

              <form onSubmit={handleAddTransaction} className="space-y-6">
                {/* Type Toggle */}
                <div className="flex bg-white p-1 rounded-2xl cat-shadow">
                  <button 
                    type="button"
                    onClick={() => setType('expense')}
                    className={cn(
                      "flex-1 py-3 rounded-xl text-sm font-bold transition-all",
                      type === 'expense' ? "bg-cat-black text-white" : "text-gray-400"
                    )}
                  >
                    支出
                  </button>
                  <button 
                    type="button"
                    onClick={() => setType('income')}
                    className={cn(
                      "flex-1 py-3 rounded-xl text-sm font-bold transition-all",
                      type === 'income' ? "bg-cat-black text-white" : "text-gray-400"
                    )}
                  >
                    收入
                  </button>
                </div>

                {/* Amount Input */}
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-2xl font-bold text-gray-400">¥</span>
                  <input 
                    autoFocus
                    type="number" 
                    step="0.01"
                    placeholder="0.00"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full bg-white py-6 pl-12 pr-6 rounded-3xl text-4xl font-bold cat-shadow focus:outline-none focus:ring-2 ring-cat-gold"
                  />
                </div>

                {/* Date Picker */}
                <div className="flex items-center gap-3 bg-white p-4 rounded-2xl cat-shadow">
                  <Calendar size={20} className="text-gray-400" />
                  <input 
                    type="date" 
                    value={transactionDate}
                    onChange={(e) => setTransactionDate(e.target.value)}
                    className="flex-1 bg-transparent focus:outline-none text-sm font-medium"
                  />
                </div>

                {/* Account Selector */}
                <div className="space-y-2">
                  <p className="text-xs font-bold text-gray-400 uppercase ml-2">选择账户</p>
                  <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                    {accounts.map(acc => (
                      <button
                        key={acc.id}
                        type="button"
                        onClick={() => setSelectedAccountId(acc.id)}
                        className={cn(
                          "px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all",
                          selectedAccountId === acc.id ? "bg-cat-black text-white" : "bg-white text-gray-400 cat-shadow"
                        )}
                      >
                        {acc.name}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Categories */}
                {type === 'expense' && (
                  <div className="grid grid-cols-5 gap-2">
                    {(Object.keys(CATEGORY_ICONS) as Category[]).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setCategory(cat)}
                        className={cn(
                          "flex flex-col items-center gap-1 p-2 rounded-2xl transition-all",
                          category === cat ? "bg-cat-black text-white" : "bg-white text-gray-400"
                        )}
                      >
                        <span className="text-xl">{CATEGORY_ICONS[cat]}</span>
                        <span className="text-[10px] font-bold">{cat}</span>
                      </button>
                    ))}
                  </div>
                )}

                {/* Note */}
                <input 
                  type="text" 
                  placeholder="备注一下喵... (可选)"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="w-full bg-white p-4 rounded-2xl cat-shadow focus:outline-none focus:ring-2 ring-cat-gold"
                />

                <button 
                  type="submit"
                  className="w-full bg-cat-black text-white py-5 rounded-3xl font-bold text-lg cat-shadow hover:scale-[1.02] active:scale-[0.98] transition-all"
                >
                  保存账单
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      {/* Balance Modal */}
      <AnimatePresence>
        {showBalanceModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowBalanceModal(false)}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative w-full max-w-sm bg-cat-cream rounded-[2.5rem] p-8 cat-shadow max-h-[80vh] overflow-y-auto no-scrollbar"
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-display">账户资产喵</h2>
                <button 
                  onClick={() => setIsAddingAccount(!isAddingAccount)}
                  className={cn(
                    "p-2 rounded-full transition-all",
                    isAddingAccount ? "bg-cat-pink text-white rotate-45" : "bg-cat-black text-white"
                  )}
                >
                  <Plus size={16} />
                </button>
              </div>

              {isAddingAccount && (
                <motion.div 
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  className="mb-6 p-4 bg-white rounded-2xl cat-shadow border-2 border-cat-gold/30"
                >
                  <p className="text-[10px] font-bold text-gray-400 uppercase mb-3">新增账户</p>
                  <div className="space-y-3">
                    <input 
                      type="text" 
                      placeholder="账户名称 (如: 招商银行)"
                      value={newAccountName}
                      onChange={(e) => setNewAccountName(e.target.value)}
                      className="w-full bg-gray-50 p-2 rounded-xl text-sm focus:outline-none ring-1 ring-gray-100"
                    />
                    <div className="flex gap-2 overflow-x-auto no-scrollbar py-1">
                      {Object.keys(ACCOUNT_ICONS).map(icon => (
                        <button
                          key={icon}
                          onClick={() => setNewAccountIcon(icon)}
                          className={cn(
                            "p-2 rounded-lg transition-all",
                            newAccountIcon === icon ? "bg-cat-black text-white" : "bg-gray-50 text-gray-400"
                          )}
                        >
                          {(ACCOUNT_ICONS as any)[icon]}
                        </button>
                      ))}
                    </div>
                    <button 
                      onClick={() => {
                        if (!newAccountName.trim()) return;
                        const newAcc = {
                          id: Date.now().toString(),
                          name: newAccountName,
                          balance: 0,
                          icon: newAccountIcon
                        };
                        setAccounts(prev => [...prev, newAcc]);
                        setNewAccountName('');
                        setIsAddingAccount(false);
                      }}
                      className="w-full bg-cat-black text-white py-2 rounded-xl text-xs font-bold"
                    >
                      确认添加喵
                    </button>
                  </div>
                </motion.div>
              )}

              <div className="space-y-4">
                {accountBalances.map(acc => (
                  <div key={acc.id} className="bg-white p-4 rounded-2xl cat-shadow">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className="text-cat-gold">{(ACCOUNT_ICONS as any)[acc.icon] || <Wallet size={16}/>}</span>
                        <span className="font-bold text-sm">{acc.name}</span>
                      </div>
                      <button 
                        onClick={() => setAccounts(accounts.filter(a => a.id !== acc.id))}
                        className="text-gray-300 hover:text-red-500"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-gray-400">初始:</span>
                      <input 
                        type="number" 
                        value={acc.balance}
                        onChange={(e) => {
                          const newAccs = [...accounts];
                          const idx = newAccs.findIndex(a => a.id === acc.id);
                          newAccs[idx].balance = parseFloat(e.target.value) || 0;
                          setAccounts(newAccs);
                        }}
                        className="flex-1 bg-gray-50 px-2 py-1 rounded text-sm font-bold focus:outline-none"
                      />
                    </div>
                    <p className="text-[10px] text-gray-400 mt-1">当前实时: ¥{acc.currentBalance.toFixed(2)}</p>
                  </div>
                ))}
              </div>

              <button 
                onClick={() => setShowBalanceModal(false)}
                className="w-full mt-6 bg-cat-black text-white py-4 rounded-2xl font-bold cat-shadow"
              >
                完成
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Settings Modal (AI Persona) */}
      <AnimatePresence>
        {showSettingsModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowSettingsModal(false)}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative w-full max-w-md bg-cat-cream rounded-[2.5rem] p-8 cat-shadow max-h-[90vh] overflow-y-auto no-scrollbar"
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-display flex items-center gap-2">
                  <Sparkles size={20} className="text-cat-gold" /> AI 角色设定
                </h2>
                <button 
                  onClick={() => {
                    const newPersona: AIPersona = {
                      id: crypto.randomUUID(),
                      name: '新角色',
                      personality: '你是一个新的AI助手...',
                      greeting: '你好喵！'
                    };
                    setPersonas([...personas, newPersona]);
                    setActivePersonaId(newPersona.id);
                  }}
                  className="p-2 bg-cat-black text-white rounded-full hover:scale-110 transition-transform"
                >
                  <Plus size={16} />
                </button>
              </div>
              
              <div className="space-y-6">
                {/* Persona Selector */}
                <div className="flex gap-2 overflow-x-auto no-scrollbar pb-2">
                  {personas.map(p => (
                    <button
                      key={p.id}
                      onClick={() => setActivePersonaId(p.id)}
                      className={cn(
                        "px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex items-center gap-2",
                        activePersonaId === p.id ? "bg-cat-black text-white" : "bg-white text-gray-400 cat-shadow"
                      )}
                    >
                      {p.name}
                      {p.id !== 'default' && (
                        <X 
                          size={12} 
                          className="hover:text-red-500" 
                          onClick={(e) => {
                            e.stopPropagation();
                            if (confirm('确定删除这个角色吗？')) {
                              setPersonas(personas.filter(pers => pers.id !== p.id));
                              if (activePersonaId === p.id) setActivePersonaId('default');
                            }
                          }}
                        />
                      )}
                    </button>
                  ))}
                </div>

                <div className="space-y-4 pt-4 border-t border-gray-100">
                  <div>
                    <label className="text-xs font-bold text-gray-400 uppercase ml-2">角色名字</label>
                    <input 
                      type="text" 
                      value={activePersona.name}
                      onChange={(e) => {
                        const newPersonas = personas.map(p => 
                          p.id === activePersonaId ? { ...p, name: e.target.value } : p
                        );
                        setPersonas(newPersonas);
                      }}
                      className="w-full bg-white p-3 rounded-xl mt-1 cat-shadow focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-gray-400 uppercase ml-2">性格设定 (Prompt)</label>
                    <textarea 
                      rows={4}
                      value={activePersona.personality}
                      onChange={(e) => {
                        const newPersonas = personas.map(p => 
                          p.id === activePersonaId ? { ...p, personality: e.target.value } : p
                        );
                        setPersonas(newPersonas);
                      }}
                      className="w-full bg-white p-3 rounded-xl mt-1 cat-shadow focus:outline-none text-sm"
                      placeholder="例如：你是一只毒舌的猫..."
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-gray-400 uppercase ml-2">开场白</label>
                    <input 
                      type="text" 
                      value={activePersona.greeting}
                      onChange={(e) => {
                        const newPersonas = personas.map(p => 
                          p.id === activePersonaId ? { ...p, greeting: e.target.value } : p
                        );
                        setPersonas(newPersonas);
                      }}
                      className="w-full bg-white p-3 rounded-xl mt-1 cat-shadow focus:outline-none text-sm"
                    />
                  </div>
                </div>
              </div>

              <div className="flex gap-3 mt-8">
                <button 
                  onClick={() => {
                    if (confirm('确定要重置所有角色吗？')) {
                      setPersonas([DEFAULT_PERSONA]);
                      setActivePersonaId(DEFAULT_PERSONA.id);
                    }
                  }}
                  className="flex-1 py-3 rounded-xl font-bold text-gray-400 hover:bg-gray-100"
                >
                  重置默认
                </button>
                <button 
                  onClick={() => setShowSettingsModal(false)}
                  className="flex-1 bg-cat-black text-white py-3 rounded-xl font-bold cat-shadow"
                >
                  保存设定
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
