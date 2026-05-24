'use client';

import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
    HomeIcon,
    ChartBarIcon,
    UserGroupIcon,
    BuildingOfficeIcon,
    ChatBubbleLeftRightIcon,
    StarIcon,
    CalendarIcon,
    DocumentTextIcon,
} from '@heroicons/react/24/outline';
import { useState, useEffect } from 'react';
import { isAdmin, isDoctor, isClient, getRoleName } from '@/utils/roles';
import { UserRole } from '@/types';

// Definim navigarea pentru fiecare rol
const navigationConfig = {
    client: [
        { name: 'My Forms', href: '/dashboard', icon: HomeIcon },
        { name: 'My Appointments', href: '/dashboard/appointments', icon: CalendarIcon },
        { name: 'Doctors', href: '/dashboard/doctors', icon: UserGroupIcon },
        { name: 'Chat with Doctor', href: '/dashboard/chat', icon: ChatBubbleLeftRightIcon },
        { name: 'Give Feedback', href: '/dashboard/feedback', icon: StarIcon },
    ],
    doctor: [
        { name: 'Patient Forms', href: '/dashboard', icon: HomeIcon },
        { name: 'My Appointments', href: '/dashboard/appointments', icon: CalendarIcon },
        { name: 'Statistics', href: '/dashboard/statistics', icon: ChartBarIcon },
        { name: 'Chat', href: '/dashboard/chat', icon: ChatBubbleLeftRightIcon },
        { name: 'Feedback', href: '/dashboard/feedback', icon: StarIcon },
    ],
    admin: [
        { name: 'Dashboard', href: '/dashboard', icon: HomeIcon },
        { name: 'Statistics', href: '/dashboard/statistics', icon: ChartBarIcon },
        { name: 'Doctors', href: '/dashboard/doctors', icon: UserGroupIcon },
        { name: 'Clients', href: '/dashboard/clients', icon: UserGroupIcon },
        { name: 'Hospital Chains', href: '/dashboard/hospital-chains', icon: BuildingOfficeIcon },
        { name: 'Hospitals', href: '/dashboard/hospitals', icon: BuildingOfficeIcon },
        { name: 'Appointments', href: '/dashboard/appointments', icon: CalendarIcon },
        { name: 'Feedback', href: '/dashboard/feedback', icon: StarIcon },
        { name: 'Accounts', href: '/dashboard/accounts', icon: UserGroupIcon },
    ],
};

interface User {
    id: string;
    email: string;
    full_name?: string;
    role?: string;
}

export default function DashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const router = useRouter();
    const { user, signOut } = useAuth();
    const [isLoading, setIsLoading] = useState(true);
    const pathname = usePathname();

    useEffect(() => {
        if (!user) {
            router.push('/auth/login');
        } else {
            setIsLoading(false);
        }
    }, [user, router]);

    if (isLoading || !user) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-500"></div>
            </div>
        );
    }

    // Obținem navigarea specifică rolului utilizatorului
    const userRole = user.user_metadata?.role as UserRole;
    const userNavigation = userRole ? navigationConfig[userRole] : [];

    const handleSignOut = async () => {
        try {
            await signOut();
            router.push('/auth/login');
        } catch (error) {
            console.error('Error signing out:', error);
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
            <div className="flex h-screen">
                {/* Sidebar - Modernizat */}
                <div className="hidden md:flex md:flex-shrink-0">
                    <div className="flex flex-col w-72">
                        <div className="flex flex-col flex-grow overflow-y-auto bg-white shadow-lg rounded-r-2xl">
                            {/* Logo și titlu */}
                            <div className="flex items-center px-6 py-8">
                                <div className="bg-indigo-600 p-2 rounded-lg">
                                    <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
                                    </svg>
                                </div>
                                <h1 className="ml-3 text-xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                                    MedCare
                                </h1>
                            </div>

                            {/* Navigation */}
                            <div className="flex-grow px-4">
                                <nav className="space-y-1">
                                    {userNavigation.map((item) => {
                                        const isActive = pathname === item.href;
                                        return (
                                            <Link
                                                key={item.name}
                                                href={item.href}
                                                className={`group flex items-center px-4 py-3 text-sm font-medium rounded-xl transition-all duration-200 ${
                                                    isActive
                                                        ? 'bg-indigo-50 text-indigo-600'
                                                        : 'text-gray-600 hover:bg-gray-50 hover:text-indigo-600'
                                                }`}
                                            >
                                                <item.icon
                                                    className={`mr-3 flex-shrink-0 h-5 w-5 transition-colors duration-200 ${
                                                        isActive
                                                            ? 'text-indigo-600'
                                                            : 'text-gray-400 group-hover:text-indigo-600'
                                                    }`}
                                                    aria-hidden="true"
                                                />
                                                {item.name}
                                            </Link>
                                        );
                                    })}
                                </nav>
                            </div>

                            {/* User Profile Section */}
                            <div className="flex-shrink-0 p-4 border-t border-gray-200">
                                <div className="flex items-center space-x-4">
                                    <div className="flex-shrink-0">
                                        <div className="h-10 w-10 rounded-full bg-gradient-to-r from-indigo-500 to-purple-500 flex items-center justify-center">
                                            <span className="text-white font-medium text-sm">
                                                {(user.user_metadata?.full_name || user.email).charAt(0).toUpperCase()}
                                            </span>
                                        </div>
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-semibold text-gray-700 truncate">
                                            {user.user_metadata?.full_name || user.email}
                                        </p>
                                        <p className="text-xs text-gray-500 truncate">
                                            {getRoleName(user.user_metadata?.role as UserRole)}
                                        </p>
                                    </div>
                                    <button
                                        onClick={handleSignOut}
                                        className="flex-shrink-0 p-2 text-gray-400 hover:text-gray-500 rounded-lg hover:bg-gray-100 transition-all duration-200"
                                        title="Sign out"
                                    >
                                        <svg
                                            className="h-5 w-5"
                                            fill="none"
                                            viewBox="0 0 24 24"
                                            stroke="currentColor"
                                        >
                                            <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                strokeWidth="2"
                                                d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                                            />
                                        </svg>
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Main Content Area */}
                <div className="flex flex-col flex-1 overflow-hidden">
                    <main className="flex-1 relative overflow-y-auto focus:outline-none">
                        <div className="py-6">
                            <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8">
                                {children}
                            </div>
                        </div>
                    </main>
                </div>
            </div>

            {/* Loading State */}
            {isLoading && (
                <div className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm flex items-center justify-center z-50">
                    <div className="bg-white p-4 rounded-full">
                        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-indigo-600"></div>
                    </div>
                </div>
            )}
        </div>
    );
} 