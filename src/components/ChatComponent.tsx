'use client';

import { useState, useEffect, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';

interface Message {
    id: string;
    content: string;
    created_at: string;
    sender_id: string;
    receiver_id: string;
    read: boolean;
}

interface ChatUser {
    id: string;
    email: string;
    full_name: string;
    role: string;
}

interface AIMessage {
    id: string;
    content: string;
    created_at: string;
    isAI: boolean;
}

// Funcție simplă pentru răspunsuri AI
const getAIResponse = (message: string): string => {
    const commonQuestions: { [key: string]: string } = {
        // Salutări
        'buna': 'Bună ziua! Cu ce vă pot ajuta astăzi în privința sănătății dumneavoastră?',
        'salut': 'Salut! Sunt aici să vă ajut cu întrebările despre sănătate.',
        'hello': 'Bună ziua! Cum vă pot ajuta astăzi?',

        // Dureri și simptome comune
        'durere cap': 'Pentru dureri de cap, vă recomand:\n- Odihnă într-o cameră liniștită și întunecată\n- Hidratare adecvată\n- Eventual un antinevralgic\nDacă durerea persistă mai mult de 24 de ore sau este foarte intensă, vă rugăm să consultați un medic.',
        'durere gat': 'Pentru dureri în gât, puteți încerca:\n- Gargară cu apă sărată\n- Ceai cald cu miere\n- Pastile pentru gât\nDacă aveți și febră sau durerea persistă mai mult de 3 zile, consultați medicul.',
        'durere stomac': 'Pentru dureri de stomac, recomand:\n- Dietă ușoară\n- Evitarea alimentelor grase\n- Ceai de mușețel\nDacă durerea este intensă sau persistă, contactați medicul.',
        'febra': 'Pentru febră:\n- Hidratare abundentă\n- Paracetamol\n- Haine ușoare\nDacă temperatura depășește 39°C sau persistă mai mult de 3 zile, mergeți la medic.',
        
        // Probleme specifice
        'gripa': 'Pentru gripă, este important:\n- Să stați la pat și să vă odihniți\n- Să beți multe lichide\n- Să luați paracetamol pentru febră și dureri\n- Să evitați contactul cu alte persoane\nConsultați medicul dacă simptomele se agravează.',
        'raceala': 'Pentru răceală:\n- Odihna este esențială\n- Beți multe lichide calde\n- Folosiți spray nazal cu ser fiziologic\n- Vitamina C poate ajuta\nDacă simptomele persistă peste o săptămână, consultați medicul.',
        'tuse': 'Pentru tuse puteți încerca:\n- Sirop de tuse (în funcție de tipul tusei)\n- Miere cu lămâie\n- Ceaiuri calde\nDacă tusea durează mai mult de 2 săptămâni, mergeți la medic.',
        
        // Sfaturi generale
        'insomnie': 'Pentru insomnie:\n- Mențineți un program regulat de somn\n- Evitați cafeina după-amiaza\n- Faceți exerciții fizice în timpul zilei\n- Evitați ecranele cu o oră înainte de culcare\nDacă problema persistă, consultați un specialist.',
        'anxietate': 'Pentru anxietate:\n- Practicați exerciții de respirație\n- Faceți mișcare regulat\n- Limitați cofeina\n- Încercați meditația\nPentru simptome severe, vă recomand să consultați un psiholog.',
        'stress': 'Pentru gestionarea stresului:\n- Faceți exerciții de relaxare\n- Practicați un hobby\n- Dormiți suficient\n- Faceți mișcare regulat\nDacă simțiți că nu faceți față, cereți ajutor specializat.',
        
        // Prevenție și lifestyle
        'vitamina': 'Vitaminele importante pentru imunitate sunt:\n- Vitamina C\n- Vitamina D\n- Zinc\n- Complex B\nConsultați medicul înainte de a începe orice suplimentare.',
        'dieta': 'Pentru o dietă sănătoasă:\n- Mâncați multe fructe și legume\n- Reduceți zahărul și grăsimile\n- Beți suficientă apă\n- Evitați alimentele procesate\nPentru un plan personalizat, consultați un nutriționist.',
        'sport': 'Activitatea fizică recomandată:\n- Minim 30 minute pe zi\n- Mersul pe jos\n- Înot sau bicicletă\n- Exerciții ușoare\nÎncepeți gradually și consultați medicul înainte de a începe un program intens.',
        
        // Urgențe
        'urgenta': 'ATENȚIE! Pentru urgențe medicale sunați imediat la 112. Urgențele includ:\n- Durere severă în piept\n- Dificultăți de respirație\n- Traumatisme grave\n- Pierderea cunoștinței',
        
        // COVID
        'covid': 'Simptome COVID-19:\n- Febră\n- Tuse\n- Oboseală\n- Pierderea gustului/mirosului\nDacă suspectați COVID, izolați-vă și contactați medicul de familie pentru testare.',
        
        // Programări și consultații
        'programare': 'Pentru programări la medic:\n- Folosiți secțiunea "Appointments" din aplicație\n- Selectați medicul dorit\n- Alegeți data și ora disponibilă\n- Completați motivul vizitei',
        
        // Analize
        'analize': 'Pentru analize medicale:\n- Programați-vă dimineața\n- Fiți în repaus alimentar (dacă este necesar)\n- Aduceți toate documentele medicale relevante\nPentru interpretarea rezultatelor, consultați medicul.'
    };

    // Caută cuvinte cheie în mesaj
    const messageLower = message.toLowerCase();
    for (const [keyword, response] of Object.entries(commonQuestions)) {
        if (messageLower.includes(keyword)) {
            return response;
        }
    }

    // Răspuns default
    return "Înțeleg că aveți o întrebare despre sănătate. Pentru cele mai precise informații, vă recomand să:\n1. Descrieți mai detaliat simptomele\n2. Consultați un medic pentru diagnostic exact\n3. În caz de urgență, sunați la 112";
};

export default function ChatComponent() {
    const { user } = useAuth();
    const [messages, setMessages] = useState<Message[]>([]);
    const [aiMessages, setAIMessages] = useState<AIMessage[]>([]);
    const [newMessage, setNewMessage] = useState('');
    const [users, setUsers] = useState<ChatUser[]>([]);
    const [selectedUser, setSelectedUser] = useState<ChatUser | null>(null);
    const [loading, setLoading] = useState(true);
    const [chatMode, setChatMode] = useState<'human' | 'ai'>('human');
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        fetchUsers();
        console.log('Setting up message subscription for user:', user?.id);
        
        const subscription = supabase
            .channel('messages')
            .on('postgres_changes', { 
                event: 'INSERT', 
                schema: 'public', 
                table: 'messages' 
            }, payload => {
                console.log('New message received:', payload);
                const newMessage = payload.new as Message;
                if ((newMessage.sender_id === user?.id && newMessage.receiver_id === selectedUser?.id) ||
                    (newMessage.sender_id === selectedUser?.id && newMessage.receiver_id === user?.id)) {
                    console.log('Adding new message to chat:', newMessage);
                    setMessages(prev => [...prev, newMessage]);
                    // Mark message as read if we are the receiver
                    if (newMessage.receiver_id === user?.id) {
                        markMessageAsRead(newMessage.id);
                    }
                }
            })
            .subscribe();

        return () => {
            console.log('Cleaning up message subscription');
            subscription.unsubscribe();
        };
    }, [selectedUser, user?.id]);

    useEffect(() => {
        if (selectedUser) {
            console.log('Selected user changed:', selectedUser);
            console.log('Current user:', user);
            fetchMessages();
        }
    }, [selectedUser]);

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    useEffect(() => {
        console.log('=== Debug Information ===');
        console.log('Current user:', {
            id: user?.id,
            role: user?.role,
            email: user?.email
        });
        console.log('Selected user:', selectedUser);
        console.log('Current messages:', messages);
    }, [user, selectedUser, messages]);

    useEffect(() => {
        // Adăugăm acest efect temporar pentru debugging
        const checkUserRole = async () => {
            if (user?.id) {
                const { data, error } = await supabase
                    .from('profiles')
                    .select('role')
                    .eq('id', user.id)
                    .single();
                
                console.log('Current user role from DB:', data?.role);
                if (error) {
                    console.error('Error fetching user role:', error);
                }
            }
        };
        
        checkUserRole();
    }, [user?.id]);

    const fetchUsers = async () => {
        try {
            console.log('Current user:', user);
            console.log('Current user role:', user?.role);

            const { data: usersData, error } = await supabase
                .from('profiles')
                .select('id, email, full_name, role')
                .neq('id', user?.id)
                .neq('role', 'admin');

            if (error) {
                console.error('Error fetching users:', error);
                throw error;
            }

            console.log('All fetched users:', usersData);

            // Modificăm logica de filtrare
            let filteredUsers = [];
            
            if (user?.role === 'doctor') {
                // Dacă userul curent este doctor, arată doar pacienții
                filteredUsers = usersData.filter(u => u.role === 'client');
                console.log('Filtering for doctor - showing clients:', filteredUsers);
            } else if (user?.role === 'client') {
                // Dacă userul curent este client, arată doar doctorii
                filteredUsers = usersData.filter(u => u.role === 'doctor');
                console.log('Filtering for client - showing doctors:', filteredUsers);
            } else {
                // Pentru orice alt rol sau dacă rolul nu este setat
                console.log('User role not recognized:', user?.role);
                filteredUsers = usersData;
            }

            console.log('Final filtered users:', filteredUsers);
            setUsers(filteredUsers);
        } catch (error) {
            console.error('Error in fetchUsers:', error);
        } finally {
            setLoading(false);
        }
    };

    const fetchMessages = async () => {
        if (!selectedUser || !user) return;

        try {
            console.log('Fetching messages between users:');
            console.log('Current user ID:', user.id);
            console.log('Selected user ID:', selectedUser.id);

            // Modificăm interogarea pentru a fi mai simplă și mai directă
            const { data, error } = await supabase
                .from('messages')
                .select('*')
                .or(`sender_id.eq.${user.id},sender_id.eq.${selectedUser.id}`)
                .or(`receiver_id.eq.${user.id},receiver_id.eq.${selectedUser.id}`)
                .order('created_at', { ascending: true });

            if (error) {
                console.error('Error fetching messages:', error);
                throw error;
            }

            // Filtrăm mesajele pentru a include doar conversația dintre cei doi utilizatori
            const filteredMessages = data?.filter(message => 
                (message.sender_id === user.id && message.receiver_id === selectedUser.id) ||
                (message.sender_id === selectedUser.id && message.receiver_id === user.id)
            ) || [];
            
            console.log('All messages from DB:', data);
            console.log('Filtered messages for conversation:', filteredMessages);

            setMessages(filteredMessages);

            // Marchează mesajele necitite ca fiind citite
            for (const message of filteredMessages) {
                if (message.receiver_id === user.id && !message.read) {
                    await markMessageAsRead(message.id);
                }
            }
        } catch (error) {
            console.error('Error in fetchMessages:', error);
        }
    };

    const markMessageAsRead = async (messageId: string) => {
        try {
            const { error } = await supabase
                .from('messages')
                .update({ read: true })
                .eq('id', messageId);

            if (error) throw error;
        } catch (error) {
            console.error('Error marking message as read:', error);
        }
    };

    const handleAIMessage = (message: string) => {
        const newUserMessage: AIMessage = {
            id: Date.now().toString(),
            content: message,
            created_at: new Date().toISOString(),
            isAI: false
        };

        const aiResponse: AIMessage = {
            id: (Date.now() + 1).toString(),
            content: getAIResponse(message),
            created_at: new Date().toISOString(),
            isAI: true
        };

        setAIMessages(prev => [...prev, newUserMessage, aiResponse]);
        setNewMessage('');
    };

    const sendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newMessage.trim()) return;

        if (chatMode === 'ai') {
            handleAIMessage(newMessage);
            return;
        }

        if (!selectedUser || !user) {
            console.error('No selected user or current user');
            return;
        }

        try {
            const messageData = {
                content: newMessage.trim(),
                sender_id: user.id,
                receiver_id: selectedUser.id,
                read: false
            };

            console.log('Attempting to send message:', messageData);

            const { data, error } = await supabase
                .from('messages')
                .insert([messageData])
                .select('*')
                .single();

            if (error) {
                console.error('Supabase error:', error);
                throw error;
            }

            console.log('Message sent successfully:', data);
            
            // Adaugă mesajul nou în state
            setMessages(prev => [...prev, data]);
            setNewMessage('');
            scrollToBottom();
        } catch (error: any) {
            console.error('Full error:', error);
            alert(`Eroare la trimiterea mesajului: ${error.message || 'Eroare necunoscută'}`);
        }
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center h-full">
                <div className="animate-spin rounded-full h-12 w-12 border-4 border-indigo-100 border-t-indigo-600"></div>
            </div>
        );
    }

    return (
        <div className="flex h-[calc(100vh-12rem)] bg-white/80 backdrop-blur-xl rounded-2xl overflow-hidden shadow-xl">
            {/* Users list și AI Chat selector */}
            <div className="w-1/4 bg-white/90 border-r border-gray-100 overflow-y-auto">
                <div className="p-6">
                    <h2 className="text-xl font-bold text-gray-800 mb-4">Chat Options</h2>
                    
                    {/* Chat Mode Selector */}
                    <div className="mb-6">
                        <div className="flex space-x-2 mb-4">
                            <button
                                onClick={() => setChatMode('human')}
                                className={`flex-1 py-2 px-4 rounded-xl ${
                                    chatMode === 'human' 
                                        ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white'
                                        : 'bg-gray-100 text-gray-600'
                                }`}
                            >
                                Human Chat
                            </button>
                            <button
                                onClick={() => setChatMode('ai')}
                                className={`flex-1 py-2 px-4 rounded-xl ${
                                    chatMode === 'ai' 
                                        ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white'
                                        : 'bg-gray-100 text-gray-600'
                                }`}
                            >
                                AI Assistant
                            </button>
                        </div>
                    </div>

                    {chatMode === 'human' && (
                    <div className="space-y-2">
                        {users.map((chatUser) => (
                            <button
                                key={chatUser.id}
                                onClick={() => setSelectedUser(chatUser)}
                                    className={`w-full text-left p-4 rounded-xl transition-all duration-200 ${
                                    selectedUser?.id === chatUser.id
                                            ? 'bg-gradient-to-r from-indigo-50 to-purple-50 border border-indigo-100'
                                            : 'hover:bg-gray-50 border border-transparent'
                                    }`}
                                >
                                    <div className="flex items-center space-x-3">
                                        <div className="flex-shrink-0">
                                            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                                                selectedUser?.id === chatUser.id
                                                    ? 'bg-gradient-to-r from-indigo-600 to-purple-600'
                                                    : 'bg-gray-200'
                                            }`}>
                                                <span className="text-white font-medium">
                                                    {(chatUser.full_name || chatUser.email || "?")
                                                       .charAt(0)
                                                       .toUpperCase()}
                                                </span>
                                            </div>
                                        </div>
                                        <div>
                                            <div className={`font-semibold ${
                                                selectedUser?.id === chatUser.id ? 'text-indigo-600' : 'text-gray-800'
                                            }`}>
                                                {chatUser.full_name || chatUser.email}
                                            </div>
                                            <div className="text-sm text-gray-500 capitalize">{chatUser.role}</div>
                                        </div>
                                    </div>
                            </button>
                        ))}
                    </div>
                    )}
                </div>
            </div>

            {/* Chat area */}
            <div className="flex-1 flex flex-col bg-gray-50">
                {chatMode === 'human' ? (
                    selectedUser ? (
                    <>
                        {/* Chat header */}
                            <div className="p-6 border-b border-gray-100 bg-white/90 backdrop-blur-sm">
                                <div className="flex items-center space-x-3">
                                    <div className="w-10 h-10 rounded-full bg-gradient-to-r from-indigo-600 to-purple-600 flex items-center justify-center">
                                        <span className="text-white font-medium">
                                            {(selectedUser.full_name || selectedUser.email).charAt(0).toUpperCase()}
                                        </span>
                                    </div>
                                    <div>
                                        <h3 className="text-lg font-bold text-gray-800">
                                {selectedUser.full_name || selectedUser.email}
                            </h3>
                                        <p className="text-sm text-gray-500 capitalize">{selectedUser.role}</p>
                                    </div>
                                </div>
                        </div>

                        {/* Messages */}
                            <div className="flex-1 overflow-y-auto p-6 space-y-4">
                            {messages.map((message) => (
                                <div
                                    key={message.id}
                                    className={`flex ${message.sender_id === user?.id ? 'justify-end' : 'justify-start'}`}
                                >
                                    <div
                                            className={`max-w-[70%] rounded-2xl p-4 shadow-sm ${
                                            message.sender_id === user?.id
                                                    ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white'
                                                    : 'bg-white text-gray-800'
                                            }`}
                                        >
                                            <p className="text-sm">{message.content}</p>
                                            <div className={`flex items-center justify-end mt-2 text-xs ${
                                                message.sender_id === user?.id ? 'text-indigo-100' : 'text-gray-400'
                                            }`}>
                                                <span>{new Date(message.created_at).toLocaleTimeString()}</span>
                                                {message.sender_id === user?.id && (
                                                    <span className="ml-2">
                                                        {message.read ? '✓✓' : '✓'}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                                <div ref={messagesEndRef} />
                            </div>
                        </>
                    ) : (
                        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
                            <div className="w-16 h-16 bg-gradient-to-r from-indigo-600 to-purple-600 rounded-full flex items-center justify-center mb-4">
                                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" 
                                          d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                                </svg>
                            </div>
                            <h3 className="text-xl font-bold text-gray-800 mb-2">Select a Conversation</h3>
                            <p className="text-gray-500">Choose someone to start chatting with</p>
                        </div>
                    )
                ) : (
                    // AI Chat Interface
                    <>
                        <div className="p-6 border-b border-gray-100 bg-white/90 backdrop-blur-sm">
                            <div className="flex items-center space-x-3">
                                <div className="w-10 h-10 rounded-full bg-gradient-to-r from-green-500 to-blue-500 flex items-center justify-center">
                                    <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" 
                                              d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                                    </svg>
                                </div>
                                <div>
                                    <h3 className="text-lg font-bold text-gray-800">Medical AI Assistant</h3>
                                    <p className="text-sm text-gray-500">Ask me anything about your health</p>
                                </div>
                            </div>
                        </div>

                        <div className="flex-1 overflow-y-auto p-6 space-y-4">
                            {aiMessages.map((message) => (
                                <div
                                    key={message.id}
                                    className={`flex ${message.isAI ? 'justify-start' : 'justify-end'}`}
                                >
                                    <div
                                        className={`max-w-[70%] rounded-2xl p-4 shadow-sm ${
                                            message.isAI
                                                ? 'bg-gradient-to-r from-green-500 to-blue-500 text-white'
                                                : 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white'
                                        }`}
                                    >
                                        <p className="text-sm">{message.content}</p>
                                        <div className="text-xs text-white/70 mt-2">
                                                {new Date(message.created_at).toLocaleTimeString()}
                                        </div>
                                    </div>
                                </div>
                            ))}
                            <div ref={messagesEndRef} />
                        </div>
                    </>
                )}

                        {/* Message input */}
                <form onSubmit={sendMessage} className="p-6 bg-white/90 border-t border-gray-100">
                            <div className="flex space-x-4">
                                <input
                                    type="text"
                                    value={newMessage}
                                    onChange={(e) => setNewMessage(e.target.value)}
                            placeholder={chatMode === 'ai' ? "Ask about your health..." : "Type a message..."}
                            className="flex-1 px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-800 placeholder-gray-400
                                     focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent
                                     hover:border-gray-300 transition-all duration-200"
                                />
                                <button
                                    type="submit"
                                    disabled={!newMessage.trim()}
                            className="px-6 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl
                                     hover:from-indigo-700 hover:to-purple-700 focus:outline-none focus:ring-2 
                                     focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 transition-all duration-200
                                     font-medium"
                                >
                                    Send
                                </button>
                            </div>
                        </form>
            </div>
        </div>
    );
} 