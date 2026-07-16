// src/utils/auth.ts

interface User {
    id: number;
    name: string;
    rolle: string;
    token: string;
}

/**
 * Authentifizierter Fetch-Wrapper für API-Aufrufe.
 * Diese Funktion nutzt sessionStorage, um eine konsistente Session-Verwaltung sicherzustellen.
 */
export const authFetch = async (url: string, options: any = {}) => {
    // Abruf des Nutzers aus dem sessionStorage, konsistent zu Login.tsx[cite: 2]
    const userStr = sessionStorage.getItem('user');
    const user: User | null = userStr ? JSON.parse(userStr) : null;
    
    // Wenn kein Token vorhanden ist, wird der Logout erzwungen
    if (!user || !user.token) {
        sessionStorage.removeItem('user'); 
        window.location.href = '/'; 
        throw new Error("Nicht eingeloggt");
    }

    // Header mit Authorization Bearer Token
    const headers = {
        ...options.headers,
        'Authorization': `Bearer ${user.token}`,
        'Content-Type': 'application/json'
    };

    const response = await fetch(url, { ...options, headers });

    // Wenn der Server 401 oder 403 zurückgibt (Token abgelaufen), logge den Nutzer aus[cite: 3]
    if (response.status === 401 || response.status === 403) {
        sessionStorage.removeItem('user'); // Session bei Ablauf bereinigen[cite: 2]
        window.location.reload(); 
        throw new Error("Session abgelaufen");
    }

    return response;
};