export const getAmpelColor = (faelligkeit: string | null | undefined): string => {
    // Grau, wenn kein Datum vorhanden
    if (!faelligkeit) return '#cbd5e1'; 
    
    // Heutiges Datum auf Mitternacht setzen für einen fairen Tagesvergleich
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    // Zieldatum ebenfalls auf Mitternacht setzen
    const dueDate = new Date(faelligkeit);
    dueDate.setHours(0, 0, 0, 0);
    
    // Sicherheitsprüfung: Falls das Datum ungültig ist
    if (isNaN(dueDate.getTime())) return '#cbd5e1';
    
    // Zeitdifferenz in Tagen berechnen
    const diffInMs = dueDate.getTime() - today.getTime();
    const diffInDays = diffInMs / (1000 * 60 * 60 * 24);
    
    // Rot: Überfällig (nach heute)
    if (diffInDays < 0) return '#ef4444'; 
    
    // Orange: Fällig in den nächsten 30 Tagen (1 Monat)
    if (diffInDays <= 30) return '#f59e0b'; 
    
    // Grün: Alles im grünen Bereich (> 30 Tage)
    return '#22c55e'; 
};