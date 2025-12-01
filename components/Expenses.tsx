
import React, { useState, useMemo, useEffect } from 'react';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import { Expense, ExpenseCategoryItem, UserRole } from '../types';
import { getTodayStr } from '../utils';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';

const Expenses: React.FC = () => {
  const { expenses, expenseCategories, addExpense, updateExpense, deleteExpense, addExpenseCategory, updateExpenseCategory, deleteExpenseCategory, formatCurrency } = useData();
  const { user } = useAuth();
  
  const [showModal, setShowModal] = useState(false);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [filter, setFilter] = useState<'ALL' | string>('ALL');
  
  // Expense Form State
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [formData, setFormData] = useState({
    date: getTodayStr(),
    category: '',
    description: '',
    amount: 0
  });

  // Category Management State
  const [newCategoryName, setNewCategoryName] = useState('');
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [editCategoryName, setEditCategoryName] = useState('');

  // Set default category for form when categories load
  useEffect(() => {
    if (expenseCategories.length > 0 && !formData.category) {
      setFormData(prev => ({ ...prev, category: expenseCategories[0].name }));
    }
  }, [expenseCategories, formData.category]);

  const filteredExpenses = useMemo(() => {
    let result = [...expenses];
    if (filter !== 'ALL') {
        result = result.filter(e => e.category === filter);
    }
    // Sort by Date Descending
    return result.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [expenses, filter]);

  const totalExpense = useMemo(() => {
    return filteredExpenses.reduce((acc, curr) => acc + curr.amount, 0);
  }, [filteredExpenses]);

  // Chart Data
  const chartData = useMemo(() => {
    const counts = expenses.reduce((acc, curr) => {
        acc[curr.category] = (acc[curr.category] || 0) + curr.amount;
        return acc;
    }, {} as Record<string, number>);
    
    return Object.keys(counts).map(key => ({ name: key, value: counts[key] }));
  }, [expenses]);

  const COLORS = ['#10b981', '#ef4444', '#f59e0b', '#3b82f6', '#8b5cf6', '#ec4899', '#6366f1', '#14b8a6'];

  const openModal = (expense?: Expense) => {
    if (expense) {
        setEditingExpense(expense);
        setFormData({
            date: expense.date,
            category: expense.category,
            description: expense.description,
            amount: expense.amount
        });
    } else {
        setEditingExpense(null);
        setFormData({
            date: getTodayStr(),
            category: expenseCategories.length > 0 ? expenseCategories[0].name : '',
            description: '',
            amount: 0
        });
    }
    setShowModal(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (editingExpense) {
        updateExpense({
            ...editingExpense,
            ...formData
        });
    } else {
        addExpense({
            date: formData.date,
            category: formData.category,
            description: formData.description,
            amount: formData.amount
        });
    }
    
    setShowModal(false);
  };

  // Category Management Handlers
  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (newCategoryName.trim()) {
      addExpenseCategory(newCategoryName.trim());
      setNewCategoryName('');
    }
  };

  const startEditCategory = (cat: ExpenseCategoryItem) => {
    setEditingCategoryId(cat.id);
    setEditCategoryName(cat.name);
  };

  const saveEditCategory = (id: string) => {
    if (editCategoryName.trim()) {
      updateExpenseCategory(id, editCategoryName.trim());
      setEditingCategoryId(null);
    }
  };

  const handleDeleteCategory = (id: string) => {
    if (window.confirm("Delete this category? Existing expenses with this category will remain unchanged.")) {
      deleteExpenseCategory(id);
    }
  };

  return (
    <div className="space-y-6">
       <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <h1 className="text-2xl font-bold text-gray-800">Operational Expenses</h1>
          <div className="flex gap-3">
            {(user?.role === UserRole.ADMIN || user?.role === UserRole.MANAGER) && (
              <button 
                onClick={() => setShowCategoryModal(true)}
                className="bg-white text-indigo-600 border border-indigo-200 px-4 py-2 rounded-lg hover:bg-indigo-50 shadow-sm flex items-center gap-2 text-sm font-medium"
              >
                <span>🏷️</span> Manage Categories
              </button>
            )}
            <button 
              onClick={() => openModal()}
              className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 shadow-sm flex items-center gap-2 text-sm font-medium"
            >
              <span>+</span> Record Expense
            </button>
          </div>
       </div>

       <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
           {/* Summary Card */}
           <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex flex-col justify-between">
               <div>
                  <p className="text-sm text-gray-500 mb-1">Total Expenses (Selected)</p>
                  <h2 className="text-3xl font-bold text-gray-800 truncate" title={formatCurrency(totalExpense)}>
                      {formatCurrency(totalExpense)}
                  </h2>
               </div>
               <div className="mt-4">
                  <div className="text-xs text-gray-400">Top Category</div>
                  {chartData.length > 0 ? (
                      <div className="font-semibold text-gray-700 truncate">
                          {chartData.sort((a,b) => b.value - a.value)[0].name}
                      </div>
                  ) : <span className="text-gray-400">-</span>}
               </div>
           </div>

           {/* Distribution Chart */}
           <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 md:col-span-2 flex flex-col">
               <h3 className="text-sm font-semibold text-gray-600 mb-2">Cost Distribution</h3>
               <div className="flex-1 h-32 w-full min-w-0">
                  <ResponsiveContainer width="99%" height="100%">
                      <PieChart>
                          <Pie
                            data={chartData}
                            cx="50%"
                            cy="50%"
                            innerRadius={40}
                            outerRadius={60}
                            fill="#8884d8"
                            paddingAngle={5}
                            dataKey="value"
                          >
                            {chartData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip formatter={(val: number) => formatCurrency(val)} />
                      </PieChart>
                  </ResponsiveContainer>
               </div>
               <div className="flex flex-wrap gap-3 text-xs justify-center mt-2">
                   {chartData.map((d, i) => (
                       <div key={d.name} className="flex items-center gap-1">
                           <div className="w-2 h-2 rounded-full" style={{background: COLORS[i % COLORS.length]}}></div>
                           <span>{d.name}</span>
                       </div>
                   ))}
               </div>
           </div>
       </div>

       <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
           <div className="p-4 border-b border-gray-100 flex items-center gap-4 overflow-x-auto">
               <span className="text-sm font-medium text-gray-600 whitespace-nowrap">Filter:</span>
               <div className="flex gap-2">
                   <button 
                     onClick={() => setFilter('ALL')}
                     className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors whitespace-nowrap ${filter === 'ALL' ? 'bg-indigo-600 text-white border-indigo-600' : 'text-gray-600 border-gray-200 hover:bg-gray-50'}`}
                   >
                       All
                   </button>
                   {expenseCategories.map(cat => (
                       <button
                         key={cat.id}
                         onClick={() => setFilter(cat.name)}
                         className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors whitespace-nowrap ${filter === cat.name ? 'bg-indigo-600 text-white border-indigo-600' : 'text-gray-600 border-gray-200 hover:bg-gray-50'}`}
                       >
                           {cat.name}
                       </button>
                   ))}
               </div>
           </div>
           
           <table className="w-full text-left text-sm">
               <thead className="bg-gray-50 text-gray-600 border-b border-gray-100">
                   <tr>
                       <th className="px-6 py-4 font-semibold">Date</th>
                       <th className="px-6 py-4 font-semibold">Description</th>
                       <th className="px-6 py-4 font-semibold">Category</th>
                       <th className="px-6 py-4 font-semibold">Recorded By</th>
                       <th className="px-6 py-4 font-semibold text-right">Amount</th>
                       <th className="px-6 py-4 font-semibold text-right">Actions</th>
                   </tr>
               </thead>
               <tbody className="divide-y divide-gray-100">
                   {filteredExpenses.length === 0 ? (
                       <tr>
                           <td colSpan={6} className="px-6 py-8 text-center text-gray-400">No expense records found.</td>
                       </tr>
                   ) : (
                       filteredExpenses.map(item => (
                           <tr key={item.id} className="hover:bg-gray-50">
                               <td className="px-6 py-4 text-gray-500 whitespace-nowrap">{item.date}</td>
                               <td className="px-6 py-4 font-medium text-gray-800">{item.description}</td>
                               <td className="px-6 py-4">
                                   <span className="px-2 py-1 rounded bg-gray-100 text-xs font-medium text-gray-600">{item.category}</span>
                               </td>
                               <td className="px-6 py-4 text-gray-500 text-xs">{item.recordedBy}</td>
                               <td className="px-6 py-4 text-right font-bold text-gray-800">{formatCurrency(item.amount)}</td>
                               <td className="px-6 py-4 text-right space-x-2">
                                   <button 
                                     onClick={() => openModal(item)}
                                     className="text-indigo-500 hover:text-indigo-700 p-1"
                                     title="Edit"
                                   >
                                       ✏️
                                   </button>
                                   <button 
                                     onClick={() => { if(window.confirm('Delete this expense record?')) deleteExpense(item.id); }}
                                     className="text-gray-400 hover:text-red-600 p-1"
                                     title="Delete"
                                   >
                                       🗑️
                                   </button>
                               </td>
                           </tr>
                       ))
                   )}
               </tbody>
           </table>
       </div>

       {/* Record Expense Modal */}
       {showModal && (
           <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
               <div className="bg-white rounded-xl shadow-xl max-w-sm w-full p-6 animate-fade-in">
                   <h3 className="text-lg font-bold mb-4">{editingExpense ? 'Edit Expense' : 'Record New Expense'}</h3>
                   <form onSubmit={handleSubmit} className="space-y-4">
                       <div>
                           <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
                           <input 
                             type="date" required 
                             value={formData.date} onChange={e => setFormData({...formData, date: e.target.value})}
                             className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                           />
                       </div>
                       <div>
                           <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                           <select 
                             value={formData.category} 
                             onChange={e => setFormData({...formData, category: e.target.value})}
                             className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                           >
                               <option value="" disabled>Select Category</option>
                               {expenseCategories.map(cat => <option key={cat.id} value={cat.name}>{cat.name}</option>)}
                           </select>
                       </div>
                       <div>
                           <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                           <input 
                             type="text" required 
                             placeholder="e.g. Monthly Internet Bill"
                             value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})}
                             className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                           />
                       </div>
                       <div>
                           <label className="block text-sm font-medium text-gray-700 mb-1">Amount (Base USD)</label>
                           <div className="relative">
                               <span className="absolute left-3 top-2 text-gray-400">$</span>
                               <input 
                                 type="number" required min="0" step="0.01"
                                 value={formData.amount} onChange={e => setFormData({...formData, amount: parseFloat(e.target.value)})}
                                 className="w-full pl-6 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                               />
                           </div>
                       </div>
                       <div className="flex gap-3 pt-2">
                           <button type="button" onClick={() => setShowModal(false)} className="flex-1 py-2 bg-gray-100 text-gray-700 rounded-lg">Cancel</button>
                           <button type="submit" className="flex-1 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 shadow-sm">Save</button>
                       </div>
                   </form>
               </div>
           </div>
       )}

       {/* Category Management Modal */}
       {showCategoryModal && (
           <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
               <div className="bg-white rounded-xl shadow-xl max-w-sm w-full p-6 animate-fade-in flex flex-col max-h-[80vh]">
                   <div className="flex justify-between items-center mb-4">
                       <h3 className="text-lg font-bold">Manage Categories</h3>
                       <button onClick={() => setShowCategoryModal(false)} className="text-gray-400 hover:text-gray-600">✕</button>
                   </div>

                   {/* Add New Category */}
                   <form onSubmit={handleAddCategory} className="flex gap-2 mb-4">
                       <input 
                           type="text" 
                           placeholder="New Category Name"
                           value={newCategoryName}
                           onChange={e => setNewCategoryName(e.target.value)}
                           className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
                           required
                       />
                       <button 
                           type="submit"
                           className="bg-indigo-600 text-white px-3 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700"
                       >
                           Add
                       </button>
                   </form>

                   {/* Category List */}
                   <div className="overflow-y-auto flex-1 space-y-2 pr-1">
                       {expenseCategories.map(cat => (
                           <div key={cat.id} className="flex items-center justify-between p-2 bg-gray-50 rounded border border-gray-100 group">
                               {editingCategoryId === cat.id ? (
                                   <div className="flex gap-2 flex-1">
                                       <input 
                                           type="text" 
                                           value={editCategoryName}
                                           onChange={e => setEditCategoryName(e.target.value)}
                                           className="flex-1 px-2 py-1 border border-indigo-300 rounded text-sm focus:outline-none"
                                           autoFocus
                                       />
                                       <button onClick={() => saveEditCategory(cat.id)} className="text-green-600 text-xs font-bold hover:bg-green-50 px-2 rounded">✓</button>
                                       <button onClick={() => setEditingCategoryId(null)} className="text-gray-500 text-xs hover:bg-gray-200 px-2 rounded">✕</button>
                                   </div>
                               ) : (
                                   <>
                                       <span className="text-sm text-gray-700 font-medium">{cat.name}</span>
                                       <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                           <button 
                                               onClick={() => startEditCategory(cat)}
                                               className="text-indigo-500 hover:text-indigo-700 p-1 rounded hover:bg-indigo-50"
                                               title="Rename"
                                           >
                                               ✏️
                                           </button>
                                           <button 
                                               onClick={() => handleDeleteCategory(cat.id)}
                                               className="text-gray-400 hover:text-red-600 p-1 rounded hover:bg-red-50"
                                               title="Delete"
                                           >
                                               🗑️
                                           </button>
                                       </div>
                                   </>
                               )}
                           </div>
                       ))}
                   </div>
                   
                   <div className="mt-4 pt-4 border-t border-gray-100 text-right">
                       <button onClick={() => setShowCategoryModal(false)} className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm">Close</button>
                   </div>
               </div>
           </div>
       )}
    </div>
  );
};

export default Expenses;
