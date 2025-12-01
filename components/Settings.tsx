
import React, { useState } from 'react';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import { UserRole, RoomCategory, User, ServiceItem } from '../types';
import AdminSettings from './admin/AdminSettings';

const Settings: React.FC = () => {
  const { auditLogs, users, services, rooms, addUser, updateUser, deleteUser, addServiceItem, updateServiceItem, deleteServiceItem, updateCategoryPrice, formatCurrency } = useData();
  const { user: currentUser } = useAuth();
  const isAdmin = currentUser?.role === UserRole.ADMIN;
  
  const [activeTab, setActiveTab] = useState<'LOGS' | 'USERS' | 'SERVICES' | 'PRICING' | 'ADMIN'>('LOGS');
  const [logFilter, setLogFilter] = useState('');

  // USER MANAGEMENT STATE
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [userFormData, setUserFormData] = useState<Partial<User>>({ 
      name: '', 
      email: '', 
      username: '', 
      password: '', 
      role: UserRole.RECEPTIONIST, 
      isActive: true 
  });

  // SERVICE MANAGEMENT STATE
  const [isServiceModalOpen, setIsServiceModalOpen] = useState(false);
  const [editingService, setEditingService] = useState<ServiceItem | null>(null);
  const [serviceFormData, setServiceFormData] = useState<Partial<ServiceItem>>({ name: '', price: 0 });

  // --- TAB CONTENT RENDERERS ---

  const renderLogs = () => {
    const filteredLogs = auditLogs.filter(log => 
        log.action.toLowerCase().includes(logFilter.toLowerCase()) || 
        log.userName.toLowerCase().includes(logFilter.toLowerCase()) ||
        log.details.toLowerCase().includes(logFilter.toLowerCase())
      );

    return (
        <div className="space-y-4 animate-fade-in">
            <div className="flex justify-between items-center">
                <h2 className="text-lg font-bold text-gray-800">Audit Logs</h2>
                <div className="relative">
                    <input 
                        type="text" 
                        placeholder="Search logs..."
                        value={logFilter}
                        onChange={e => setLogFilter(e.target.value)}
                        className="pl-9 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                    <span className="absolute left-3 top-2.5 text-gray-400 text-xs">🔍</span>
                </div>
            </div>
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="overflow-x-auto max-h-[600px]">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-gray-50 text-gray-600 border-b border-gray-100 sticky top-0">
                            <tr>
                                <th className="px-6 py-3 font-semibold">Time</th>
                                <th className="px-6 py-3 font-semibold">User</th>
                                <th className="px-6 py-3 font-semibold">Action</th>
                                <th className="px-6 py-3 font-semibold">Details</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {filteredLogs.map(log => (
                                <tr key={log.id} className="hover:bg-gray-50">
                                    <td className="px-6 py-3 text-gray-500 whitespace-nowrap">{new Date(log.timestamp).toLocaleString()}</td>
                                    <td className="px-6 py-3 font-medium">{log.userName}</td>
                                    <td className="px-6 py-3">
                                        <span className="px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-800">{log.action}</span>
                                    </td>
                                    <td className="px-6 py-3 text-gray-600 truncate max-w-md" title={log.details}>{log.details}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
  };

  const renderUsers = () => {
      const openModal = (user?: User) => {
          if (user) {
              setEditingUser(user);
              setUserFormData(user);
          } else {
              setEditingUser(null);
              setUserFormData({ 
                  name: '', 
                  email: '', 
                  username: '', 
                  password: '', 
                  role: UserRole.RECEPTIONIST, 
                  avatar: 'https://picsum.photos/100', 
                  isActive: true 
              });
          }
          setIsUserModalOpen(true);
      };

      const handleSubmit = (e: React.FormEvent) => {
          e.preventDefault();
          if (editingUser) {
              updateUser({ ...editingUser, ...userFormData } as User);
          } else {
              addUser({ 
                  id: Math.random().toString(36).substr(2, 9), 
                  ...userFormData,
                  isActive: true // Ensure new users are active by default
              } as User);
          }
          setIsUserModalOpen(false);
      };

      const toggleUserStatus = (user: User) => {
          const newStatus = !user.isActive;
          const action = newStatus ? 'Activated' : 'Deactivated';
          if (window.confirm(`Are you sure you want to ${action.toLowerCase()} ${user.name}?`)) {
              updateUser({ ...user, isActive: newStatus });
          }
      };

      return (
          <div className="space-y-4 animate-fade-in">
              <div className="flex justify-between items-center">
                  <h2 className="text-lg font-bold text-gray-800">User Management</h2>
                  <button onClick={() => openModal()} className="bg-indigo-600 text-white px-3 py-1.5 rounded-lg text-sm hover:bg-indigo-700">Add User</button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {users.map(u => {
                      const isActive = u.isActive !== false; // Backward compatibility
                      return (
                      <div key={u.id} className={`bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex items-center justify-between transition-opacity ${!isActive ? 'opacity-75 bg-gray-50' : ''}`}>
                          <div className="flex items-center gap-3">
                              <div className="relative">
                                <img src={u.avatar || 'https://via.placeholder.com/40'} alt={u.name} className="w-10 h-10 rounded-full bg-gray-200" />
                                <span className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white ${isActive ? 'bg-green-500' : 'bg-red-500'}`}></span>
                              </div>
                              <div className="min-w-0">
                                  <p className="font-bold text-gray-800 truncate">{u.name}</p>
                                  <p className="text-xs text-gray-500 truncate">@{u.username}</p>
                                  <div className="flex items-center gap-2 mt-0.5">
                                      <span className="text-[10px] uppercase font-bold text-indigo-600">{u.role}</span>
                                      {!isActive && <span className="text-[10px] uppercase font-bold text-red-600 bg-red-100 px-1 rounded">Inactive</span>}
                                  </div>
                              </div>
                          </div>
                          <div className="flex flex-col gap-1">
                              <button onClick={() => openModal(u)} className="text-gray-400 hover:text-indigo-600 text-xs p-1 hover:bg-indigo-50 rounded" title="Edit">✏️ Edit</button>
                              
                              {u.id !== currentUser?.id && (
                                  <>
                                    <button 
                                        onClick={() => toggleUserStatus(u)} 
                                        className={`text-xs p-1 rounded hover:bg-gray-100 ${isActive ? 'text-orange-400 hover:text-orange-600' : 'text-green-500 hover:text-green-700'}`}
                                        title={isActive ? 'Deactivate Account' : 'Activate Account'}
                                    >
                                        {isActive ? '🚫 Disable' : '✅ Enable'}
                                    </button>
                                    <button onClick={() => { if(window.confirm('Delete user permanently?')) deleteUser(u.id); }} className="text-gray-400 hover:text-red-600 text-xs p-1 hover:bg-red-50 rounded" title="Delete Permanently">🗑️ Delete</button>
                                  </>
                              )}
                          </div>
                      </div>
                  )})}
              </div>

              {isUserModalOpen && (
                  <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                      <div className="bg-white rounded-xl p-6 w-full max-w-sm">
                          <h3 className="text-lg font-bold mb-4">{editingUser ? 'Edit User' : 'Add New User'}</h3>
                          <form onSubmit={handleSubmit} className="space-y-3">
                              <input required type="text" placeholder="Full Name" className="w-full border p-2 rounded" value={userFormData.name} onChange={e => setUserFormData({...userFormData, name: e.target.value})} />
                              
                              <div className="grid grid-cols-2 gap-2">
                                  <input required type="text" placeholder="Username" className="w-full border p-2 rounded" value={userFormData.username} onChange={e => setUserFormData({...userFormData, username: e.target.value})} />
                                  <input 
                                    type="text" 
                                    placeholder={editingUser ? "New Password (Optional)" : "Password"} 
                                    className="w-full border p-2 rounded" 
                                    value={userFormData.password} 
                                    onChange={e => setUserFormData({...userFormData, password: e.target.value})} 
                                    required={!editingUser} 
                                  />
                              </div>
                              
                              <input required type="email" placeholder="Email" className="w-full border p-2 rounded" value={userFormData.email} onChange={e => setUserFormData({...userFormData, email: e.target.value})} />
                              
                              <select className="w-full border p-2 rounded" value={userFormData.role} onChange={e => setUserFormData({...userFormData, role: e.target.value as UserRole})}>
                                  {Object.values(UserRole).map(r => <option key={r} value={r}>{r}</option>)}
                              </select>
                              
                              {editingUser && (
                                  <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer p-2 border rounded bg-gray-50">
                                      <input 
                                        type="checkbox" 
                                        checked={userFormData.isActive !== false}
                                        onChange={e => setUserFormData({...userFormData, isActive: e.target.checked})}
                                        className="rounded text-indigo-600" 
                                      />
                                      <span>User Active / Allowed to Login</span>
                                  </label>
                              )}

                              <div className="flex gap-2 pt-2">
                                  <button type="button" onClick={() => setIsUserModalOpen(false)} className="flex-1 py-2 bg-gray-100 rounded">Cancel</button>
                                  <button type="submit" className="flex-1 py-2 bg-indigo-600 text-white rounded">Save</button>
                              </div>
                          </form>
                      </div>
                  </div>
              )}
          </div>
      );
  };

  const renderServices = () => {
      const openModal = (svc?: ServiceItem) => {
          if (svc) {
              setEditingService(svc);
              setServiceFormData(svc);
          } else {
              setEditingService(null);
              setServiceFormData({ name: '', price: 0 });
          }
          setIsServiceModalOpen(true);
      };

      const handleSubmit = (e: React.FormEvent) => {
          e.preventDefault();
          if (editingService) {
              updateServiceItem({ ...editingService, ...serviceFormData } as ServiceItem);
          } else {
              addServiceItem({ 
                  id: Math.random().toString(36).substr(2, 9), 
                  ...serviceFormData 
              } as ServiceItem);
          }
          setIsServiceModalOpen(false);
      };

      return (
          <div className="space-y-4 animate-fade-in">
              <div className="flex justify-between items-center">
                  <h2 className="text-lg font-bold text-gray-800">Service Catalog Pricing</h2>
                  <button onClick={() => openModal()} className="bg-indigo-600 text-white px-3 py-1.5 rounded-lg text-sm hover:bg-indigo-700">Add Service</button>
              </div>
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                  <table className="w-full text-left text-sm">
                      <thead className="bg-gray-50 text-gray-600 border-b border-gray-100">
                          <tr>
                              <th className="px-6 py-3">Service Name</th>
                              <th className="px-6 py-3">Price (Display)</th>
                              <th className="px-6 py-3">Base (USD)</th>
                              <th className="px-6 py-3 text-right">Actions</th>
                          </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                          {services.map(s => (
                              <tr key={s.id} className="hover:bg-gray-50">
                                  <td className="px-6 py-3 font-medium">{s.name}</td>
                                  <td className="px-6 py-3 text-emerald-600 font-bold">{formatCurrency(s.price)}</td>
                                  <td className="px-6 py-3 text-gray-500">${s.price.toFixed(2)}</td>
                                  <td className="px-6 py-3 text-right space-x-3">
                                      <button onClick={() => openModal(s)} className="text-indigo-600 hover:underline">Edit</button>
                                      <button onClick={() => { if(window.confirm('Delete service?')) deleteServiceItem(s.id); }} className="text-red-500 hover:underline">Delete</button>
                                  </td>
                              </tr>
                          ))}
                      </tbody>
                  </table>
              </div>

              {isServiceModalOpen && (
                  <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                      <div className="bg-white rounded-xl p-6 w-full max-w-sm">
                          <h3 className="text-lg font-bold mb-4">{editingService ? 'Edit Service' : 'Add New Service'}</h3>
                          <form onSubmit={handleSubmit} className="space-y-3">
                              <input required type="text" placeholder="Service Name" className="w-full border p-2 rounded" value={serviceFormData.name} onChange={e => setServiceFormData({...serviceFormData, name: e.target.value})} />
                              <div className="relative">
                                  <span className="absolute left-3 top-2 text-gray-500">$</span>
                                  <input required type="number" min="0" step="0.01" className="w-full border pl-6 p-2 rounded" value={serviceFormData.price} onChange={e => setServiceFormData({...serviceFormData, price: parseFloat(e.target.value)})} />
                              </div>
                              <p className="text-xs text-gray-400">Set price in Base Currency (USD)</p>
                              <div className="flex gap-2 pt-2">
                                  <button type="button" onClick={() => setIsServiceModalOpen(false)} className="flex-1 py-2 bg-gray-100 rounded">Cancel</button>
                                  <button type="submit" className="flex-1 py-2 bg-indigo-600 text-white rounded">Save</button>
                              </div>
                          </form>
                      </div>
                  </div>
              )}
          </div>
      );
  };

  const renderPricing = () => {
      // Group rooms by category to find current prices (assuming consistency)
      const categories = Object.values(RoomCategory);
      
      return (
          <div className="space-y-6 animate-fade-in">
              <h2 className="text-lg font-bold text-gray-800">Room Base Rates (USD)</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  {categories.map(cat => {
                      // Find price of first room in this category
                      const room = rooms.find(r => r.category === cat);
                      const currentPrice = room ? room.pricePerNight : 0;
                      
                      return (
                          <div key={cat} className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                              <h3 className="font-bold text-gray-700 mb-2">{cat}</h3>
                              <div className="relative mb-2">
                                  <span className="absolute left-3 top-2 text-gray-500">$</span>
                                  <input 
                                    type="number" 
                                    defaultValue={currentPrice}
                                    onBlur={(e) => {
                                        const val = parseFloat(e.target.value);
                                        if (val !== currentPrice && val > 0) {
                                            if (window.confirm(`Update all ${cat} rooms to $${val}/night (Base Price)?`)) {
                                                updateCategoryPrice(cat, val);
                                            } else {
                                                e.target.value = currentPrice.toString();
                                            }
                                        }
                                    }}
                                    className="w-full pl-6 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                                  />
                              </div>
                              <p className="text-xs text-indigo-600 font-medium mb-1">
                                  ≈ {formatCurrency(currentPrice)}
                              </p>
                              <p className="text-xs text-gray-400">
                                  Updates {rooms.filter(r => r.category === cat).length} rooms.
                              </p>
                          </div>
                      );
                  })}
              </div>
          </div>
      );
  };

  if (isAdmin && activeTab === 'ADMIN') {
    return <AdminSettings />;
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-800">System Settings</h1>
      
      {/* Tabs */}
      <div className="flex gap-2 border-b border-gray-200 overflow-x-auto">
          <button 
            onClick={() => setActiveTab('LOGS')}
            className={`px-4 py-2 font-medium text-sm transition-colors border-b-2 whitespace-nowrap ${activeTab === 'LOGS' ? 'border-indigo-600 text-indigo-700' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
          >
              Audit Logs
          </button>
          
          {isAdmin && (
              <>
                <button 
                    onClick={() => setActiveTab('USERS')}
                    className={`px-4 py-2 font-medium text-sm transition-colors border-b-2 whitespace-nowrap ${activeTab === 'USERS' ? 'border-indigo-600 text-indigo-700' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
                >
                    User Management
                </button>
                <button 
                    onClick={() => setActiveTab('SERVICES')}
                    className={`px-4 py-2 font-medium text-sm transition-colors border-b-2 whitespace-nowrap ${activeTab === 'SERVICES' ? 'border-indigo-600 text-indigo-700' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
                >
                    Service Pricing
                </button>
                <button 
              onClick={() => setActiveTab('PRICING')} 
              className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${activeTab === 'PRICING' ? 'bg-indigo-100 text-indigo-700' : 'text-gray-600 hover:bg-gray-100'}`}
            >
              Pricing
            </button>
            <button 
                onClick={() => setActiveTab('ADMIN')} 
                className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${activeTab === 'ADMIN' ? 'bg-indigo-100 text-indigo-700' : 'text-gray-600 hover:bg-gray-100'}`}
              >
                Admin Settings
              </button>
              </>
          )}
      </div>

      <div className="min-h-[400px]">
          {activeTab === 'LOGS' && renderLogs()}
          {activeTab === 'USERS' && renderUsers()}
          {activeTab === 'SERVICES' && renderServices()}
          {activeTab === 'PRICING' && renderPricing()}
      </div>
    </div>
  );
};

export default Settings;
