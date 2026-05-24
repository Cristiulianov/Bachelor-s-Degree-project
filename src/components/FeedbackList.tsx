'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { StarIcon } from '@heroicons/react/24/solid';
import { StarIcon as StarIconOutline } from '@heroicons/react/24/outline';

interface Feedback {
    id: string;
    user_id: string;
    content: string;
    rating: number;
    created_at: string;
    user?: {
        id: string;
        full_name: string;
        email: string;
    };
}

interface Doctor {
    id: string;
    full_name: string;
    email: string;
}

export default function FeedbackList() {
    const { user } = useAuth();
    const [feedback, setFeedback] = useState<Feedback[]>([]);
    const [doctors, setDoctors] = useState<Doctor[]>([]);
    const [loading, setLoading] = useState(true);
    const [showAddModal, setShowAddModal] = useState(false);
    const [newFeedback, setNewFeedback] = useState({
        rating: 0,
        content: ''
    });

    useEffect(() => {
        fetchFeedback();
        fetchDoctors();
    }, []);

    const fetchFeedback = async () => {
        try {
            // Primul pas: obține feedback-urile
            const { data: feedbackData, error: feedbackError } = await supabase
                .from('feedback')
                .select('*')
                .order('created_at', { ascending: false });

            if (feedbackError) throw feedbackError;

            // Al doilea pas: obține informațiile despre utilizatori
            const userIds = feedbackData?.map(f => f.user_id) || [];
            const { data: userData, error: userError } = await supabase
                .from('profiles')
                .select('id, full_name, email')
                .in('id', userIds);

            if (userError) throw userError;

            // Combină datele
            const combinedData = feedbackData?.map(feedback => ({
                ...feedback,
                user: userData?.find(u => u.id === feedback.user_id)
            }));

            console.log('Combined feedback data:', combinedData);
            setFeedback(combinedData || []);
        } catch (error) {
            console.error('Error fetching feedback:', error);
        } finally {
            setLoading(false);
        }
    };

    const fetchDoctors = async () => {
        try {
            const { data, error } = await supabase
                .from('profiles')
                .select('id, full_name, email')
                .eq('role', 'doctor');

            if (error) throw error;
            console.log('Doctors data:', data);
            setDoctors(data || []);
        } catch (error) {
            console.error('Error fetching doctors:', error);
        }
    };

    const handleAddFeedback = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user) return;
        
        try {
            console.log('Submitting feedback:', {
                user_id: user.id,
                content: newFeedback.content,
                rating: newFeedback.rating
            });

            const { error } = await supabase
                .from('feedback')
                .insert({
                    user_id: user.id,
                    content: newFeedback.content,
                    rating: newFeedback.rating
                });

            if (error) {
                console.error('Supabase error:', error);
                throw error;
            }

            setShowAddModal(false);
            setNewFeedback({ rating: 0, content: '' });
            fetchFeedback();
        } catch (error) {
            console.error('Error adding feedback:', error);
        }
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center min-h-screen">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-500"></div>
            </div>
        );
    }

    return (
        <div className="container mx-auto px-4 py-8">
            <div className="flex justify-between items-center mb-8">
                <h1 className="text-3xl font-bold text-gray-900">Feedback-uri</h1>
                <button
                    onClick={() => setShowAddModal(true)}
                    className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white px-6 py-3 rounded-lg 
                             hover:from-indigo-700 hover:to-purple-700 transition-all duration-200 
                             shadow-md hover:shadow-lg flex items-center gap-2"
                >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
                    </svg>
                    Adaugă Feedback
                </button>
            </div>

            <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3">
                {feedback.map((item) => (
                    <div key={item.id} 
                         className="bg-white rounded-xl shadow-md hover:shadow-lg transition-shadow duration-200 
                                  overflow-hidden border border-gray-100">
                        <div className="p-6">
                            <div className="flex justify-between items-start mb-4">
                                <div className="flex-1">
                                    <h3 className="text-xl font-semibold text-gray-900 truncate">
                                        {item.user?.full_name || 'Anonim'}
                                    </h3>
                                    <p className="text-sm text-gray-500 truncate mt-1">
                                        {item.user?.email}
                                    </p>
                                </div>
                                <div className="flex bg-gray-50 rounded-lg p-2">
                                    {[...Array(5)].map((_, index) => (
                                        <StarIcon
                                            key={index}
                                            className={`h-5 w-5 ${
                                                index < item.rating
                                                    ? 'text-yellow-400'
                                                    : 'text-gray-200'
                                            }`}
                                        />
                                    ))}
                                </div>
                            </div>
                            
                            <div className="mt-4">
                                <div className="bg-gray-50 rounded-lg p-4">
                                    <p className="text-gray-700 whitespace-pre-wrap break-words">
                                        {item.content}
                                    </p>
                                </div>
                            </div>
                            
                            <div className="mt-4 pt-4 border-t border-gray-100 flex justify-between items-center">
                                <p className="text-sm text-gray-500">
                                    {new Date(item.created_at).toLocaleDateString('ro-RO', {
                                        year: 'numeric',
                                        month: 'long',
                                        day: 'numeric',
                                        hour: '2-digit',
                                        minute: '2-digit'
                                    })}
                                </p>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {showAddModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center p-4 z-50">
                    <div className="bg-white rounded-xl shadow-xl max-w-lg w-full transform transition-all">
                        <div className="p-6">
                            <div className="flex justify-between items-center mb-6">
                                <h2 className="text-2xl font-bold text-gray-900">Adaugă Feedback Nou</h2>
                                <button
                                    onClick={() => setShowAddModal(false)}
                                    className="text-gray-400 hover:text-gray-600 transition-colors"
                                >
                                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                </button>
                            </div>

                            <form onSubmit={handleAddFeedback} className="space-y-6">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Rating
                                    </label>
                                    <div className="flex space-x-2 bg-gray-50 p-3 rounded-lg">
                                        {[1, 2, 3, 4, 5].map((rating) => (
                                            <button
                                                key={rating}
                                                type="button"
                                                onClick={() => setNewFeedback({ ...newFeedback, rating })}
                                                className="focus:outline-none transform hover:scale-110 transition-transform"
                                            >
                                                {rating <= newFeedback.rating ? (
                                                    <StarIcon className="h-8 w-8 text-yellow-400" />
                                                ) : (
                                                    <StarIconOutline className="h-8 w-8 text-gray-300 hover:text-yellow-400" />
                                                )}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Feedback-ul tău
                                    </label>
                                    <textarea
                                        value={newFeedback.content}
                                        onChange={(e) => setNewFeedback({ ...newFeedback, content: e.target.value })}
                                        className="w-full px-4 py-3 rounded-lg border border-gray-200 
                                                 focus:ring-2 focus:ring-indigo-500 focus:border-transparent
                                                 resize-none bg-white text-gray-900 placeholder-gray-400"
                                        rows={4}
                                        placeholder="Împărtășește experiența ta..."
                                        required
                                    />
                                </div>

                                <div className="flex justify-end space-x-4 pt-4">
                                    <button
                                        type="button"
                                        onClick={() => setShowAddModal(false)}
                                        className="px-6 py-3 bg-gray-100 text-gray-700 rounded-lg 
                                                 hover:bg-gray-200 transition-colors"
                                    >
                                        Anulează
                                    </button>
                                    <button
                                        type="submit"
                                        className="px-6 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 
                                                 text-white rounded-lg hover:from-indigo-700 hover:to-purple-700 
                                                 transition-all shadow-md hover:shadow-lg"
                                    >
                                        Trimite Feedback
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
} 