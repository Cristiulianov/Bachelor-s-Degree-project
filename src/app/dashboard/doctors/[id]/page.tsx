'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';

interface Doctor {
    id: string;
    full_name: string;
    specialization?: string;
    experience?: string;
    phone?: string;
    created_at: string;
    avatar_url?: string;
}

export default function DoctorProfilePage() {
    const params = useParams();
    const router = useRouter();
    const [doctor, setDoctor] = useState<Doctor | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        const fetchDoctor = async () => {
            try {
                const { data, error } = await supabase
                    .from('profiles')
                    .select('*')
                    .eq('id', params.id)
                    .single();

                if (error) throw error;
                setDoctor(data);
            } catch (error) {
                console.error('Error fetching doctor:', error);
                setError('Failed to load doctor profile');
            } finally {
                setLoading(false);
            }
        };

        if (params.id) {
            fetchDoctor();
        }
    }, [params.id]);

    if (loading) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
                <div className="w-16 h-16 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
            </div>
        );
    }

    if (error || !doctor) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center p-4">
                <div className="bg-white rounded-2xl shadow-xl p-8 max-w-lg w-full text-center">
                    <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <svg className="w-8 h-8 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" 
                                  d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                    </div>
                    <h3 className="text-xl font-bold text-gray-900 mb-2">Profile Not Found</h3>
                    <p className="text-gray-600 mb-6">{error || "This doctor profile doesn't exist"}</p>
                    <button
                        onClick={() => router.back()}
                        className="inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-xl text-white bg-indigo-600 hover:bg-indigo-700"
                    >
                        Go Back
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 py-8 px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl mx-auto">
                <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
                    {/* Header cu imagine de profil */}
                    <div className="relative h-48 bg-gradient-to-r from-blue-600 to-purple-600">
                        <div className="absolute -bottom-16 left-8">
                            {doctor.avatar_url ? (
                                <img
                                    src={doctor.avatar_url}
                                    alt={doctor.full_name}
                                    className="h-32 w-32 rounded-full border-4 border-white object-cover"
                                />
                            ) : (
                                <div className="h-32 w-32 rounded-full border-4 border-white bg-white flex items-center justify-center text-3xl font-bold text-indigo-600">
                                    {doctor.full_name?.charAt(0) || '?'}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Informații doctor */}
                    <div className="pt-20 px-8 pb-8">
                        <h1 className="text-3xl font-bold text-gray-900 mb-2">
                            Dr. {doctor.full_name}
                        </h1>
                        {doctor.specialization && (
                            <p className="text-lg text-gray-600 mb-6">
                                {doctor.specialization}
                            </p>
                        )}

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                            {doctor.experience && (
                                <div className="bg-gray-50 rounded-xl p-4">
                                    <h3 className="text-sm font-medium text-gray-500 mb-1">Experience</h3>
                                    <p className="text-lg text-gray-900">{doctor.experience} years</p>
                                </div>
                            )}
                            {doctor.phone && (
                                <div className="bg-gray-50 rounded-xl p-4">
                                    <h3 className="text-sm font-medium text-gray-500 mb-1">Contact</h3>
                                    <p className="text-lg text-gray-900">{doctor.phone}</p>
                                </div>
                            )}
                        </div>

                        <div className="flex space-x-4">
                            <button
                                onClick={() => router.push(`/dashboard/appointments/new?doctor=${doctor.id}`)}
                                className="flex-1 bg-gradient-to-r from-blue-600 to-purple-600 text-white py-3 px-6 rounded-xl font-medium hover:shadow-lg transform hover:-translate-y-0.5 transition-all duration-200"
                            >
                                Book Appointment
                            </button>
                            <button
                                onClick={() => router.back()}
                                className="px-6 py-3 rounded-xl border border-gray-300 text-gray-700 hover:bg-gray-50 transition-all duration-200"
                            >
                                Go Back
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
