// src/utils/auth.ts

interface User {
    rolle?: string;
    token?: string;
}

// Hier zentral definieren, welche Rollen vollen Zugriff haben
const FULL_ACCESS_ROLES = ['admin', 'gf', 'prokurist'];

/**
 * Prüft, ob der eingeloggte Benutzer Vollzugriff (Ampel/Prozent) hat.
 * Nutzt sessionStorage für konsistente Session-Verwaltung.
 */
export const canViewFullAccess = (): boolean => {
    try {
        const userStr = sessionStorage.getItem('user');
        if (!userStr) return false;

        const user: User = JSON.parse(userStr);
        
        // Prüfung, ob Rolle existiert und im Array der erlaubten Rollen enthalten ist
        return FULL_ACCESS_ROLES.includes(user?.rolle?.toLowerCase() || '');
    } catch (error) {
        console.error("Fehler beim Parsen des Benutzers aus sessionStorage:", error);
        return false;
    }
}; 

/**
 * Authentifizierter Fetch-Wrapper für API-Aufrufe.
 * Diese Funktion muss exportiert werden, damit der "Module has no exported member"-Fehler verschwindet.
 */
export const authFetch = async (url: string, options: any = {}) => {
    const userStr = sessionStorage.getItem('user');
    const user = userStr ? JSON.parse(userStr) : null;
    
    // Wenn kein Token vorhanden ist, Session bereinigen
    if (!user || !user.token) {
        sessionStorage.removeItem('user');
        throw new Error("Nicht eingeloggt");
    }

    // Header-Konstruktion inklusive Bearer Token
    const headers = {
        'Content-Type': 'application/json',
        ...options.headers,
        'Authorization': `Bearer ${user.token}`
    };

    const response = await fetch(url, { 
        ...options, 
        headers 
    });

    // Bei 401 oder 403 Session als abgelaufen betrachten
    if (response.status === 401 || response.status === 403) {
        sessionStorage.removeItem('user');
        throw new Error("Session abgelaufen");
    }

    return response;
};