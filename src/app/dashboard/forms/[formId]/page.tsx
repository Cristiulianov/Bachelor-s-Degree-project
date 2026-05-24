'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';

interface FormField {
    id: string;
    label: string;
    type: 'text' | 'number' | 'date' | 'select' | 'radio' | 'checkbox';
    options?: string[];
    required: boolean;
}

interface FormTemplate {
    id: string;
    name: string;
    description: string;
    fields: FormField[];
}

export default function FormPage() {
    const params = useParams();
    const formId = params.formId as string;
    const [form, setForm] = useState<FormTemplate | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [formData, setFormData] = useState<Record<string, any>>({});
    const [success, setSuccess] = useState(false);

    useEffect(() => {
        const fetchForm = async () => {
            try {
                const { data, error } = await supabase
                    .from('form_templates')
                    .select('*')
                    .eq('id', formId)
                    .single();

                if (error) throw error;
                if (data) setForm(data);
            } catch (err: any) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };

        fetchForm();
    }, [formId]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        try {
            const { data: { user } } = await supabase.auth.getUser();
            
            if (!user) {
                throw new Error('User not authenticated');
            }

            // Log pentru debugging
            console.log('Current user:', user);
            console.log('Form data to be submitted:', {
                form_id: formId,
                user_id: user.id,
                responses: formData
            });

            // Verifică dacă user și formId există
            if (!user.id || !formId) {
                throw new Error('Missing required data: user_id or form_id');
            }

            const { data, error } = await supabase
                .from('form_responses')
                .insert({
                    form_id: formId,
                    user_id: user.id,
                    responses: formData
                })
                .select('*')
                .single();

            if (error) {
                console.error('Supabase error details:', {
                    code: error.code,
                    message: error.message,
                    details: error.details,
                    hint: error.hint
                });
                throw error;
            }

            console.log('Response saved successfully:', data);
            setFormData({});
            setSuccess(true);
        } catch (err: any) {
            console.error('Full error object:', err);
            setError(err.message || 'Failed to submit form');
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 p-8">
                <div className="max-w-4xl mx-auto">
                    <div className="animate-pulse flex justify-center items-center">
                        <div className="text-gray-600">Loading form...</div>
                    </div>
                </div>
            </div>
        );
    }

    if (error || !form) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 p-8">
                <div className="max-w-4xl mx-auto">
                    <div className="bg-red-50 border border-red-100 rounded-xl p-4">
                        <div className="text-red-600">
                            {error || 'Form not found'}
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 p-8">
            <div className="max-w-4xl mx-auto">
                <div className="mb-8">
                    <h1 className="text-3xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                        {form.name}
                    </h1>
                    <p className="mt-2 text-gray-600">{form.description}</p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="bg-white/80 backdrop-blur-xl rounded-2xl shadow-lg p-6 space-y-6">
                        {form.fields.map((field) => (
                            <div key={field.id} className="space-y-2">
                                <label className="block text-sm font-medium text-gray-700">
                                    {field.label}
                                    {field.required && <span className="text-red-500 ml-1">*</span>}
                                </label>

                                {field.type === 'text' && (
                                    <input
                                        type="text"
                                        required={field.required}
                                        onChange={(e) => setFormData({...formData, [field.id]: e.target.value})}
                                        className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-gray-900 
                                                 bg-white placeholder-gray-400
                                                 focus:ring-2 focus:ring-indigo-500 focus:border-transparent
                                                 hover:border-gray-400 transition-colors duration-200"
                                    />
                                )}
                                
                                {field.type === 'number' && (
                                    <input
                                        type="number"
                                        required={field.required}
                                        onChange={(e) => setFormData({...formData, [field.id]: e.target.value})}
                                        className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-gray-900 
                                                 bg-white placeholder-gray-400
                                                 focus:ring-2 focus:ring-indigo-500 focus:border-transparent
                                                 hover:border-gray-400 transition-colors duration-200"
                                    />
                                )}

                                {field.type === 'date' && (
                                    <input
                                        type="date"
                                        required={field.required}
                                        onChange={(e) => setFormData({...formData, [field.id]: e.target.value})}
                                        className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-gray-900 
                                                 bg-white placeholder-gray-400
                                                 focus:ring-2 focus:ring-indigo-500 focus:border-transparent
                                                 hover:border-gray-400 transition-colors duration-200"
                                    />
                                )}

                                {field.type === 'select' && (
                                    <select
                                        required={field.required}
                                        onChange={(e) => setFormData({...formData, [field.id]: e.target.value})}
                                        className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-gray-900 
                                                 bg-white placeholder-gray-400 appearance-none
                                                 focus:ring-2 focus:ring-indigo-500 focus:border-transparent
                                                 hover:border-gray-400 transition-colors duration-200"
                                    >
                                        <option value="">Select an option</option>
                                        {field.options?.map((option) => (
                                            <option key={option} value={option}>
                                                {option}
                                            </option>
                                        ))}
                                    </select>
                                )}

                                {field.type === 'radio' && (
                                    <div className="space-y-2">
                                        {field.options?.map((option) => (
                                            <div key={option} className="flex items-center">
                                                <input
                                                    type="radio"
                                                    name={field.id}
                                                    value={option}
                                                    required={field.required}
                                                    onChange={(e) => setFormData({...formData, [field.id]: e.target.value})}
                                                    className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300"
                                                />
                                                <label className="ml-2 text-sm text-gray-700">
                                                    {option}
                                                </label>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {field.type === 'checkbox' && (
                                    <div className="flex items-center">
                                        <input
                                            type="checkbox"
                                            required={field.required}
                                            onChange={(e) => setFormData({...formData, [field.id]: e.target.checked})}
                                            className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                                        />
                                        <label className="ml-2 text-sm text-gray-700">
                                            {field.label}
                                        </label>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>

                    <div className="flex justify-end">
                        <button
                            type="submit"
                            className="px-6 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 
                                     text-white rounded-xl hover:from-indigo-700 hover:to-purple-700 
                                     transition-all duration-200"
                        >
                            Submit Form
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
