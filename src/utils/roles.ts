import { User, UserRole } from '@/types';

export const hasRole = (user: User | null, role: UserRole): boolean => {
    if (!user || !user.user_metadata) return false;
    return user.user_metadata.role === role;
};

export const isAdmin = (user: User | null): boolean => {
    return hasRole(user, 'admin');
};

export const isDoctor = (user: User | null): boolean => {
    return hasRole(user, 'doctor');
};

export const isClient = (user: User | null): boolean => {
    return hasRole(user, 'client');
};

// Funcție pentru a verifica dacă utilizatorul are acces la o anumită rută
export const canAccessRoute = (user: User | null, allowedRoles: UserRole[]): boolean => {
    if (!user || !user.user_metadata?.role) return false;
    return allowedRoles.includes(user.user_metadata.role);
};

// Funcție pentru a obține numele rolului pentru afișare
export const getRoleName = (role: UserRole): string => {
    const roleNames = {
        client: 'Client',
        doctor: 'Doctor',
        admin: 'Administrator'
    };
    return roleNames[role] || 'Unknown Role';
}; 