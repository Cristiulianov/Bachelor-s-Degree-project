'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { User, Session } from '@/types';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'next/navigation';

interface AuthContextType {
    user: User | null;
    loading: boolean;
    signIn: (email: string, password: string) => Promise<void>;
    signUp: (email: string, password: string, metadata: any) => Promise<void>;
    signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
    user: null,
    loading: true,
    signIn: async () => {},
    signUp: async () => {},
    signOut: async () => {},
});

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);
    const router = useRouter();

    const fetchUserProfile = async (userId: string) => {
        try {
            const { data: profile, error } = await supabase
                .from('profiles')
                .select('*')
                .eq('id', userId)
                .single();

            if (error) throw error;

            return profile;
        } catch (error) {
            console.error('Error fetching user profile:', error);
            return null;
        }
    };

    const updateUserWithProfile = async (currentUser: User) => {
        const profile = await fetchUserProfile(currentUser.id);
        if (profile) {
            const updatedUser = {
                ...currentUser,
                user_metadata: {
                    ...currentUser.user_metadata,
                    role: profile.role,
                    full_name: profile.full_name
                }
            };
            setUser(updatedUser as User);
            return updatedUser;
        }
        return currentUser;
    };

    useEffect(() => {
        // Initialize session persistence
        supabase.auth.getSession().then(async ({ data: { session } }) => {
            console.log("SESSION:", session)
            console.log("USER:", session?.user)
            
            if (session?.user) {
                const updatedUser = await updateUserWithProfile(session.user as User);
                setUser(updatedUser as User);
                // Only redirect if we're not already on the dashboard
                if (!window.location.pathname.includes('/dashboard')) {
                    router.push('/dashboard');
                }
            }
            setLoading(false);
        });

        // Listen for auth state changes
        const {
            data: { subscription },
        } = supabase.auth.onAuthStateChange(async (event, session) => {
            console.log('Auth state changed:', event, session);
            
            if (session?.user) {
                const updatedUser = await updateUserWithProfile(session.user as User);
                setUser(updatedUser as User);
                // Only redirect if we're not already on the dashboard
                if (event === 'SIGNED_IN' && !window.location.pathname.includes('/dashboard')) {
                    router.push('/dashboard');
                }
            } else {
                setUser(null);
                if (event === 'SIGNED_OUT') {
                    router.push('/auth/login');
                }
            }
            setLoading(false);
        });

        return () => subscription.unsubscribe();
    }, [router]);

    const signIn = async (email: string, password: string) => {
        try {
            const { data, error } = await supabase.auth.signInWithPassword({
                email,
                password,
            });

            if (error) throw error;
            if (data.user) {
                await updateUserWithProfile(data.user as User);
            }
        } catch (error) {
            console.error('Error signing in:', error);
            throw error;
        }
    };

    const signUp = async (email: string, password: string, metadata: any) => {
        try {
            const { error } = await supabase.auth.signUp({
                email,
                password,
                options: {
                    data: {
                        ...metadata,
                        role: metadata.role || 'client', // Default role is client
                    },
                },
            });

            if (error) throw error;
        } catch (error) {
            console.error('Error signing up:', error);
            throw error;
        }
    };

    const signOut = async () => {
        try {
            const { error } = await supabase.auth.signOut();
            if (error) throw error;
            setUser(null);
            router.push('/auth/login');
        } catch (error) {
            console.error('Error signing out:', error);
            throw error;
        }
    };

    const value = {
        user,
        loading,
        signIn,
        signUp,
        signOut,
    };

    return (
        <AuthContext.Provider value={value}>
            {!loading && children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}; 