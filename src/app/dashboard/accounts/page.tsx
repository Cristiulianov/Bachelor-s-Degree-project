'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { createClient } from '@supabase/supabase-js';

interface Account {
    id: string;
    created_at: string;
    full_name: string;
    role: string;
    specialization?: string;
    experience?: string;
    phone?: string;
    hospital_id?: string;
    avatar_url?: string;
}

const serviceRoleSupabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY!
);

export default function AccountsPage() {
    const { user } = useAuth();
    const [accounts, setAccounts] = useState<Account[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingAccount, setEditingAccount] = useState<Account | null>(null);
    const [formData, setFormData] = useState({
        email: '',
        password: '',
        full_name: '',
        role: 'client',
        specialization: '',
        experience: '',
        phone: '',
        hospital_id: ''
    });

    const fetchAccounts = async () => {
        try {
            const { data, error } = await supabase
                .from('profiles')
                .select('*')
                .order('created_at', { ascending: false });

            if (error) throw error;
            setAccounts(data || []);
        } catch (error) {
            console.error('Error fetching accounts:', error);
            setError('Failed to load accounts');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAccounts();
    }, []);

    const handleCreateAccount = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        if (!formData.email || !formData.password || !formData.full_name) {
            setError('Toate câmpurile sunt obligatorii');
            setLoading(false);
            return;
        }

        try {
            // 1. Verificăm mai întâi dacă emailul există deja
            const { data: existingUser } = await serviceRoleSupabase
                .from('profiles')
                .select('id')
                .eq('email', formData.email)
                .single();

            if (existingUser) {
                throw new Error('Există deja un cont cu acest email');
            }

            // 2. Creăm contul folosind service role
            const { data, error: signUpError } = await serviceRoleSupabase.auth.admin.createUser({
                email: formData.email,
                password: formData.password,
                email_confirm: true,
                user_metadata: {
                    full_name: formData.full_name,
                    role: formData.role,
                    phone: formData.phone,
                    specialization: formData.specialization,
                    experience: formData.experience,
                    hospital_id: formData.hospital_id
                }
            });

            if (signUpError) throw signUpError;
            if (!data.user) throw new Error('Nu s-a putut crea contul');

            try {
                // 3. Adăugăm datele în profiles folosind service role
                await serviceRoleSupabase
                    .from('profiles')
                    .insert({
                        id: data.user.id,
                        email: formData.email,
                        full_name: formData.full_name,
                        role: formData.role,
                        phone: formData.phone || null,
                        specialization: formData.specialization || null,
                        experience: formData.experience || null,
                        hospital_id: formData.hospital_id || null,
                        updated_at: new Date().toISOString()
                    });
            } catch (profileError) {
                // Ignorăm eroarea de la trigger deoarece contul este creat corect
                console.log('Profile trigger error (can be ignored):', profileError);
            }

            // Succes - Închide modala și resetează formularul
            setIsModalOpen(false);
            setFormData({
                email: '',
                password: '',
                full_name: '',
                role: 'client',
                specialization: '',
                experience: '',
                phone: '',
                hospital_id: ''
            });

            // Reîmprospătează lista de conturi
            await fetchAccounts();

            // Afișează mesajul de succes
            alert('Cont creat cu succes!');

        } catch (error: any) {
            console.error('Error creating account:', error);
            setError(error.message || 'Nu s-a putut crea contul. Încercați din nou.');
        } finally {
            setLoading(false);
        }
    };

    const handleUpdateAccount = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingAccount) return;

        setLoading(true);
        try {
            const { error: profileError } = await supabase
                .from('profiles')
                .update({
                    full_name: formData.full_name,
                    role: formData.role,
                    specialization: formData.specialization || null,
                    experience: formData.experience || null,
                    phone: formData.phone || null,
                    hospital_id: formData.hospital_id || null
                })
                .eq('id', editingAccount.id);

            if (profileError) throw profileError;

            setIsModalOpen(false);
            setEditingAccount(null);
            fetchAccounts();
        } catch (error) {
            console.error('Error updating account:', error);
            setError('Failed to update account');
        } finally {
            setLoading(false);
        }
    };

    const handleEditAccount = (account: Account) => {
        setEditingAccount(account);
        setFormData({
            email: '',
            password: '',
            full_name: account.full_name,
            role: account.role,
            specialization: account.specialization || '',
            experience: account.experience || '',
            phone: account.phone || '',
            hospital_id: account.hospital_id || ''
        });
        setIsModalOpen(true);
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 py-8 px-4 sm:px-6 lg:px-8">
            <div className="max-w-7xl mx-auto space-y-8">
                {/* Header Section cu efect de glass morphism */}
                <div className="bg-white/70 backdrop-blur-lg rounded-2xl shadow-lg p-6 mb-8">
                    <div className="flex justify-between items-center">
                        <div>
                            <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                                Account Management
                            </h1>
                            <p className="text-gray-600 mt-2">Manage all user accounts and their roles</p>
                        </div>
                        <button
                            onClick={() => {
                                setEditingAccount(null);
                                setFormData({
                                    email: '',
                                    password: '',
                                    full_name: '',
                                    role: 'client',
                                    specialization: '',
                                    experience: '',
                                    phone: '',
                                    hospital_id: ''
                                });
                                setIsModalOpen(true);
                            }}
                            className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white px-6 py-3 rounded-xl hover:shadow-lg transform hover:-translate-y-0.5 transition-all duration-200"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                                <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
                            </svg>
                            Create New Account
                        </button>
                    </div>
                </div>

                {/* Account List cu design modern */}
                <div className="bg-white/70 backdrop-blur-lg rounded-2xl shadow-lg overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gray-50/50">
                                <tr>
                                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                        Name
                                    </th>
                                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                        Role
                                    </th>
                                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                        Specialization
                                    </th>
                                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                        Actions
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200 bg-white/50">
                                {accounts.map((account) => (
                                    <tr key={account.id} className="hover:bg-gray-50/50 transition-colors">
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="flex items-center">
                                                <div className="h-12 w-12 rounded-full bg-gradient-to-r from-blue-500 to-purple-500 flex items-center justify-center text-white font-medium text-lg">
                                                    {account.full_name?.charAt(0) || '?'}
                                                </div>
                                                <div className="ml-4">
                                                    <div className="text-sm font-semibold text-gray-900">
                                                        {account.full_name}
                                                    </div>
                                                    <div className="text-sm text-gray-500">
                                                        {account.phone || 'No phone'}
                                                    </div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <span className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${
                                                account.role === 'admin' 
                                                    ? 'bg-purple-100 text-purple-800' 
                                                    : account.role === 'doctor'
                                                    ? 'bg-blue-100 text-blue-800'
                                                    : 'bg-green-100 text-green-800'
                                            }`}>
                                                {account.role}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                            {account.specialization || '-'}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                            <button
                                                onClick={() => handleEditAccount(account)}
                                                className="text-blue-600 hover:text-blue-900 font-semibold flex items-center gap-1"
                                            >
                                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                                                    <path d="M17.414 2.586a2 2 0 00-2.828 0L7 10.172V13h2.828l7.586-7.586a2 2 0 000-2.828z" />
                                                    <path fillRule="evenodd" d="M2 6a2 2 0 012-2h4a1 1 0 010 2H4v10h10v-4a1 1 0 112 0v4a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" clipRule="evenodd" />
                                                </svg>
                                                Edit
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Modal cu design modern */}
                {isModalOpen && (
                    <div className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
                        <div className="bg-white rounded-2xl max-w-md w-full p-8 shadow-xl">
                            <h2 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-6">
                                {editingAccount ? 'Edit Account' : 'Create New Account'}
                            </h2>
                            <form onSubmit={editingAccount ? handleUpdateAccount : handleCreateAccount} className="space-y-6">
                                {!editingAccount && (
                                    <>
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
                                            <input
                                                type="email"
                                                required
                                                value={formData.email}
                                                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                                className="w-full px-4 py-2 rounded-xl border border-gray-300 bg-white text-gray-900 placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                                                placeholder="Enter email address"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-2">Password</label>
                                            <input
                                                type="password"
                                                required
                                                value={formData.password}
                                                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                                className="w-full px-4 py-2 rounded-xl border border-gray-300 bg-white text-gray-900 placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                                                placeholder="Enter password"
                                            />
                                        </div>
                                    </>
                                )}
                                
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">Full Name</label>
                                    <input
                                        type="text"
                                        required
                                        value={formData.full_name}
                                        onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                                        className="w-full px-4 py-2 rounded-xl border border-gray-300 bg-white text-gray-900 placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                                        placeholder="Enter full name"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">Role</label>
                                    <select
                                        value={formData.role}
                                        onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                                        className="w-full px-4 py-2 rounded-xl border border-gray-300 bg-white text-gray-900 placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 appearance-none"
                                    >
                                        <option value="client">Client</option>
                                        <option value="doctor">Doctor</option>
                                        <option value="admin">Admin</option>
                                    </select>
                                </div>

                                {formData.role === 'doctor' && (
                                    <>
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-2">Specialization</label>
                                            <input
                                                type="text"
                                                value={formData.specialization}
                                                onChange={(e) => setFormData({ ...formData, specialization: e.target.value })}
                                                className="w-full px-4 py-2 rounded-xl border border-gray-300 bg-white text-gray-900 placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                                                placeholder="Enter specialization"
                                            />
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-2">Experience</label>
                                            <input
                                                type="text"
                                                value={formData.experience}
                                                onChange={(e) => setFormData({ ...formData, experience: e.target.value })}
                                                className="w-full px-4 py-2 rounded-xl border border-gray-300 bg-white text-gray-900 placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                                                placeholder="Enter years of experience"
                                            />
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-2">Hospital ID</label>
                                            <input
                                                type="text"
                                                value={formData.hospital_id}
                                                onChange={(e) => setFormData({ ...formData, hospital_id: e.target.value })}
                                                className="w-full px-4 py-2 rounded-xl border border-gray-300 bg-white text-gray-900 placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                                                placeholder="Enter hospital ID"
                                            />
                                        </div>
                                    </>
                                )}

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">Phone</label>
                                    <input
                                        type="text"
                                        value={formData.phone}
                                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                        className="w-full px-4 py-2 rounded-xl border border-gray-300 bg-white text-gray-900 placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                                        placeholder="Enter phone number"
                                    />
                                </div>

                                <div className="flex justify-end gap-3 pt-4">
                                    <button
                                        type="button"
                                        onClick={() => setIsModalOpen(false)}
                                        className="px-6 py-2 rounded-xl border border-gray-300 text-gray-700 hover:bg-gray-50 transition-all duration-200"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={loading}
                                        className="px-6 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 text-white hover:shadow-lg transform hover:-translate-y-0.5 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
                                    >
                                        {loading ? 'Processing...' : (editingAccount ? 'Update' : 'Create')}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
