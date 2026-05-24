'use client';

import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'next/navigation';

const covidFormFields = [
    { id: 'temperature', label: 'Body Temperature (°C)', type: 'number', required: true },
    { id: 'symptoms', label: 'Symptoms', type: 'select', required: true, options: [
        'None',
        'Fever',
        'Cough',
        'Shortness of breath',
        'Loss of taste/smell',
        'Fatigue',
        'Multiple symptoms'
    ]},
    { id: 'contact', label: 'Contact with COVID-19 positive person in last 14 days?', type: 'select', required: true, options: ['Yes', 'No', 'Unknown']},
    { id: 'tested', label: 'Previously tested for COVID-19?', type: 'select', required: true, options: ['Yes - Positive', 'Yes - Negative', 'No']},
    { id: 'vaccination', label: 'Vaccination Status', type: 'select', required: true, options: [
        'Not vaccinated',
        'Partially vaccinated',
        'Fully vaccinated',
        'Fully vaccinated + Booster'
    ]},
    { id: 'notes', label: 'Additional Notes', type: 'text', required: false },
];

export default function CovidFormPage() {
    const { user } = useAuth();
    const router = useRouter();
    const [formData, setFormData] = useState<Record<string, any>>({});
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            const { error } = await supabase
                .from('form_submissions')
                .insert([
                    {
                        template_id: 'covid',
                        patient_id: user?.id,
                        data: formData,
                    },
                ]);

            if (error) throw error;
            router.push('/dashboard');
        } catch (error) {
            console.error('Error submitting form:', error);
            setError('Failed to submit form. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const handleInputChange = (field: string, value: string | number) => {
        setFormData((prev) => ({
            ...prev,
            [field]: value,
        }));
    };

    return (
        <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white py-8 px-4 sm:px-6 lg:px-8">
            <div className="max-w-4xl mx-auto">
                <div className="text-center mb-10">
                    <h1 className="text-3xl font-bold text-gray-900 sm:text-4xl bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                        COVID-19 Assessment Form
                    </h1>
                    <p className="mt-3 text-lg text-gray-500">
                        Please fill out this form accurately to help us assess your COVID-19 status
                    </p>
                </div>

                <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
                    <form onSubmit={handleSubmit} className="divide-y divide-gray-200">
                        {error && (
                            <div className="p-4 bg-red-50">
                                <div className="flex">
                                    <div className="flex-shrink-0">
                                        <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                                        </svg>
                                    </div>
                                    <div className="ml-3">
                                        <p className="text-sm font-medium text-red-800">{error}</p>
                                    </div>
                                </div>
                            </div>
                        )}

                        <div className="px-8 py-6 space-y-8">
                            {covidFormFields.map((field) => (
                                <div key={field.id} className="relative">
                                    <label
                                        htmlFor={field.id}
                                        className="block text-sm font-medium text-gray-700 mb-2 flex items-center"
                                    >
                                        {field.label}
                                        {field.required && (
                                            <span className="ml-1 text-red-500 text-xs">*</span>
                                        )}
                                    </label>
                                    <div className="relative rounded-lg shadow-sm">
                                        {field.type === 'select' ? (
                                            <select
                                                id={field.id}
                                                required={field.required}
                                                className="block w-full pl-3 pr-10 py-3 text-base text-gray-900 bg-white border-gray-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 rounded-lg transition-all duration-200 hover:border-indigo-300"
                                                value={formData[field.id] || ''}
                                                onChange={(e) => handleInputChange(field.id, e.target.value)}
                                            >
                                                <option value="" className="text-gray-500">Select an option</option>
                                                {field.options?.map((option) => (
                                                    <option key={option} value={option} className="text-gray-900">
                                                        {option}
                                                    </option>
                                                ))}
                                            </select>
                                        ) : field.type === 'number' ? (
                                            <input
                                                type="number"
                                                id={field.id}
                                                required={field.required}
                                                step="0.1"
                                                className="block w-full pl-3 pr-10 py-3 text-base text-gray-900 bg-white border-gray-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 rounded-lg transition-all duration-200 hover:border-indigo-300"
                                                value={formData[field.id] || ''}
                                                onChange={(e) => handleInputChange(field.id, parseFloat(e.target.value))}
                                            />
                                        ) : (
                                            <input
                                                type="text"
                                                id={field.id}
                                                required={field.required}
                                                className="block w-full pl-3 pr-10 py-3 text-base text-gray-900 bg-white border-gray-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 rounded-lg transition-all duration-200 hover:border-indigo-300"
                                                value={formData[field.id] || ''}
                                                onChange={(e) => handleInputChange(field.id, e.target.value)}
                                            />
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="px-8 py-6 bg-gray-50 flex items-center justify-between">
                            <button
                                type="button"
                                onClick={() => router.push('/dashboard')}
                                className="inline-flex items-center px-6 py-3 border border-gray-300 shadow-sm text-base font-medium rounded-lg text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-all duration-200"
                            >
                                <svg className="mr-2 h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                                </svg>
                                Back
                            </button>
                            <button
                                type="submit"
                                disabled={loading}
                                className={`inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-lg text-white bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-all duration-200 ${
                                    loading ? 'opacity-50 cursor-not-allowed' : ''
                                }`}
                            >
                                {loading ? (
                                    <>
                                        <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                        </svg>
                                        Submitting...
                                    </>
                                ) : (
                                    <>
                                        Submit Form
                                        <svg className="ml-2 h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                                        </svg>
                                    </>
                                )}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
} 