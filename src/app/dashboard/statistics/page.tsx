'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { Statistics } from '@/types';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    BarElement,
    Title,
    Tooltip,
    Legend,
    ArcElement,
} from 'chart.js';
import { Bar, Pie } from 'react-chartjs-2';

ChartJS.register(
    CategoryScale,
    LinearScale,
    BarElement,
    Title,
    Tooltip,
    Legend,
    ArcElement
);

interface FormStatistics {
    totalForms: number;
    totalResponses: number;
    formsByType: {
        name: string;
        count: number;
    }[];
    responseRate: number;
}

interface FormDetailedStatistics {
    id: string;
    name: string;
    description: string;
    totalResponses: number;
    createdAt: string;
    lastResponse?: string;
    responseRate: number;
}

export default function StatisticsPage() {
    const { user } = useAuth();
    const [statistics, setStatistics] = useState<Statistics | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [formStats, setFormStats] = useState<FormStatistics | null>(null);
    const [formDetailedStats, setFormDetailedStats] = useState<FormDetailedStatistics[]>([]);

    useEffect(() => {
        fetchStatistics();
    }, []);

    const fetchStatistics = async () => {
        try {
            // Fetch total patients (clients)
            const { count: totalPatients } = await supabase
                .from('profiles')
                .select('*', { count: 'exact' })
                .eq('role', 'client');

            // Fetch total doctors
            const { count: totalDoctors } = await supabase
                .from('profiles')
                .select('*', { count: 'exact' })
                .eq('role', 'doctor');

            // Fetch total hospitals
            const { count: totalHospitals } = await supabase
                .from('hospitals')
                .select('*', { count: 'exact' });

            // Fetch form submissions grouped by template
            const { data: formSubmissions, error: submissionsError } = await supabase
                .from('form_submissions')
                .select(`
                    *,
                    form_templates (
                        id,
                        name
                    )
                `);

            if (submissionsError) throw submissionsError;

            // Procesăm datele pentru grafic
            const submissionsByTemplate = formSubmissions?.reduce((acc, submission) => {
                const templateName = submission.form_templates?.name || 'Unknown';
                acc[templateName] = (acc[templateName] || 0) + 1;
                return acc;
            }, {} as Record<string, number>);

            // Convertim datele în formatul necesar pentru grafic
            const formSubmissionsArray = Object.entries(submissionsByTemplate || {}).map(
                ([name, count]) => ({
                    templateName: name,
                    count: count,
                })
            );

            // Fetch appointments by status
            const { data: appointments } = await supabase
                .from('appointments')
                .select('status');

            // Count appointments by status
            const appointmentsByStatus = appointments?.reduce(
                (acc, curr) => {
                    acc[curr.status] = (acc[curr.status] || 0) + 1;
                    return acc;
                },
                {} as Record<string, number>
            );

            // Fetch average rating
            const { data: ratings } = await supabase
                .from('feedback')
                .select('rating');

            const averageRating =
                ratings?.reduce((acc, curr) => acc + curr.rating, 0) /
                    (ratings?.length || 1) || 0;

            // Fetch form statistics
            const { data: formTemplates, error: formError } = await supabase
                .from('form_templates')
                .select('*');

            if (formError) throw formError;

            const { data: formResponses, error: responsesError } = await supabase
                .from('form_responses')
                .select('*');

            if (responsesError) throw responsesError;

            // Calculate form statistics
            const totalForms = formTemplates?.length || 0;
            const totalResponses = formResponses?.length || 0;
            const responseRate = totalForms > 0 ? (totalResponses / totalForms) * 100 : 0;

            // Group forms by type
            const formsByType = formTemplates?.reduce((acc, form) => {
                const type = form.type || 'General';
                const existingType = acc.find(t => t.name === type);
                if (existingType) {
                    existingType.count++;
                } else {
                    acc.push({ name: type, count: 1 });
                }
                return acc;
            }, [] as { name: string; count: number }[]) || [];

            // Fetch detailed statistics for each form
            const detailedStats = await Promise.all(
                formTemplates.map(async (form) => {
                    const { data: responses, error: responsesError } = await supabase
                        .from('form_responses')
                        .select('created_at')
                        .eq('form_id', form.id)
                        .order('created_at', { ascending: false });

                    if (responsesError) throw responsesError;

                    return {
                        id: form.id,
                        name: form.name,
                        description: form.description,
                        totalResponses: responses?.length || 0,
                        createdAt: form.created_at,
                        lastResponse: responses?.[0]?.created_at,
                        responseRate: responses ? (responses.length / totalPatients) * 100 : 0
                    };
                })
            );

            setFormDetailedStats(detailedStats);

            setStatistics({
                totalPatients: totalPatients || 0,
                totalDoctors: totalDoctors || 0,
                totalHospitals: totalHospitals || 0,
                formSubmissions: formSubmissionsArray,
                appointmentsByStatus: appointmentsByStatus || {},
                averageRating,
            });

            setFormStats({
                totalForms,
                totalResponses,
                formsByType,
                responseRate
            });
        } catch (error) {
            console.error('Error fetching statistics:', error);
            setError('Failed to load statistics');
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-gray-50">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-500"></div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
                <div className="bg-white rounded-2xl shadow-xl p-6 max-w-lg w-full">
                    <div className="flex items-center text-red-600">
                        <svg className="h-6 w-6 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <h3 className="text-lg font-semibold">Error Loading Statistics</h3>
                    </div>
                    <p className="mt-2 text-gray-600">{error}</p>
                </div>
            </div>
        );
    }

    const formSubmissionsData = {
        labels: statistics?.formSubmissions?.map((s) => s.templateName) || [],
        datasets: [
            {
                label: 'Număr de completări',
                data: statistics?.formSubmissions?.map((s) => s.count) || [],
                backgroundColor: [
                    'rgba(99, 102, 241, 0.5)',
                    'rgba(52, 211, 153, 0.5)',
                    'rgba(239, 68, 68, 0.5)',
                    'rgba(245, 158, 11, 0.5)',
                    'rgba(147, 51, 234, 0.5)',
                ],
                borderColor: [
                    'rgba(99, 102, 241, 1)',
                    'rgba(52, 211, 153, 1)',
                    'rgba(239, 68, 68, 1)',
                    'rgba(245, 158, 11, 1)',
                    'rgba(147, 51, 234, 1)',
                ],
                borderWidth: 1,
            },
        ],
    };

    const appointmentsData = {
        labels: Object.keys(statistics?.appointmentsByStatus || {}),
        datasets: [
            {
                data: Object.values(statistics?.appointmentsByStatus || {}),
                backgroundColor: [
                    'rgba(99, 102, 241, 0.7)',
                    'rgba(52, 211, 153, 0.7)',
                    'rgba(239, 68, 68, 0.7)',
                    'rgba(245, 158, 11, 0.7)',
                ],
                borderColor: [
                    'rgba(99, 102, 241, 1)',
                    'rgba(52, 211, 153, 1)',
                    'rgba(239, 68, 68, 1)',
                    'rgba(245, 158, 11, 1)',
                ],
                borderWidth: 1,
            },
        ],
    };

    return (
        <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white py-8 px-4 sm:px-6 lg:px-8">
            <div className="max-w-7xl mx-auto">
                <div className="text-center mb-10">
                    <h1 className="text-3xl font-bold sm:text-4xl bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                        Medical Statistics Dashboard
                    </h1>
                    <p className="mt-3 text-lg text-gray-500">
                        Overview of your medical practice performance and metrics
                    </p>
                </div>

                {/* Summary Cards */}
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4 mb-8">
                    {/* Total Patients Card */}
                    <div className="bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-xl transition-shadow duration-300">
                        <div className="p-6">
                            <div className="flex items-center">
                                <div className="flex-shrink-0 p-3 bg-indigo-100 rounded-lg">
                                    <svg className="h-8 w-8 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                    </svg>
                                </div>
                                <div className="ml-5">
                                    <p className="text-sm font-medium text-gray-500">Total Patients</p>
                                    <p className="mt-1 text-2xl font-semibold text-gray-900">{statistics?.totalPatients}</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Total Doctors Card */}
                    <div className="bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-xl transition-shadow duration-300">
                        <div className="p-6">
                            <div className="flex items-center">
                                <div className="flex-shrink-0 p-3 bg-purple-100 rounded-lg">
                                    <svg className="h-8 w-8 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5.121 17.804A13.937 13.937 0 0112 16c2.5 0 4.847.655 6.879 1.804M15 10a3 3 0 11-6 0 3 3 0 016 0zm6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                    </svg>
                                </div>
                                <div className="ml-5">
                                    <p className="text-sm font-medium text-gray-500">Total Doctors</p>
                                    <p className="mt-1 text-2xl font-semibold text-gray-900">{statistics?.totalDoctors}</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Total Hospitals Card */}
                    <div className="bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-xl transition-shadow duration-300">
                        <div className="p-6">
                            <div className="flex items-center">
                                <div className="flex-shrink-0 p-3 bg-green-100 rounded-lg">
                                    <svg className="h-8 w-8 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                                    </svg>
                                </div>
                                <div className="ml-5">
                                    <p className="text-sm font-medium text-gray-500">Total Hospitals</p>
                                    <p className="mt-1 text-2xl font-semibold text-gray-900">{statistics?.totalHospitals}</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Average Rating Card */}
                    <div className="bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-xl transition-shadow duration-300">
                        <div className="p-6">
                            <div className="flex items-center">
                                <div className="flex-shrink-0 p-3 bg-yellow-100 rounded-lg">
                                    <svg className="h-8 w-8 text-yellow-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
                                    </svg>
                                </div>
                                <div className="ml-5">
                                    <p className="text-sm font-medium text-gray-500">Average Rating</p>
                                    <p className="mt-1 text-2xl font-semibold text-gray-900">{statistics?.averageRating.toFixed(1)}/5.0</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Form Statistics Cards */}
                <div className="mb-8">
                    <h2 className="text-xl font-semibold text-gray-900 mb-4">Form Analytics</h2>
                    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                        {/* Total Forms Card */}
                        <div className="bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-xl transition-shadow duration-300">
                            <div className="p-6">
                                <div className="flex items-center">
                                    <div className="flex-shrink-0 p-3 bg-blue-100 rounded-lg">
                                        <svg className="h-8 w-8 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                        </svg>
                                    </div>
                                    <div className="ml-5">
                                        <p className="text-sm font-medium text-gray-500">Total Forms</p>
                                        <p className="mt-1 text-2xl font-semibold text-gray-900">
                                            {formStats?.totalForms || 0}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Total Responses Card */}
                        <div className="bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-xl transition-shadow duration-300">
                            <div className="p-6">
                                <div className="flex items-center">
                                    <div className="flex-shrink-0 p-3 bg-green-100 rounded-lg">
                                        <svg className="h-8 w-8 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                                        </svg>
                                    </div>
                                    <div className="ml-5">
                                        <p className="text-sm font-medium text-gray-500">Total Responses</p>
                                        <p className="mt-1 text-2xl font-semibold text-gray-900">
                                            {formStats?.totalResponses || 0}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Response Rate Card */}
                        <div className="bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-xl transition-shadow duration-300">
                            <div className="p-6">
                                <div className="flex items-center">
                                    <div className="flex-shrink-0 p-3 bg-purple-100 rounded-lg">
                                        <svg className="h-8 w-8 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                                        </svg>
                                    </div>
                                    <div className="ml-5">
                                        <p className="text-sm font-medium text-gray-500">Response Rate</p>
                                        <p className="mt-1 text-2xl font-semibold text-gray-900">
                                            {formStats?.responseRate.toFixed(1)}%
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Forms by Type Chart */}
                <div className="bg-white rounded-2xl shadow-lg p-6 mb-8">
                    <h3 className="text-xl font-semibold text-gray-900 mb-6">
                        Forms by Type
                    </h3>
                    <div className="h-64">
                        <Bar
                            data={{
                                labels: formStats?.formsByType.map(type => type.name) || [],
                                datasets: [
                                    {
                                        label: 'Number of Forms',
                                        data: formStats?.formsByType.map(type => type.count) || [],
                                        backgroundColor: 'rgba(147, 51, 234, 0.5)',
                                        borderColor: 'rgba(147, 51, 234, 1)',
                                        borderWidth: 1,
                                    },
                                ],
                            }}
                            options={{
                                responsive: true,
                                maintainAspectRatio: false,
                                plugins: {
                                    legend: {
                                        display: false,
                                    },
                                },
                                scales: {
                                    y: {
                                        beginAtZero: true,
                                        grid: {
                                            color: 'rgba(0, 0, 0, 0.05)',
                                        },
                                    },
                                    x: {
                                        grid: {
                                            display: false,
                                        },
                                    },
                                },
                            }}
                        />
                    </div>
                </div>

                {/* Charts */}
                <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
                    <div className="bg-white rounded-2xl shadow-lg p-6 hover:shadow-xl transition-shadow duration-300">
                        <h3 className="text-xl font-semibold text-gray-900 mb-6">
                            Form Submissions by Type
                        </h3>
                        <div className="h-64">
                            <Bar
                                data={formSubmissionsData}
                                options={{
                                    responsive: true,
                                    maintainAspectRatio: false,
                                    plugins: {
                                        legend: {
                                            display: true,
                                            position: 'top',
                                        },
                                        title: {
                                            display: true,
                                            text: 'Formulare completate pe tip',
                                            font: {
                                                size: 16,
                                            }
                                        },
                                    },
                                    scales: {
                                        y: {
                                            beginAtZero: true,
                                            grid: {
                                                color: 'rgba(0, 0, 0, 0.05)',
                                            },
                                            ticks: {
                                                precision: 0
                                            }
                                        },
                                        x: {
                                            grid: {
                                                display: false,
                                            },
                                        },
                                    },
                                    animation: {
                                        duration: 2000,
                                    },
                                }}
                            />
                        </div>
                    </div>

                    <div className="bg-white rounded-2xl shadow-lg p-6 hover:shadow-xl transition-shadow duration-300">
                        <h3 className="text-xl font-semibold text-gray-900 mb-6">
                            Appointments by Status
                        </h3>
                        <div className="h-64">
                            <Pie
                                data={appointmentsData}
                                options={{
                                    responsive: true,
                                    maintainAspectRatio: false,
                                    plugins: {
                                        legend: {
                                            position: 'bottom',
                                        },
                                    },
                                }}
                            />
                        </div>
                    </div>
                </div>

                {/* Individual Form Statistics */}
                <div className="mt-8">
                    <h2 className="text-xl font-semibold text-gray-900 mb-6">Individual Form Statistics</h2>
                    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                        {formDetailedStats.map((form) => (
                            <div key={form.id} className="bg-white rounded-2xl shadow-lg p-6 hover:shadow-xl transition-shadow duration-300">
                                <div className="flex items-center justify-between mb-4">
                                    <h3 className="text-lg font-semibold text-gray-900 truncate" title={form.name}>
                                        {form.name}
                                    </h3>
                                    <div className="flex-shrink-0 p-2 bg-indigo-100 rounded-lg">
                                        <svg className="h-6 w-6 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                        </svg>
                                    </div>
                                </div>

                                <p className="text-sm text-gray-500 mb-4 line-clamp-2" title={form.description}>
                                    {form.description}
                                </p>

                                <div className="space-y-3">
                                    <div className="flex justify-between items-center">
                                        <span className="text-sm text-gray-500">Total Responses:</span>
                                        <span className="text-sm font-medium text-gray-900">{form.totalResponses}</span>
                                    </div>

                                    <div className="flex justify-between items-center">
                                        <span className="text-sm text-gray-500">Response Rate:</span>
                                        <span className="text-sm font-medium text-gray-900">
                                            {form.responseRate.toFixed(1)}%
                                        </span>
                                    </div>

                                    <div className="flex justify-between items-center">
                                        <span className="text-sm text-gray-500">Created:</span>
                                        <span className="text-sm font-medium text-gray-900">
                                            {new Date(form.createdAt).toLocaleDateString()}
                                        </span>
                                    </div>

                                    {form.lastResponse && (
                                        <div className="flex justify-between items-center">
                                            <span className="text-sm text-gray-500">Last Response:</span>
                                            <span className="text-sm font-medium text-gray-900">
                                                {new Date(form.lastResponse).toLocaleDateString()}
                                            </span>
                                        </div>
                                    )}

                                    <div className="mt-4 pt-4 border-t border-gray-100">
                                        <div className="relative pt-1">
                                            <div className="flex mb-2 items-center justify-between">
                                                <div>
                                                    <span className="text-xs font-semibold inline-block py-1 px-2 uppercase rounded-full text-indigo-600 bg-indigo-200">
                                                        Completion Rate
                                                    </span>
                                                </div>
                                                <div className="text-right">
                                                    <span className="text-xs font-semibold inline-block text-indigo-600">
                                                        {form.responseRate.toFixed(1)}%
                                                    </span>
                                                </div>
                                            </div>
                                            <div className="overflow-hidden h-2 mb-4 text-xs flex rounded bg-indigo-200">
                                                <div
                                                    style={{ width: `${form.responseRate}%` }}
                                                    className="shadow-none flex flex-col text-center whitespace-nowrap text-white justify-center bg-indigo-500"
                                                ></div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
} 