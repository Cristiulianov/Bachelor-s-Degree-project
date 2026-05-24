'use client';

import FeedbackList from '@/components/FeedbackList';
import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';

export default function FeedbackPage() {
    const { user } = useAuth();
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedRating, setSelectedRating] = useState('all');
    const [sortBy, setSortBy] = useState('latest');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [feedback, setFeedback] = useState('');
    const [rating, setRating] = useState(5);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [stats, setStats] = useState({
        totalReviews: 0,
        averageRating: 0,
        responseTime: '24h' // Aceasta rămâne hardcodat deocamdată, sau poate fi calculată dacă ai un câmp de răspuns în baza de date
    });

    const handleSubmitFeedback = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user) return;

        setIsSubmitting(true);
        try {
            console.log('Submitting feedback:', {
                user_id: user.id,
                content: feedback,
                rating: rating
            });

            const { error } = await supabase
                .from('feedback')
                .insert({
                    user_id: user.id,
                    content: feedback,
                    rating: rating
                });

            if (error) {
                console.error('Supabase error:', error);
                throw error;
            }

            // Resetare form și închidere modală
            setFeedback('');
            setRating(5);
            setIsModalOpen(false);
            
            // Reîncarcă lista de feedback
            window.location.reload();
        } catch (error) {
            console.error('Error submitting feedback:', error);
            alert('Failed to submit feedback. Please try again.');
        } finally {
            setIsSubmitting(false);
        }
    };

    // Adaugă acest buton după secțiunea de filtre și înainte de FeedbackList
    const AddFeedbackButton = () => (
        <button
            onClick={() => setIsModalOpen(true)}
            className="fixed bottom-8 right-8 bg-gradient-to-r from-indigo-600 to-purple-600 text-white p-4 rounded-full shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1"
        >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
        </button>
    );

    // Adaugă modala la sfârșitul componentei, înainte de ultimul div de închidere
    const FeedbackModal = () => (
        <>
            {isModalOpen && (
                <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full transform transition-all">
                        <div className="p-6">
                            <div className="flex justify-between items-center mb-6">
                                <h3 className="text-2xl font-bold text-gray-900">Add Feedback</h3>
                                <button
                                    onClick={() => setIsModalOpen(false)}
                                    className="text-gray-400 hover:text-gray-600 transition-colors"
                                >
                                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                </button>
                            </div>

                            <form onSubmit={handleSubmitFeedback}>
                                <div className="mb-6">
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Rating
                                    </label>
                                    <div className="flex space-x-2">
                                        {[1, 2, 3, 4, 5].map((star) => (
                                            <button
                                                key={star}
                                                type="button"
                                                onClick={() => setRating(star)}
                                                className="focus:outline-none"
                                            >
                                                <svg
                                                    className={`w-8 h-8 ${
                                                        star <= rating ? 'text-yellow-400' : 'text-gray-300'
                                                    }`}
                                                    fill="currentColor"
                                                    viewBox="0 0 20 20"
                                                >
                                                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                                                </svg>
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className="mb-6">
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Your Feedback
                                    </label>
                                    <textarea
                                        value={feedback}
                                        onChange={(e) => setFeedback(e.target.value)}
                                        rows={4}
                                        className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none"
                                        placeholder="Share your experience..."
                                        required
                                    />
                                </div>

                                <div className="flex justify-end space-x-4">
                                    <button
                                        type="button"
                                        onClick={() => setIsModalOpen(false)}
                                        className="px-6 py-3 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 transition-colors"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={isSubmitting || !feedback.trim()}
                                        className="px-6 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl
                                                 hover:from-indigo-700 hover:to-purple-700 transition-all disabled:opacity-50
                                                 disabled:cursor-not-allowed flex items-center"
                                    >
                                        {isSubmitting ? (
                                            <>
                                                <svg className="animate-spin -ml-1 mr-2 h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                                </svg>
                                                Submitting...
                                            </>
                                        ) : (
                                            'Submit Feedback'
                                        )}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}
        </>
    );

    // Adaugă această funcție pentru a calcula statisticile
    const fetchStats = async () => {
        try {
            // Obține toate feedback-urile pentru a calcula statisticile
            const { data: feedbackData, error } = await supabase
                .from('feedback')
                .select('rating');

            if (error) throw error;

            if (feedbackData) {
                // Calculează numărul total de review-uri
                const totalReviews = feedbackData.length;

                // Calculează rating-ul mediu
                const averageRating = feedbackData.length > 0
                    ? (feedbackData.reduce((acc, curr) => acc + curr.rating, 0) / feedbackData.length).toFixed(1)
                    : 0;

                setStats({
                    totalReviews,
                    averageRating: parseFloat(averageRating),
                    responseTime: '24h'
                });
            }
        } catch (error) {
            console.error('Error fetching stats:', error);
        }
    };

    // Adaugă fetchStats în useEffect
    useEffect(() => {
        fetchStats();
    }, []); // Rulează o singură dată la încărcarea componentei

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
            {/* Hero Section - Redus în înălțime */}
            <div className="relative overflow-hidden bg-indigo-600 h-40">
                <div className="absolute inset-0">
                    <div className="absolute inset-0 bg-gradient-to-r from-indigo-600 to-purple-600 opacity-90"></div>
                </div>
                <div className="relative max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
                    <div className="text-center">
                        <h1 className="text-3xl font-extrabold text-white sm:text-4xl">
                            Patient Feedback
                        </h1>
                        <p className="mt-2 text-sm text-indigo-100 sm:text-base">
                            Discover what our patients are saying about their experience
                        </p>
                    </div>
                </div>
            </div>

            {/* Main Content Container - Ajustat spacing */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
                {/* Stats Cards - Redus spacing */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                    {/* Card 1 - Total Reviews */}
                    <div className="bg-white rounded-xl shadow-sm p-4 hover:shadow-md transition-shadow duration-200">
                        <div className="flex items-center">
                            <div className="p-2 bg-indigo-50 rounded-lg">
                                <svg className="w-6 h-6 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                            </div>
                            <div className="ml-3">
                                <p className="text-sm font-medium text-gray-600">Total Reviews</p>
                                <p className="text-xl font-semibold text-indigo-600">{stats.totalReviews}</p>
                            </div>
                        </div>
                    </div>

                    {/* Card 2 - Average Rating */}
                    <div className="bg-white rounded-xl shadow-sm p-4 hover:shadow-md transition-shadow duration-200">
                        <div className="flex items-center">
                            <div className="p-2 bg-green-50 rounded-lg">
                                <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                                </svg>
                            </div>
                            <div className="ml-3">
                                <p className="text-sm font-medium text-gray-600">Average Rating</p>
                                <div className="flex items-center">
                                    <p className="text-xl font-semibold text-green-600">{stats.averageRating}</p>
                                    <div className="ml-2 flex">
                                        {[...Array(5)].map((_, i) => (
                                            <svg 
                                                key={i} 
                                                className={`w-4 h-4 ${i < stats.averageRating ? 'text-yellow-400' : 'text-gray-200'}`} 
                                                fill="currentColor" 
                                                viewBox="0 0 20 20"
                                            >
                                                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                                            </svg>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Card 3 - Response Time */}
                    <div className="bg-white rounded-xl shadow-sm p-4 hover:shadow-md transition-shadow duration-200">
                        <div className="flex items-center">
                            <div className="p-2 bg-purple-50 rounded-lg">
                                <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                            </div>
                            <div className="ml-3">
                                <p className="text-sm font-medium text-gray-600">Response Time</p>
                                <p className="text-xl font-semibold text-purple-600">{stats.responseTime}</p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Feedback List Container */}
                <div className="bg-white rounded-xl shadow-sm p-4">
                    <FeedbackList />
                </div>
            </div>

            {/* Adaugă aceste componente la sfârșitul return statement */}
            <AddFeedbackButton />
            <FeedbackModal />
        </div>
    );
} 