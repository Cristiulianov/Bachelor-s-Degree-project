import { User as SupabaseUser, Session as SupabaseSession } from '@supabase/supabase-js';

export type UserRole = 'client' | 'doctor' | 'admin';

export type AppointmentStatus = 'pending' | 'confirmed' | 'cancelled' | 'completed';

export interface UserMetadata {
    full_name?: string;
    phone?: string;
    role: UserRole;
    hospital_id?: string;
}

export interface User extends SupabaseUser {
    user_metadata: UserMetadata;
}

export interface Session extends SupabaseSession {
    user: User | null;
}

export interface Hospital {
    id: string;
    name: string;
    address: string;
    chain_id: string;
    created_at: string;
    updated_at: string;
}

export interface HospitalChain {
    id: string;
    name: string;
    description?: string;
    created_at: string;
    updated_at: string;
}

export interface FormTemplate {
    id: string;
    name: string;
    description: string;
    fields: FormField[];
    is_active: boolean;
    created_by: string;
    created_at: string;
    updated_at: string;
}

export interface FormField {
    id: string;
    label: string;
    type: 'text' | 'number' | 'select' | 'date' | 'checkbox';
    required: boolean;
    options?: string[];
}

export interface FormSubmission {
    id: string;
    template_id: string;
    patient_id: string;
    doctor_id: string;
    hospital_id: string;
    data: Record<string, any>;
    created_at: string;
    updated_at: string;
}

export interface Appointment {
    id: string;
    patient_id: string;
    doctor_id: string;
    hospital_id: string;
    appointment_date: string;
    status: AppointmentStatus;
    notes?: string;
    created_at: string;
    updated_at: string;
}

export interface Feedback {
    id: string;
    user_id: string;
    hospital_id: string;
    rating: number;
    comment?: string;
    created_at: string;
}

export interface Message {
    id: string;
    sender_id: string;
    receiver_id: string;
    content: string;
    read: boolean;
    created_at: string;
}

export interface Statistics {
    totalPatients: number;
    totalDoctors: number;
    totalHospitals: number;
    formSubmissions: {
        templateId: string;
        templateName: string;
        count: number;
    }[];
    appointmentsByStatus: Record<AppointmentStatus, number>;
    averageRating: number;
} 