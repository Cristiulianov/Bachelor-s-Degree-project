'use client';

import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';

interface Doctor {
    id: string;
    full_name: string;
    specialization?: string;
}

export default function NewAppointmentPage() {
    const { user } = useAuth();
    const searchParams = useSearchParams();
    const doctorId = searchParams.get('doctor');
    const [doctor, setDoctor] = useState<Doctor | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [formData, setFormData] = useState({
        date: '',
        time: '',
        reason: '',
    });

    useEffect(() => {
        const fetchDoctor = async () => {
            if (!doctorId) return;
            
            try {
                const { data, error } = await supabase
                    .from('profiles')
                    .select('id, full_name, specialization')
                    .eq('id', doctorId)
                    .single();

                if (error) throw error;
                setDoctor(data);
            } catch (error) {
                console.error('Error fetching doctor:', error);
                setError('Failed to load doctor information');
            } finally {
                setLoading(false);
            }
        };

        fetchDoctor();
    }, [doctorId]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user || !doctor) {
            setError('User or doctor information is missing');
            return;
        }

        try {
            setLoading(true);
            const appointmentDateTime = `${formData.date}T${formData.time}:00Z`;

            // Verificăm mai întâi dacă utilizatorul este autentificat
            const { data: { session } } = await supabase.auth.getSession();
            console.log('Current session:', session);

            const appointmentData = {
                patient_id: user.id,
                doctor_id: doctor.id,
                appointment_date: appointmentDateTime,
                reason: formData.reason,
                status: 'pending'
            };

            console.log('Attempting to create appointment with data:', appointmentData);

            // Încercăm mai întâi un SELECT pentru a verifica accesul
            const { data: testSelect, error: testError } = await supabase
                .from('appointments')
                .select('*')
                .limit(1);

            console.log('Test select result:', testSelect, 'Test error:', testError);

            // Apoi încercăm INSERT-ul
            const { data, error } = await supabase
                .from('appointments')
                .insert([appointmentData])
                .select()
                .single();

            if (error) {
                console.error('Supabase error details:', error);
                throw error;
            }

            console.log('Appointment created successfully:', data);
            alert('Appointment scheduled successfully!');
            window.location.href = '/dashboard/appointments';
        } catch (error) {
            console.error('Error scheduling appointment:', error);
            // Afișăm mai multe detalii despre eroare
            setError(`Failed to schedule appointment: ${error.message || 'Unknown error'}`);
        } finally {
            setLoading(false);
        }
    };

    const getCurrentDateTime = () => {
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const day = String(now.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    };

    const getTimeSlots = () => {
        const slots = [];
        for (let i = 9; i <= 17; i++) {
            const hour = String(i).padStart(2, '0');
            slots.push(`${hour}:00`);
            slots.push(`${hour}:30`);
        }
        return slots;
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
                <div className="w-16 h-16 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 py-8 px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl mx-auto">
                <div className="bg-white rounded-2xl shadow-lg p-8">
                    <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-2">
                        Schedule New Appointment
                    </h1>
                    {doctor && (
                        <p className="text-gray-600 mb-8">
                            with Dr. {doctor.full_name}
                            {doctor.specialization && ` - ${doctor.specialization}`}
                        </p>
                    )}

                    {error && (
                        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl text-red-600">
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                Date
                            </label>
                            <input
                                type="date"
                                required
                                value={formData.date}
                                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                                className="w-full px-4 py-2 rounded-xl border border-gray-300 bg-white text-gray-900 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                min={getCurrentDateTime()}
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                Time
                            </label>
                            <select
                                required
                                value={formData.time}
                                onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                                className="w-full px-4 py-2 rounded-xl border border-gray-300 bg-white text-gray-900 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            >
                                <option value="">Select a time</option>
                                {getTimeSlots().map(slot => (
                                    <option key={slot} value={slot}>{slot}</option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                Reason for Visit
                            </label>
                            <textarea
                                required
                                value={formData.reason}
                                onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                                className="w-full px-4 py-2 rounded-xl border border-gray-300 bg-white text-gray-900 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                rows={4}
                                placeholder="Please describe your reason for the visit"
                            />
                        </div>

                        <div className="flex justify-end space-x-4">
                            <button
                                type="button"
                                onClick={() => window.history.back()}
                                className="px-6 py-2 rounded-xl border border-gray-300 text-gray-700 hover:bg-gray-50 transition-all duration-200"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={loading}
                                className="px-6 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 text-white hover:shadow-lg transform hover:-translate-y-0.5 transition-all duration-200 disabled:opacity-50"
                            >
                                {loading ? 'Scheduling...' : 'Schedule Appointment'}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
}
