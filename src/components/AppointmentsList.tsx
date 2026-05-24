'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { format } from 'date-fns';

interface Doctor {
    id: string;
    full_name: string;
    email: string;
    specialization?: string;
    experience?: string;
    phone?: string;
}

interface Hospital {
    id: string;
    name: string;
    address?: string;
    phone?: string;
}

interface Appointment {
    id: string;
    patient_id: string;
    doctor_id: string;
    hospital_id: string;
    appointment_date: string;
    status: 'pending' | 'confirmed' | 'cancelled';
    notes: string;
    created_at: string;
    updated_at: string;
    patient: {
        id: string;
        full_name: string;
        email: string;
    };
    doctor: Doctor;
    hospital: Hospital;
}

export default function AppointmentsList() {
    const { user } = useAuth();
    const [appointments, setAppointments] = useState<Appointment[]>([]);
    const [doctors, setDoctors] = useState<Doctor[]>([]);
    const [hospitals, setHospitals] = useState<Hospital[]>([]);
    const [loading, setLoading] = useState(true);
    const [showAddModal, setShowAddModal] = useState(false);
    const [newAppointment, setNewAppointment] = useState({
        doctor_id: '',
        hospital_id: '',
        appointment_date: '',
        notes: ''
    });
    const [userRole, setUserRole] = useState<string | null>(null);

    useEffect(() => {
        const fetchUserRole = async () => {
            if (!user) return;
            
            const { data, error } = await supabase
                .from('profiles')
                .select('role')
                .eq('id', user.id)
                .single();
                
            if (data) {
                setUserRole(data.role);
            }
        };
        
        fetchUserRole();
    }, [user]);

    useEffect(() => {
        const fetchData = async () => {
            try {
                setLoading(true);
                await Promise.all([
                    fetchAppointments(),
                    fetchDoctors(),
                    fetchHospitals()
                ]);
            } catch (error) {
                console.error('Error fetching data:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, []);

    const fetchAppointments = async () => {
        if (!user) return;

        // Mai întâi obținem rolul utilizatorului
        const { data: profileData } = await supabase
            .from('profiles')
            .select('role')
            .eq('id', user.id)
            .single();

        if (!profileData) return;

        // Construim query-ul cu numele exact al relațiilor
        let query = supabase
            .from('appointments')
            .select(`
                id,
                appointment_date,
                status,
                symptoms,
                diagnosis,
                treatment,
                doctor:profiles!appointments_doctor_id_fkey(
                    id,
                    full_name,
                    specialization,
                    phone
                ),
                patient:profiles!appointments_patient_id_fkey(
                    id,
                    full_name,
                    phone
                )
            `);

        // Aplicăm filtrarea în funcție de rol
        if (profileData.role !== 'admin') {
            if (profileData.role === 'doctor') {
                query = query.eq('doctor_id', user.id);
            } else {
                query = query.eq('patient_id', user.id);
            }
        }

        // Adăugăm ordinea
        query = query.order('appointment_date', { ascending: false });

        const { data, error } = await query;

        if (error) {
            console.error('Error:', error);
            return;
        }

        console.log('Appointments:', data); // Pentru debugging
        setAppointments(data || []);
        setLoading(false);
    };

    const fetchDoctors = async () => {
        try {
            const { data, error } = await supabase
                .from('profiles')
                .select('id, full_name')
                .eq('role', 'doctor');

            if (error) {
                console.error('Error fetching doctors:', error);
                return;
            }

            console.log('Doctors data:', data); // Pentru debugging
            setDoctors(data || []);
        } catch (error) {
            console.error('Error in fetchDoctors:', error);
        }
    };

    const fetchHospitals = async () => {
        try {
            const { data, error } = await supabase
                .from('hospitals')
                .select('id, name');

            if (error) {
                console.error('Error fetching hospitals:', error);
                return;
            }

            console.log('Hospitals data:', data); // Pentru debugging
            setHospitals(data || []);
        } catch (error) {
            console.error('Error in fetchHospitals:', error);
        }
    };

    const handleAddAppointment = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const { error } = await supabase
                .from('appointments')
                .insert([
                    {
                        patient_id: user?.id,
                        doctor_id: newAppointment.doctor_id,
                        hospital_id: newAppointment.hospital_id,
                        appointment_date: new Date(newAppointment.appointment_date).toISOString(),
                        notes: newAppointment.notes,
                        status: 'pending'
                    }
                ]);

            if (error) throw error;

            setShowAddModal(false);
            setNewAppointment({ doctor_id: '', hospital_id: '', appointment_date: '', notes: '' });
            fetchAppointments();
        } catch (error) {
            console.error('Error adding appointment:', error);
        }
    };

    const handleStatusChange = async (appointmentId: string, newStatus: 'confirmed' | 'cancelled') => {
        try {
            const { error } = await supabase
                .from('appointments')
                .update({ status: newStatus })
                .eq('id', appointmentId);

            if (error) throw error;
            fetchAppointments();
        } catch (error) {
            console.error('Error updating appointment status:', error);
        }
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'confirmed':
                return 'bg-green-100 text-green-800';
            case 'cancelled':
                return 'bg-red-100 text-red-800';
            default:
                return 'bg-yellow-100 text-yellow-800';
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
                <div className="flex flex-col items-center space-y-4">
                    <div className="relative">
                        <div className="w-16 h-16 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
                        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
                            <svg className="w-8 h-8 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                        </div>
                    </div>
                    <p className="text-indigo-600 font-medium">Loading appointments...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 py-8 px-4 sm:px-6 lg:px-8">
            <div className="max-w-7xl mx-auto">
                {/* Header Section */}
                <div className="text-center mb-12">
                    <h1 className="text-4xl font-extrabold text-gray-900 mb-4">
                        {userRole === 'admin' ? 'All Appointments' : 'My Appointments'}
                    </h1>
                    <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                        Schedule and manage your medical appointments
                    </p>
                </div>

                {/* Action Bar */}
                <div className="bg-white rounded-2xl shadow-lg p-6 mb-8">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div className="flex items-center space-x-2 text-gray-600">
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                            </svg>
                            <span>{appointments.length} Appointments</span>
                        </div>
                        <button
                            onClick={() => setShowAddModal(true)}
                            className="inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-xl text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-colors duration-200 shadow-sm"
                        >
                            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                            </svg>
                            Schedule Appointment
                        </button>
                    </div>
                </div>

                {/* Appointments Grid */}
                <div className="grid gap-6">
                    {appointments.map((appointment) => (
                        <div key={appointment.id} className="bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-xl transition-shadow duration-300">
                            <div className="p-6">
                                <div className="flex items-center justify-between mb-4">
                                    <div className="flex items-center space-x-4">
                                        <div className="h-12 w-12 rounded-full bg-indigo-100 flex items-center justify-center">
                                            <svg className="w-6 h-6 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                            </svg>
                                        </div>
                                        <div>
                                            <h3 className="text-lg font-semibold text-gray-900">
                                                Appointment with Dr. {appointment.doctor.full_name}
                                            </h3>
                                            <div className="text-sm text-gray-500 space-y-1">
                                                <p>{format(new Date(appointment.appointment_date), 'MMMM dd, yyyy HH:mm')}</p>
                                                {appointment.doctor.specialization && (
                                                    <p className="text-indigo-600">
                                                        Specialization: {appointment.doctor.specialization}
                                                    </p>
                                                )}
                                                {appointment.doctor.experience && (
                                                    <p>Experience: {appointment.doctor.experience}</p>
                                                )}
                                                {appointment.doctor.phone && (
                                                    <p className="flex items-center">
                                                        <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                                                        </svg>
                                                        {appointment.doctor.phone}
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                    <span className={`px-4 py-2 rounded-full text-sm font-semibold ${getStatusColor(appointment.status)}`}>
                                        {appointment.status.charAt(0).toUpperCase() + appointment.status.slice(1)}
                                    </span>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                                    <div className="flex items-center space-x-2">
                                        <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                                        </svg>
                                        <span className="text-sm text-gray-600">{appointment?.hospital?.name}</span>
                                    </div>
                                    <div className="flex items-center space-x-2">
                                        <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                        </svg>
                                        <span className="text-sm text-gray-600">{appointment.patient.full_name}</span>
                                    </div>
                                </div>

                                {appointment.notes && (
                                    <div className="bg-gray-50 rounded-xl p-4 mb-4">
                                        <p className="text-sm text-gray-600">{appointment.notes}</p>
                                    </div>
                                )}

                                {appointment.status === 'pending' && (
                                    <div className="flex justify-end space-x-3">
                                        <button
                                            onClick={() => handleStatusChange(appointment.id, 'confirmed')}
                                            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-lg text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 transition-colors duration-200"
                                        >
                                            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                                            </svg>
                                            Confirm
                                        </button>
                                        <button
                                            onClick={() => handleStatusChange(appointment.id, 'cancelled')}
                                            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-lg text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 transition-colors duration-200"
                                        >
                                            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                                            </svg>
                                            Cancel
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                </div>

                {/* Empty State */}
                {appointments.length === 0 && (
                    <div className="bg-white rounded-2xl shadow-lg p-8 text-center">
                        <div className="w-16 h-16 bg-indigo-100 rounded-full flex items-center justify-center mx-auto mb-4">
                            <svg className="w-8 h-8 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                        </div>
                        <h3 className="text-lg font-semibold text-gray-900 mb-2">No appointments found</h3>
                        <p className="text-gray-600 mb-4">Schedule your first appointment to get started.</p>
                        <button
                            onClick={() => setShowAddModal(true)}
                            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-xl text-white bg-indigo-600 hover:bg-indigo-700 transition-colors duration-200"
                        >
                            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                            </svg>
                            Schedule First Appointment
                        </button>
                    </div>
                )}

                {/* Add Appointment Modal */}
                {showAddModal && (
                    <div className="fixed inset-0 bg-black bg-opacity-50 backdrop-blur-sm flex justify-center items-center p-4 z-50">
                        <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full">
                            <div className="flex justify-between items-center mb-8">
                                <div>
                                    <h2 className="text-2xl font-bold text-gray-900">Schedule Appointment</h2>
                                    <p className="text-sm text-gray-500 mt-1">Fill in the details for your appointment</p>
                                </div>
                                <button
                                    onClick={() => setShowAddModal(false)}
                                    className="text-gray-400 hover:text-gray-500 transition-colors duration-200 hover:bg-gray-100 p-2 rounded-full"
                                >
                                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                </button>
                            </div>

                            <form onSubmit={handleAddAppointment} className="space-y-6">
                                {/* Doctor Selection */}
                                <div className="space-y-2">
                                    <label className="block text-sm font-semibold text-gray-900">
                                        Doctor
                                        <span className="text-red-500 ml-1">*</span>
                                    </label>
                                    <div className="relative group">
                                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                            <svg className="h-5 w-5 text-gray-400 group-hover:text-indigo-500 transition-colors duration-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                            </svg>
                                        </div>
                                        <select
                                            value={newAppointment.doctor_id}
                                            onChange={(e) => setNewAppointment({ ...newAppointment, doctor_id: e.target.value })}
                                            className="block w-full pl-12 pr-10 py-3 text-base border-2 border-gray-200 rounded-xl 
                                                     focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500
                                                     hover:border-indigo-300 transition-all duration-200
                                                     text-gray-900 placeholder-gray-400 bg-white appearance-none"
                                            required
                                        >
                                            <option value="">Select a doctor</option>
                                            {doctors.map((doctor) => (
                                                <option key={doctor.id} value={doctor.id}>
                                                    {doctor.full_name}
                                                </option>
                                            ))}
                                        </select>
                                        <div className="absolute inset-y-0 right-0 flex items-center pr-4 pointer-events-none">
                                            <svg className="h-5 w-5 text-gray-400 group-hover:text-indigo-500 transition-colors duration-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                                            </svg>
                                        </div>
                                    </div>
                                </div>

                                {/* Hospital Selection */}
                                <div className="space-y-2">
                                    <label className="block text-sm font-semibold text-gray-900">
                                        Hospital
                                        <span className="text-red-500 ml-1">*</span>
                                    </label>
                                    <div className="relative group">
                                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                            <svg className="h-5 w-5 text-gray-400 group-hover:text-indigo-500 transition-colors duration-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                                            </svg>
                                        </div>
                                        <select
                                            value={newAppointment.hospital_id}
                                            onChange={(e) => setNewAppointment({ ...newAppointment, hospital_id: e.target.value })}
                                            className="block w-full pl-12 pr-10 py-3 text-base border-2 border-gray-200 rounded-xl 
                                                     focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500
                                                     hover:border-indigo-300 transition-all duration-200
                                                     text-gray-900 placeholder-gray-400 bg-white appearance-none"
                                            required
                                        >
                                            <option value="">Select a hospital</option>
                                            {hospitals.map((hospital) => (
                                                <option key={hospital.id} value={hospital.id}>
                                                    {hospital.name}
                                                </option>
                                            ))}
                                        </select>
                                        <div className="absolute inset-y-0 right-0 flex items-center pr-4 pointer-events-none">
                                            <svg className="h-5 w-5 text-gray-400 group-hover:text-indigo-500 transition-colors duration-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                                            </svg>
                                        </div>
                                    </div>
                                </div>

                                {/* Date and Time Selection */}
                                <div className="space-y-2">
                                    <label className="block text-sm font-semibold text-gray-900">
                                        Date and Time
                                        <span className="text-red-500 ml-1">*</span>
                                    </label>
                                    <div className="relative group">
                                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                            <svg className="h-5 w-5 text-gray-400 group-hover:text-indigo-500 transition-colors duration-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                            </svg>
                                        </div>
                                        <input
                                            type="datetime-local"
                                            value={newAppointment.appointment_date}
                                            onChange={(e) => setNewAppointment({ ...newAppointment, appointment_date: e.target.value })}
                                            className="block w-full pl-12 pr-4 py-3 text-base border-2 border-gray-200 rounded-xl 
                                                     focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500
                                                     hover:border-indigo-300 transition-all duration-200
                                                     text-gray-900 placeholder-gray-400"
                                            min={new Date().toISOString().slice(0, 16)}
                                            required
                                        />
                                    </div>
                                </div>

                                {/* Notes */}
                                <div className="space-y-2">
                                    <label className="block text-sm font-semibold text-gray-900">
                                        Additional Notes
                                    </label>
                                    <div className="relative group">
                                        <div className="absolute top-3 left-4">
                                            <svg className="h-5 w-5 text-gray-400 group-hover:text-indigo-500 transition-colors duration-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                            </svg>
                                        </div>
                                        <textarea
                                            value={newAppointment.notes}
                                            onChange={(e) => setNewAppointment({ ...newAppointment, notes: e.target.value })}
                                            className="block w-full pl-12 pr-4 py-3 text-base border-2 border-gray-200 rounded-xl 
                                                     focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500
                                                     hover:border-indigo-300 transition-all duration-200
                                                     text-gray-900 placeholder-gray-400 resize-none"
                                            rows={3}
                                            placeholder="Any special requirements or notes..."
                                        />
                                    </div>
                                    <p className="text-xs text-gray-500 mt-1">Optional: Add any relevant information about your appointment</p>
                                </div>

                                {/* Action Buttons */}
                                <div className="flex justify-end space-x-3 pt-6">
                                    <button
                                        type="button"
                                        onClick={() => setShowAddModal(false)}
                                        className="px-6 py-3 border-2 border-gray-200 text-base font-medium rounded-xl text-gray-700 
                                                 bg-white hover:bg-gray-50 hover:border-gray-300
                                                 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 
                                                 transition-all duration-200"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        className="px-6 py-3 border border-transparent text-base font-medium rounded-xl text-white 
                                                 bg-indigo-600 hover:bg-indigo-700 
                                                 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 
                                                 transition-all duration-200 shadow-sm"
                                    >
                                        Schedule Appointment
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