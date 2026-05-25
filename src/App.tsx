/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useMemo } from 'react';
import { 
  Milk, 
  Users, 
  LayoutDashboard, 
  FileText, 
  Plus, 
  Search, 
  Trash2, 
  Edit2, 
  ChevronRight,
  TrendingUp,
  Calendar,
  Sparkles,
  Loader2,
  AlertCircle,
  History
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useDairyStore, Customer, Delivery } from './store';
import { cn, formatCurrency, formatDate } from './lib/utils';
import { format, startOfMonth, endOfMonth, isWithinInterval, parseISO } from 'date-fns';
import { generateDairySummary } from './services/aiService';

type Tab = 'dashboard' | 'customers' | 'inventory' | 'records';

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>('dashboard');
  const { customers, deliveries, addCustomer, updateCustomer, deleteCustomer, logDelivery } = useDairyStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddCustomer, setShowAddCustomer] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [selectedDate, setSelectedDate] = useState(formatDate(new Date()));
  const [selectedSession, setSelectedSession] = useState<'morning' | 'evening'>('morning');
  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  // Local state for the daily form entries
  const [dailyForm, setDailyForm] = useState<Record<string, number>>({});

  // Sync dailyForm with existing deliveries when date or session changes
  useMemo(() => {
    const initialForm: Record<string, number> = {};
    customers.forEach(customer => {
      const existing = deliveries.find(d => 
        d.customerId === customer.id && 
        d.date === selectedDate && 
        d.session === selectedSession
      );
      initialForm[customer.id] = existing ? existing.quantity : customer.defaultQuantity;
    });
    setDailyForm(initialForm);
  }, [selectedDate, selectedSession, customers, deliveries]);

  // Stats
  const stats = useMemo(() => {
    const today = selectedDate;
    const todayDeliveries = deliveries.filter(d => d.date === today);
    const totalLitersToday = todayDeliveries.reduce((sum, d) => sum + d.quantity, 0);
    const totalRevenueToday = todayDeliveries.reduce((sum, d) => sum + d.totalAmount, 0);
    const activeCustomers = customers.filter(c => c.active).length;

    return { totalLitersToday, totalRevenueToday, activeCustomers };
  }, [deliveries, customers, selectedDate]);

  const filteredCustomers = customers.filter(c => 
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    c.phone.includes(searchTerm)
  );

  const handleLogDelivery = (customerId: string, quantity: number, session: 'morning' | 'evening' = selectedSession) => {
    const customer = customers.find(c => c.id === customerId);
    if (!customer) return;

    logDelivery({
      customerId,
      date: selectedDate,
      session,
      quantity,
      priceAtTime: customer.pricePerLiter,
    });
  };

  const handleGenerateAiSummary = async () => {
    setIsGeneratingAi(true);
    const summary = await generateDairySummary(customers, deliveries);
    setAiSummary(summary);
    setIsGeneratingAi(false);
  };

  const handleSaveAll = async () => {
    setIsSaving(true);
    // Log each entry from the form
    Object.entries(dailyForm).forEach(([customerId, quantity]) => {
      handleLogDelivery(customerId, quantity);
    });
    
    setTimeout(() => {
      setIsSaving(false);
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
    }, 600);
  };

  return (

    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 font-sans selection:bg-indigo-100 selection:text-indigo-900">
      {/* Sidebar */}
      <aside className="fixed left-0 top-0 h-full w-64 bg-white border-r border-slate-200 p-6 flex flex-col gap-8 z-40">
        <div className="flex items-center gap-3 px-2">
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-100">
            <Milk size={24} />
          </div>
          <span className="font-bold text-xl tracking-tight">DairyTrack</span>
        </div>

        <nav className="flex flex-col gap-1">
          <NavItem 
            active={activeTab === 'dashboard'} 
            onClick={() => setActiveTab('dashboard')}
            icon={<LayoutDashboard size={20} />}
            label="Home"
          />
          <NavItem 
            active={activeTab === 'customers'} 
            onClick={() => setActiveTab('customers')}
            icon={<Users size={20} />}
            label="Customers"
          />
          <NavItem 
            active={activeTab === 'inventory'} 
            onClick={() => setActiveTab('inventory')}
            icon={<Milk size={20} />}
            label="Inventory Entry"
          />
          <NavItem 
            active={activeTab === 'records'} 
            onClick={() => setActiveTab('records')}
            icon={<History size={20} />}
            label="Daily Reports"
          />
        </nav>

        <div className="mt-auto px-2">
          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Need Help?</p>
            <p className="text-sm text-slate-600 leading-relaxed">
              Log daily milk deliveries and manage your customers with ease.
            </p>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="pl-64 min-h-screen">
        <header className="h-20 bg-white/80 backdrop-blur-md border-bottom border-slate-200 sticky top-0 px-8 flex items-center justify-between z-30">
          <div>
            <h1 className="text-xl font-bold capitalize">{activeTab}</h1>
             <p className="text-sm text-slate-500">
              {activeTab === 'dashboard' ? 'Milk collection overview' : 
               activeTab === 'customers' ? 'Manage customer profiles' : 
               activeTab === 'inventory' ? 'Add daily milk collection' :
               'Day & Date wise milk reports'}
            </p>
          </div>

          <div className="flex items-center gap-4">
            {(activeTab === 'dashboard' || activeTab === 'inventory' || activeTab === 'records') && (
              <input 
                type="date" 
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="px-4 py-2 bg-slate-100 border-none rounded-lg text-sm font-medium focus:ring-2 focus:ring-indigo-500 outline-none"
              />
            )}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <input 
                type="text" 
                placeholder="Search..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 pr-4 py-2 bg-slate-100 border-none rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none w-64"
              />
            </div>
            {activeTab === 'customers' && (
              <button 
                onClick={() => setShowAddCustomer(true)}
                className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-semibold hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-100"
              >
                <Plus size={18} />
                Add Customer
              </button>
            )}
          </div>
        </header>

        <div className="p-8 max-w-6xl mx-auto">
          <AnimatePresence mode="wait">
            {activeTab === 'dashboard' && (
              <motion.div 
                key="dashboard"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-8"
              >
                {/* Stats Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <StatCard 
                    label="Collection Today" 
                    value={`${stats.totalLitersToday} L`}
                    icon={<Milk className="text-indigo-600" />}
                    trend="In liters"
                  />
                  <StatCard 
                    label="Total Registered Customers" 
                    value={customers.length}
                    icon={<Users className="text-blue-600" />}
                    trend="Active Profiles"
                  />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                   {/* Quick Action Card */}
                   <div className="bg-gradient-to-br from-indigo-600 to-indigo-800 rounded-3xl p-8 text-white shadow-xl shadow-indigo-100 flex flex-col justify-between">
                     <div>
                       <h3 className="text-2xl font-bold mb-2">Inventory Entry</h3>
                       <p className="text-indigo-100 text-sm mb-6">Start logging milk for your customers for today's {selectedSession} session.</p>
                     </div>
                     <button 
                       onClick={() => setActiveTab('inventory')}
                       className="w-full bg-white text-indigo-600 py-4 rounded-2xl font-bold hover:bg-indigo-50 transition-all flex items-center justify-center gap-2"
                     >
                       <Plus size={20} />
                       Add New Entry
                     </button>
                   </div>

                   {/* Stats summary list */}
                   <div className="bg-white rounded-3xl border border-slate-200 p-8 shadow-sm">
                     <h3 className="text-lg font-bold mb-4">Quick Summary</h3>
                     <div className="space-y-4">
                        <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl">
                          <span className="text-slate-500 font-medium">Morning Total</span>
                          <span className="font-black text-indigo-600">
                            {deliveries.filter(d => d.date === selectedDate && d.session === 'morning').reduce((s,d) => s+d.quantity, 0)} L
                          </span>
                        </div>
                        <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl">
                          <span className="text-slate-500 font-medium">Evening Total</span>
                          <span className="font-black text-indigo-600">
                             {deliveries.filter(d => d.date === selectedDate && d.session === 'evening').reduce((s,d) => s+d.quantity, 0)} L
                          </span>
                        </div>
                     </div>
                   </div>
                </div>

                <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center">
                  <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center text-indigo-500 mx-auto mb-4">
                    <History size={32} />
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 mb-2">View Reports</h3>
                  <p className="text-slate-500 max-w-sm mx-auto mb-6">
                    See your detailed morning and evening history in the Daily Reports section.
                  </p>
                  <button 
                    onClick={() => setActiveTab('records')}
                    className="px-8 py-3 bg-slate-100 text-slate-700 rounded-xl font-bold hover:bg-slate-200 transition-all"
                  >
                    Open Reports
                  </button>
                </div>
              </motion.div>
            )}

            {activeTab === 'inventory' && (
              <motion.div 
                key="inventory"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="max-w-2xl mx-auto"
              >
                <div className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden p-8">
                  <div className="flex items-center gap-4 mb-8">
                    <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center text-white">
                      <Plus size={24} />
                    </div>
                    <div>
                      <h2 className="text-2xl font-bold">New Milk Entry</h2>
                      <p className="text-slate-500">Record milk collection for a customer</p>
                    </div>
                  </div>

                  <form 
                    onSubmit={(e) => {
                      e.preventDefault();
                      const formData = new FormData(e.currentTarget);
                      const customerId = formData.get('customerId') as string;
                      const liters = parseFloat(formData.get('liters') as string);
                      if (customerId && !isNaN(liters)) {
                        handleLogDelivery(customerId, liters);
                        e.currentTarget.reset();
                        setShowSuccess(true);
                        setTimeout(() => setShowSuccess(false), 3000);
                      }
                    }}
                    className="space-y-6"
                  >
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <label className="text-sm font-bold text-slate-700 ml-1">Select Customer</label>
                        <select 
                          name="customerId" 
                          required
                          className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-4 focus:ring-indigo-100 focus:border-indigo-500 outline-none transition-all font-medium appearance-none"
                        >
                          <option value="">-- Choose Customer --</option>
                          {customers.map(c => (
                            <option key={c.id} value={c.id}>{c.name} ({c.phone})</option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-2">
                        <label className="text-sm font-bold text-slate-700 ml-1">Shift / Session</label>
                        <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 p-1.5 rounded-xl">
                          <button 
                            type="button"
                            onClick={() => setSelectedSession('morning')}
                            className={cn(
                              "flex-1 px-4 py-2 rounded-lg text-xs font-bold transition-all",
                              selectedSession === 'morning' ? "bg-white text-indigo-600 shadow-sm" : "text-slate-500 hover:text-slate-700"
                            )}
                          >
                            Morning
                          </button>
                          <button 
                            type="button"
                            onClick={() => setSelectedSession('evening')}
                            className={cn(
                              "flex-1 px-4 py-2 rounded-lg text-xs font-bold transition-all",
                              selectedSession === 'evening' ? "bg-white text-indigo-600 shadow-sm" : "text-slate-500 hover:text-slate-700"
                            )}
                          >
                            Evening
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-bold text-slate-700 ml-1">Milk Quantity (in Liters)</label>
                      <input 
                        name="liters" 
                        type="number" 
                        step="0.1" 
                        required 
                        placeholder="0.0"
                        className="w-full px-6 py-4 bg-slate-50 border border-slate-200 rounded-2xl text-2xl font-bold focus:ring-4 focus:ring-indigo-100 focus:border-indigo-500 outline-none transition-all placeholder:text-slate-300"
                      />
                    </div>

                    <div className="pt-4">
                      <button 
                        type="submit"
                        className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-bold text-lg hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100 active:scale-95 flex items-center justify-center gap-2"
                      >
                        <FileText size={20} />
                        Save Milk Collection
                      </button>
                    </div>
                  </form>

                  <AnimatePresence>
                    {showSuccess && (
                      <motion.div 
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className="mt-6 p-4 bg-emerald-50 border border-emerald-100 rounded-2xl flex items-center gap-3 text-emerald-700 font-bold justify-center"
                      >
                        <AlertCircle size={20} />
                        Milk record saved successfully!
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </motion.div>
            )}

            {activeTab === 'records' && (
              <motion.div 
                key="records"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-12"
              >
                {/* Date-wise Detailed Reports */}
                {Array.from(new Set(deliveries.map(d => d.date)))
                  .sort((a, b) => b.localeCompare(a)) // Sort by date descending
                  .map(date => {
                    const dayEntries = deliveries.filter(d => d.date === date);
                    const morningEntries = dayEntries.filter(d => d.session === 'morning');
                    const eveningEntries = dayEntries.filter(d => d.session === 'evening');
                    const dayTotal = dayEntries.reduce((s, d) => s + d.quantity, 0);

                    return (
                      <div key={date} className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
                        <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                          <div className="flex items-center gap-4">
                            <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center text-indigo-600 border border-slate-200 shadow-sm">
                              <Calendar size={20} />
                            </div>
                            <div>
                              <h3 className="font-black text-slate-900 text-lg">{format(parseISO(date), 'MMMM dd, yyyy')}</h3>
                              <p className="text-xs text-slate-500 uppercase font-bold tracking-widest">{format(parseISO(date), 'EEEE')}</p>
                            </div>
                          </div>
                          <div className="bg-indigo-600 text-white px-5 py-2 rounded-2xl text-center">
                            <p className="text-[10px] uppercase font-bold opacity-80 tracking-tighter">Day Total</p>
                            <p className="text-xl font-black leading-none">{dayTotal.toFixed(1)} L</p>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-100">
                          {/* Morning Column */}
                          <div className="p-6">
                            <div className="flex items-center gap-2 mb-4 text-amber-600">
                              <div className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                              <h4 className="font-bold uppercase text-[10px] tracking-[0.2em]">Morning Session</h4>
                              <span className="ml-auto text-[10px] font-black bg-amber-50 px-2 py-0.5 rounded text-amber-700">
                                {morningEntries.reduce((s,d) => s+d.quantity, 0).toFixed(1)}L
                              </span>
                            </div>
                            <div className="space-y-2">
                              {morningEntries.length > 0 ? morningEntries.map(entry => {
                                const customer = customers.find(c => c.id === entry.customerId);
                                return (
                                  <div key={entry.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl hover:bg-slate-100 transition-colors">
                                    <span className="text-sm font-semibold text-slate-700">{customer?.name || 'Deleted Customer'}</span>
                                    <span className="text-sm font-black text-slate-900">{entry.quantity} <span className="text-[10px] font-bold text-slate-400">LT</span></span>
                                  </div>
                                );
                              }) : (
                                <p className="text-center py-4 text-xs text-slate-400 italic">No morning entries</p>
                              )}
                            </div>
                          </div>

                          {/* Evening Column */}
                          <div className="p-6">
                            <div className="flex items-center gap-2 mb-4 text-indigo-600">
                              <div className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
                              <h4 className="font-bold uppercase text-[10px] tracking-[0.2em]">Evening Session</h4>
                              <span className="ml-auto text-[10px] font-black bg-indigo-50 px-2 py-0.5 rounded text-indigo-700">
                                {eveningEntries.reduce((s,d) => s+d.quantity, 0).toFixed(1)}L
                              </span>
                            </div>
                            <div className="space-y-2">
                              {eveningEntries.length > 0 ? eveningEntries.map(entry => {
                                const customer = customers.find(c => c.id === entry.customerId);
                                return (
                                  <div key={entry.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl hover:bg-slate-100 transition-colors">
                                    <span className="text-sm font-semibold text-slate-700">{customer?.name || 'Deleted Customer'}</span>
                                    <span className="text-sm font-black text-slate-900">{entry.quantity} <span className="text-[10px] font-bold text-slate-400">LT</span></span>
                                  </div>
                                );
                              }) : (
                                <p className="text-center py-4 text-xs text-slate-400 italic">No evening entries</p>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })
                }

                {deliveries.length === 0 && (
                  <div className="bg-white rounded-3xl p-16 text-center border-2 border-dashed border-slate-200">
                    <div className="w-20 h-20 bg-slate-50 rounded-3xl flex items-center justify-center text-slate-300 mx-auto mb-6">
                      <History size={40} />
                    </div>
                    <h3 className="text-xl font-bold text-slate-900 mb-2">No Collection Data</h3>
                    <p className="text-slate-500 max-w-sm mx-auto">
                      Daily reports will appear here once you start adding collection records in the inventory section.
                    </p>
                  </div>
                )}
              </motion.div>
            )}

            {activeTab === 'customers' && (
              <motion.div 
                key="customers"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
              >
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredCustomers.map(customer => (
                    <div key={customer.id} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all group relative">
                      <div className="flex items-start justify-between mb-4">
                        <div className="w-12 h-12 bg-slate-100 rounded-xl flex items-center justify-center text-slate-500 font-bold group-hover:bg-indigo-50 group-hover:text-indigo-600 transition-colors">
                          {customer.name.charAt(0)}
                        </div>
                        <div className="flex gap-2">
                          <button 
                            onClick={() => setEditingCustomer(customer)}
                            className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                          >
                            <Edit2 size={16} />
                          </button>
                          <button 
                            onClick={() => deleteCustomer(customer.id)}
                            className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>
                      <h4 className="font-bold text-lg mb-1">{customer.name}</h4>
                      <div className="space-y-2 mt-4">
                         <div className="flex items-center gap-2 text-sm text-slate-600">
                           <History size={14} className="text-slate-400" />
                           {customer.phone}
                         </div>
                         <div className="flex items-start gap-2 text-sm text-slate-500">
                           <AlertCircle size={14} className="text-slate-400 mt-0.5 shrink-0" />
                           <p className="line-clamp-2">{customer.address}</p>
                         </div>
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {activeTab === 'billing' && (
              <motion.div 
                key="billing"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="space-y-6"
              >
                {/* AI Insights Section */}
                <div className="bg-gradient-to-br from-indigo-600 to-violet-700 rounded-3xl p-8 text-white shadow-xl shadow-indigo-200 relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-8 opacity-10">
                    <Sparkles size={120} />
                  </div>
                  <div className="relative z-10">
                    <div className="flex items-center justify-between mb-6">
                      <div>
                        <h3 className="text-2xl font-bold mb-2">Dairy AI Insights</h3>
                        <p className="text-indigo-100 text-sm max-w-lg">
                          Get professional suggestions based on your delivery patterns and business performance this month.
                        </p>
                      </div>
                      <button 
                        onClick={handleGenerateAiSummary}
                        disabled={isGeneratingAi}
                        className="bg-white text-indigo-600 px-6 py-3 rounded-xl font-bold flex items-center gap-2 hover:bg-slate-50 transition-all disabled:opacity-50"
                      >
                        {isGeneratingAi ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}
                        {isGeneratingAi ? 'Analyzing...' : 'Generate Insights'}
                      </button>
                    </div>

                    <AnimatePresence>
                      {aiSummary && (
                        <motion.div 
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20"
                        >
                          <div className="prose prose-invert prose-sm max-w-none">
                            <ul className="grid grid-cols-1 md:grid-cols-2 gap-4 list-none m-0 p-0">
                              {aiSummary.split('\n').filter(line => line.trim().startsWith('-') || line.trim().startsWith('*') || /^\d\./.test(line.trim())).map((point, idx) => (
                                <li key={idx} className="flex gap-3 items-start bg-white/5 p-3 rounded-lg border border-white/5 m-0">
                                  <div className="mt-1 w-1.5 h-1.5 bg-indigo-300 rounded-full shrink-0" />
                                  <span className="text-white/90 leading-snug">{point.replace(/^[*-\d.]\s*/, '')}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">

                  <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/30">
                    <h2 className="font-bold text-lg">Monthly Billing Summary</h2>
                    <div className="flex items-center gap-2 text-sm font-medium text-slate-600">
                      <Calendar size={16} />
                      {format(new Date(), 'MMMM yyyy')}
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50/50 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                          <th className="px-6 py-4">Customer</th>
                          <th className="px-6 py-4">Total Liters</th>
                          <th className="px-6 py-4">Avg Price</th>
                          <th className="px-6 py-4">Amount Due</th>
                          <th className="px-6 py-4">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {customers.map(customer => {
                          const monthStart = startOfMonth(new Date());
                          const monthEnd = endOfMonth(new Date());
                          const monthDeliveries = deliveries.filter(d => 
                            d.customerId === customer.id && 
                            isWithinInterval(parseISO(d.date), { start: monthStart, end: monthEnd })
                          );
                          const totalLiters = monthDeliveries.reduce((sum, d) => sum + d.quantity, 0);
                          const totalAmount = monthDeliveries.reduce((sum, d) => sum + d.totalAmount, 0);

                          return (
                            <tr key={customer.id} className="hover:bg-slate-50/50 transition-colors">
                              <td className="px-6 py-4 font-semibold">{customer.name}</td>
                              <td className="px-6 py-4 text-sm font-mono">{totalLiters.toFixed(2)} L</td>
                              <td className="px-6 py-4 text-sm">{formatCurrency(customer.pricePerLiter)}</td>
                              <td className="px-6 py-4 font-bold text-emerald-600">{formatCurrency(totalAmount)}</td>
                              <td className="px-6 py-4">
                                <button className="text-xs font-bold text-slate-500 hover:text-indigo-600 hover:bg-white border border-transparent hover:border-slate-200 px-3 py-1.5 rounded-lg transition-all">
                                  View Details
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </motion.div>
            )}


          </AnimatePresence>
        </div>
      </main>

      {/* Modals */}
      {(showAddCustomer || editingCustomer) && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-[100]">
          <motion.div 
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="bg-white w-full max-w-md rounded-3xl p-8 shadow-2xl relative"
          >
            <h2 className="text-2xl font-bold mb-6">
              {editingCustomer ? 'Edit Customer' : 'Add New Customer'}
            </h2>
            <form onSubmit={(e) => {
              e.preventDefault();
              const formData = new FormData(e.currentTarget);
              const data = {
                name: formData.get('name') as string,
                phone: formData.get('phone') as string,
                address: formData.get('address') as string,
                defaultQuantity: parseFloat(formData.get('defaultQuantity') as string),
                pricePerLiter: parseFloat(formData.get('pricePerLiter') as string),
              };

              if (editingCustomer) {
                updateCustomer(editingCustomer.id, data);
              } else {
                addCustomer(data);
              }
              setShowAddCustomer(false);
              setEditingCustomer(null);
            }} className="space-y-4">
      <div>
                <label className="block text-xs font-bold text-slate-400 uppercase mb-1.5 ml-1">Full Name</label>
                <input 
                  autoFocus
                  name="name" 
                  defaultValue={editingCustomer?.name}
                  required 
                  placeholder="e.g. Rahul Sharma"
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-4 focus:ring-indigo-100 focus:border-indigo-500 outline-none transition-all font-medium" 
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase mb-1.5 ml-1">Mobile Number</label>
                <input 
                  name="phone" 
                  defaultValue={editingCustomer?.phone}
                  required 
                  placeholder="10-digit mobile number"
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-4 focus:ring-indigo-100 focus:border-indigo-500 outline-none transition-all font-medium" 
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase mb-1.5 ml-1">Address</label>
                <textarea 
                  name="address" 
                  defaultValue={editingCustomer?.address}
                  required 
                  rows={3}
                  placeholder="Full address details..."
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-4 focus:ring-indigo-100 focus:border-indigo-500 outline-none transition-all font-medium" 
                />
              </div>

              {/* Hidden defaults since rate is not required */}
              <input type="hidden" name="defaultQuantity" value="0" />
              <input type="hidden" name="pricePerLiter" value="0" />

              <div className="pt-4 flex gap-3">
                <button 
                  type="button"
                  onClick={() => {
                    setShowAddCustomer(false);
                    setEditingCustomer(null);
                  }}
                  className="flex-1 py-3 bg-slate-100 text-slate-600 rounded-xl font-bold hover:bg-slate-200 transition-colors"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="flex-[2] py-3 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-100"
                >
                  {editingCustomer ? 'Update' : 'Save Customer'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}

function NavItem({ active, onClick, icon, label }: { active: boolean, onClick: () => void, icon: React.ReactNode, label: string }) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all group w-full text-left",
        active 
          ? "bg-indigo-50 text-indigo-700" 
          : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
      )}
    >
      <span className={cn(
        "transition-colors",
        active ? "text-indigo-600" : "text-slate-400 group-hover:text-slate-900"
      )}>
        {icon}
      </span>
      {label}
      {active && (
        <motion.div 
          layoutId="active-indicator"
          className="ml-auto w-1.5 h-1.5 bg-indigo-600 rounded-full"
        />
      )}
    </button>
  );
}

function StatCard({ label, value, icon, trend }: { label: string, value: string | number, icon: React.ReactNode, trend: string }) {
  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm relative overflow-hidden group">
      <div className="absolute top-0 left-0 w-1 h-full bg-slate-100 group-hover:bg-indigo-500 transition-colors" />
      <div className="flex items-center justify-between mb-4">
        <div className="p-3 bg-slate-50 rounded-xl">
          {icon}
        </div>
        <div className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full flex items-center gap-1">
          <ChevronRight size={12} className="-rotate-90" />
          {trend}
        </div>
      </div>
      <p className="text-sm font-semibold text-slate-500 mb-1">{label}</p>
      <div className="text-3xl font-bold tracking-tight">{value}</div>
    </div>
  );
}

