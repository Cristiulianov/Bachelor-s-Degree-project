'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { FormTemplate } from '@/types';
import { supabase } from '@/lib/supabase';
import Link from 'next/link';

export default function DashboardPage() {
    const { user } = useAuth();
    const [formTemplates, setFormTemplates] = useState<FormTemplate[]>([]);
    const [loading, setLoading] = useState(true);
    const [deleteLoading, setDeleteLoading] = useState<string | null>(null);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);
    const [userRole, setUserRole] = useState<string | null>(null);

    useEffect(() => {
        fetchUserRole();
        fetchFormTemplates();
    }, []);

    const fetchUserRole = async () => {
        try {
            const { data: profile } = await supabase
                .from('profiles')
                .select('role')
                .eq('id', user?.id)
                .single();
            
            setUserRole(profile?.role || null);
        } catch (error) {
            console.error('Error fetching user role:', error);
        }
    };

    const fetchFormTemplates = async () => {
        try {
            const { data, error } = await supabase
                .from('form_templates')
                .select('*')
                .eq('is_active', true)
                .order('created_at', { ascending: false });

            if (error) throw error;
            setFormTemplates(data || []);
        } catch (error) {
            console.error('Error fetching form templates:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (templateId: string) => {
        setDeleteLoading(templateId);
        try {
            // Ștergem doar template-ul
            const { error: templateError } = await supabase
                .from('form_templates')
                .delete()
                .eq('id', templateId);

            if (templateError) throw templateError;

            // Actualizăm lista de formulare
            setFormTemplates(formTemplates.filter(template => template.id !== templateId));
            setShowDeleteConfirm(null);
        } catch (error) {
            console.error('Error deleting form template:', error);
        } finally {
            setDeleteLoading(null);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-gray-50">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-500"></div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white py-8 px-4 sm:px-6 lg:px-8">
            <div className="max-w-7xl mx-auto">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-8">
                    <div className="flex-1 min-w-0">
                        <h2 className="text-3xl font-bold leading-7 text-gray-900 sm:text-4xl sm:truncate bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                            Medical Forms
                        </h2>
                        <p className="mt-2 text-sm text-gray-500">
                            Complete medical forms for your needs
                        </p>
                    </div>
                    {userRole === 'admin' && (
                        <div className="mt-4 sm:mt-0 flex space-x-3">
                            <Link
                                href="/dashboard/forms/new"
                                className="inline-flex items-center px-6 py-3 border border-transparent rounded-xl shadow-sm text-base font-medium text-white bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transform transition-all duration-200 hover:scale-105"
                            >
                                <svg className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 13h6m-3-3v6m-9 1V7a2 2 0 012-2h6l2 2h6a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
                                </svg>
                                Create Custom Form
                            </Link>
                        </div>
                    )}
                </div>

                <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {/* COVID-19 Form Card */}
                    {/* <div className="bg-white overflow-hidden rounded-2xl shadow-lg transform transition-all duration-200 hover:scale-105 hover:shadow-xl border border-gray-100">
                        <div className="p-6">
                            <div className="flex items-center">
                                <div className="flex-shrink-0 p-3 bg-indigo-100 rounded-lg">
                                    <svg
                                        className="h-8 w-8 text-indigo-600"
                                        fill="none"
                                        viewBox="0 0 24 24"
                                        stroke="currentColor"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth="2"
                                            d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                                        />
                                    </svg>
                                </div>
                                <div className="ml-5">
                                    <h3 className="text-xl font-semibold text-gray-900">
                                        COVID-19 Form
                                    </h3>
                                    <p className="mt-2 text-gray-500">
                                        Standard COVID-19 assessment form
                                    </p>
                                </div>
                            </div>
                            <div className="mt-8">
                                <Link
                                    href="/dashboard/forms/covid"
                                    className="w-full inline-flex items-center justify-center px-6 py-3 border border-transparent text-base font-medium rounded-lg text-white bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transform transition-all duration-200"
                                >
                                    Fill Form
                                    <svg className="ml-2 h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                                    </svg>
                                </Link>
                            </div>
                        </div>
                    </div> */}

                    {/* Dynamic Form Templates */}
                    {formTemplates.map((template) => (
                        <div
                            key={template.id}
                            className="bg-white overflow-hidden rounded-2xl shadow-lg transform transition-all duration-200 hover:shadow-xl border border-gray-100"
                        >
                            <div className="p-6">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center">
                                        <div className="flex-shrink-0 p-3 bg-purple-100 rounded-lg">
                                            <svg
                                                className="h-8 w-8 text-purple-600"
                                                fill="none"
                                                viewBox="0 0 24 24"
                                                stroke="currentColor"
                                            >
                                                <path
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                    strokeWidth="2"
                                                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                                                />
                                            </svg>
                                        </div>
                                        <div className="ml-5">
                                            <h3 className="text-xl font-semibold text-gray-900">
                                                {template.name}
                                            </h3>
                                            <p className="mt-2 text-gray-500">
                                                {template.description}
                                            </p>
                                        </div>
                                    </div>
                                    {userRole === 'admin' && (
                                        <button
                                            onClick={() => setShowDeleteConfirm(template.id)}
                                            className="p-2 text-gray-400 hover:text-red-500 transition-colors duration-200"
                                        >
                                            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                            </svg>
                                        </button>
                                    )}
                                </div>
                                <div className="mt-8 space-y-4">
                                    <Link
                                        href={`/dashboard/forms/${template.id}`}
                                        className="w-full inline-flex items-center justify-center px-6 py-3 border border-transparent text-base font-medium rounded-lg text-white bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 transform transition-all duration-200"
                                    >
                                        Complete Form
                                        <svg className="ml-2 h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                                        </svg>
                                    </Link>
                                </div>

                                {/* Delete Confirmation Dialog */}
                                {showDeleteConfirm === template.id && (
                                    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                                        <div className="bg-white rounded-2xl p-6 max-w-sm w-full">
                                            <h3 className="text-lg font-semibold text-gray-900 mb-2">
                                                Delete Form Template
                                            </h3>
                                            <p className="text-gray-500 mb-4">
                                                Are you sure you want to delete "{template.name}"? This action cannot be undone.
                                            </p>
                                            <div className="flex justify-end space-x-3">
                                                <button
                                                    onClick={() => setShowDeleteConfirm(null)}
                                                    className="px-4 py-2 text-gray-700 hover:text-gray-900 transition-colors duration-200"
                                                >
                                                    Cancel
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(template.id)}
                                                    disabled={deleteLoading === template.id}
                                                    className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 
                                                             focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2
                                                             disabled:opacity-50 disabled:cursor-not-allowed
                                                             transition-colors duration-200"
                                                >
                                                    {deleteLoading === template.id ? (
                                                        <span className="flex items-center">
                                                            <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                                                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                                            </svg>
                                                            Deleting...
                                                        </span>
                                                    ) : (
                                                        'Delete'
                                                    )}
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
} 