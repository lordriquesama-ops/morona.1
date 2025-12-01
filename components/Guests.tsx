import React, { useState } from 'react';
import { useData } from '../context/DataContext';

const Guests: React.FC = () => {
  const { guests } = useData();
  const [searchTerm, setSearchTerm] = useState('');

  const filteredGuests = guests.filter(g => 
    g.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    g.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-800">Guest Directory</h1>
        <div className="relative">
            <input 
                type="text" 
                placeholder="Search guests..." 
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <span className="absolute left-3 top-2.5 text-gray-400">🔍</span>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-gray-600 border-b border-gray-100">
                <tr>
                    <th className="px-6 py-4 font-semibold">Name</th>
                    <th className="px-6 py-4 font-semibold">Contact</th>
                    <th className="px-6 py-4 font-semibold">History</th>
                    <th className="px-6 py-4 font-semibold">Status</th>
                    <th className="px-6 py-4 font-semibold">Last Stay</th>
                </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
                {filteredGuests.map(guest => (
                    <tr key={guest.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-4">
                            <div className="font-medium text-gray-900">{guest.fullName}</div>
                            <div className="text-xs text-gray-400">ID: {guest.id}</div>
                        </td>
                        <td className="px-6 py-4 text-gray-600">
                            <div>{guest.email}</div>
                            <div className="text-xs">{guest.phone}</div>
                        </td>
                        <td className="px-6 py-4">
                            <span className="px-2 py-1 bg-indigo-50 text-indigo-700 rounded-md font-medium text-xs">
                                {guest.totalStays} Stays
                            </span>
                        </td>
                        <td className="px-6 py-4">
                            {guest.vipStatus ? (
                                <span className="px-2 py-1 bg-amber-100 text-amber-700 rounded-full text-xs font-bold">VIP</span>
                            ) : (
                                <span className="text-gray-500 text-xs">Regular</span>
                            )}
                        </td>
                        <td className="px-6 py-4 text-gray-600">
                            {guest.lastStayDate || 'Never'}
                        </td>
                    </tr>
                ))}
                {filteredGuests.length === 0 && (
                    <tr>
                        <td colSpan={5} className="px-6 py-8 text-center text-gray-400">
                            No guests found.
                        </td>
                    </tr>
                )}
            </tbody>
        </table>
      </div>
    </div>
  );
};

export default Guests;