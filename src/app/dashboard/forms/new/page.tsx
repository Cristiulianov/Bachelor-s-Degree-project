'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';

interface FormField {
    id: string;
    label: string;
    type: 'text' | 'number' | 'date' | 'select' | 'radio' | 'checkbox';
    options?: string[];
    required: boolean;
}

export default function NewFormPage() {
    const router = useRouter();
    const [formName, setFormName] = useState('');
    const [formDescription, setFormDescription] = useState('');
    const [fields, setFields] = useState<FormField[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const addField = () => {
        const newField: FormField = {
            id: Date.now().toString(),
            label: '',
            type: 'text',
            required: false,
            options: [],
        };
        setFields([...fields, newField]);
    };

    const updateField = (id: string, updates: Partial<FormField>) => {
        setFields(fields.map(field => 
            field.id === id ? { ...field, ...updates } : field
        ));
    };

    const removeField = (id: string) => {
        setFields(fields.filter(field => field.id !== id));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        
        // Verificări inițiale
        if (fields.length === 0) {
            setError('Adaugă cel puțin un câmp în formular');
            return;
        }
        if (!formName.trim()) {
            setError('Numele formularului este obligatoriu');
            return;
        }

        setLoading(true);
        setError('');

        try {
            const { data: { user } } = await supabase.auth.getUser();
            
            if (!user) {
                throw new Error('Utilizatorul nu este autentificat');
            }

            const { error: supabaseError } = await supabase
                .from('form_templates')
                .insert([
                    {
                        name: formName,
                        description: formDescription,
                        fields: fields,
                        is_active: true,
                        user_id: user.id,
                    }
                ]);

            if (supabaseError) throw supabaseError;

            // Resetăm starea și redirecționăm
            setFormName('');
            setFormDescription('');
            setFields([]);
            setLoading(false);
            
            // Folosim replace în loc de push pentru a preveni navigarea înapoi
            router.replace('/dashboard');
            
        } catch (err: any) {
            setError(err.message || 'Nu s-a putut crea formularul');
            setLoading(false);
        }
    };

    useEffect(() => {
        // Cleanup function
        return () => {
            setLoading(false);
            setError('');
        };
    }, []);

    return (
        <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 py-8 px-4 sm:px-6 lg:px-8">
            <div className="max-w-4xl mx-auto">
                {/* Header */}
                <div className="mb-8">
                    <h1 className="text-3xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                        Create New Form Template
                    </h1>
                    <p className="mt-2 text-gray-600">
                        Design a custom form template that clients can fill out
                    </p>
                </div>

                {error && (
                    <div className="mb-6 p-4 bg-red-50 border border-red-100 rounded-xl">
                        <div className="flex items-center text-red-600">
                            <svg className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" 
                                      d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            {error}
                        </div>
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="bg-white/80 backdrop-blur-xl rounded-2xl shadow-lg p-6 space-y-6">
                        {/* Form Details */}
                        <div className="space-y-4">
                            <div>
                                <label htmlFor="formName" className="block text-sm font-medium text-gray-700 mb-1">
                                    Form Name
                                </label>
                                <input
                                    type="text"
                                    id="formName"
                                    value={formName}
                                    onChange={(e) => setFormName(e.target.value)}
                                    required
                                    className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-gray-900 
                                             focus:ring-2 focus:ring-indigo-500 focus:border-transparent
                                             hover:border-gray-400 transition-colors duration-200"
                                    placeholder="Enter form name"
                                />
                            </div>
                            <div>
                                <label htmlFor="formDescription" className="block text-sm font-medium text-gray-700 mb-1">
                                    Description
                                </label>
                                <textarea
                                    id="formDescription"
                                    value={formDescription}
                                    onChange={(e) => setFormDescription(e.target.value)}
                                    required
                                    rows={3}
                                    className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-gray-900 
                                             focus:ring-2 focus:ring-indigo-500 focus:border-transparent
                                             hover:border-gray-400 transition-colors duration-200"
                                    placeholder="Enter form description"
                                />
                            </div>
                        </div>

                        {/* Form Fields */}
                        <div className="space-y-4">
                            <div className="flex items-center justify-between">
                                <h3 className="text-lg font-semibold text-gray-900">Form Fields</h3>
                                <button
                                    type="button"
                                    onClick={addField}
                                    className="inline-flex items-center px-4 py-2 border border-transparent rounded-lg
                                             text-sm font-medium text-white bg-gradient-to-r from-indigo-600 to-purple-600 
                                             hover:from-indigo-700 hover:to-purple-700 focus:outline-none focus:ring-2 
                                             focus:ring-offset-2 focus:ring-indigo-500 transition-all duration-200"
                                >
                                    <svg className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
                                    </svg>
                                    Add Field
                                </button>
                            </div>

                            {fields.map((field) => (
                                <div key={field.id} className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm space-y-4">
                                    <div className="flex items-center justify-between">
                                        <h4 className="text-sm font-medium text-gray-700">Field #{fields.indexOf(field) + 1}</h4>
                                        <button
                                            type="button"
                                            onClick={() => removeField(field.id)}
                                            className="text-red-500 hover:text-red-700 transition-colors duration-200 p-1 rounded-lg hover:bg-red-50"
                                        >
                                            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                            </svg>
                                        </button>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                                Label
                                            </label>
                                            <input
                                                type="text"
                                                value={field.label}
                                                onChange={(e) => updateField(field.id, { label: e.target.value })}
                                                className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-gray-900 
                                                         placeholder-gray-400 bg-white
                                                         focus:ring-2 focus:ring-indigo-500 focus:border-transparent
                                                         hover:border-gray-400 transition-colors duration-200"
                                                placeholder="Field label"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                                Type
                                            </label>
                                            <select
                                                value={field.type}
                                                onChange={(e) => updateField(field.id, { 
                                                    type: e.target.value as FormField['type'],
                                                    options: e.target.value === 'text' ? [] : field.options
                                                })}
                                                className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-gray-900 
                                                         bg-white appearance-none
                                                         focus:ring-2 focus:ring-indigo-500 focus:border-transparent
                                                         hover:border-gray-400 transition-colors duration-200"
                                            >
                                                <option value="text">Text</option>
                                                <option value="number">Number</option>
                                                <option value="date">Date</option>
                                                <option value="select">Select</option>
                                                <option value="radio">Radio</option>
                                                <option value="checkbox">Checkbox</option>
                                            </select>
                                        </div>
                                    </div>

                                    {(field.type === 'select' || field.type === 'radio') && (
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                                Options (comma-separated)
                                            </label>
                                            <input
                                                type="text"
                                                value={field.options?.join(', ') || ''}
                                                onChange={(e) => updateField(field.id, { 
                                                    options: e.target.value.split(',').map(opt => opt.trim())
                                                })}
                                                className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-gray-900 
                                                         placeholder-gray-400 bg-white
                                                         focus:ring-2 focus:ring-indigo-500 focus:border-transparent
                                                         hover:border-gray-400 transition-colors duration-200"
                                                placeholder="Option 1, Option 2, Option 3"
                                            />
                                        </div>
                                    )}

                                    <div className="flex items-center">
                                        <input
                                            type="checkbox"
                                            checked={field.required}
                                            onChange={(e) => updateField(field.id, { required: e.target.checked })}
                                            className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                                        />
                                        <label className="ml-2 text-sm text-gray-700">Required field</label>
                                    </div>
                                </div>
                            ))}

                            {fields.length === 0 && (
                                <div className="text-center py-8 text-gray-500">
                                    No fields added yet. Click "Add Field" to start building your form.
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Submit Button */}
                    <div className="flex justify-end">
                        <button
                            type="submit"
                            disabled={loading || fields.length === 0}
                            className={`inline-flex items-center px-6 py-3 border border-transparent rounded-xl shadow-sm 
                                      text-base font-medium text-white bg-gradient-to-r from-indigo-600 to-purple-600 
                                      hover:from-indigo-700 hover:to-purple-700 focus:outline-none focus:ring-2 
                                      focus:ring-offset-2 focus:ring-indigo-500 transition-all duration-200
                                      ${(loading || fields.length === 0) ? 'opacity-50 cursor-not-allowed' : ''}`}
                        >
                            {loading ? (
                                <>
                                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                    </svg>
                                    Se creează formularul...
                                </>
                            ) : (
                                'Creează formular'
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
} 