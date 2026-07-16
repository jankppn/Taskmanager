// src/utils/projectStatus.ts

export interface StatusResult {
    label: string;
    color: string;
    ampelColor: string;
    note?: string;
}

export interface Project {
    id: number | string;
    ziel_id: number | string;
    status: string;
    faelligkeitsdatum: string | null;
    status_notiz?: string;
    titel: string;
}

export interface Task {
    projekt_id: number | string;
    status: string;
    faelligkeit: string | null;
    workload?: number;
}

export interface Goal {
    id: number | string;
    faelligkeit: string | null;
}

/**
 * Hilfsfunktion: Gibt heutiges Datum als "YYYY-MM-DD" String zurück
 */
const getTodayString = () => new Date().toISOString().split('T')[0];

/**
 * Hilfsfunktion: Gibt Datum in X Tagen als "YYYY-MM-DD" String zurück
 */
const getFutureDateString = (days: number) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return d.toISOString().split('T')[0];
};

/**
 * Hilfsfunktion: Berechnet Ampel-Level (0=Grün, 1=Orange, 2=Rot)
 */
const getAmpelLevel = (dateStr: string | null): number => {
    if (!dateStr) return 0;
    const cleanDate = dateStr.split('T')[0];
    const today = getTodayString();

    if (cleanDate < today) return 2; // Rot: Überfällig
    if (cleanDate <= getFutureDateString(30)) return 1; // Orange: Bald fällig (30 Tage)
    return 0; // Grün: Alles im Plan
};

const levelToColor = (level: number): string => {
    if (level === 2) return '#ef4444'; 
    if (level === 1) return '#f59e0b'; 
    return '#10b981'; 
};

/**
 * Berechnet Status & Ampel eines Projekts
 * Logik: Nur offene Aufgaben bestimmen das Risiko. 
 */
export const getCalculatedStatus = (project: Project, tasks: Task[]): StatusResult => {
    if (project.status === 'Pausiert') {
        return { 
            label: 'Pausiert', 
            color: '#dc2626', 
            ampelColor: '#dc2626',
            note: project.status_notiz || 'Keine Begründung' 
        };
    }

    // Basis-Level ist das Projekt-Deadline-Risiko
    let maxLevel = getAmpelLevel(project.faelligkeitsdatum);
    
    // Risiko-Aggregation: Nur nicht-erledigte Aufgaben erhöhen das Risiko
    tasks.forEach(t => {
        if (t.status?.toLowerCase() !== 'erledigt') {
            maxLevel = Math.max(maxLevel, getAmpelLevel(t.faelligkeit));
        }
    });

    const ampel = levelToColor(maxLevel);

    // Initial-Zustand für Projekte
    if (!tasks || tasks.length === 0) return { label: 'In Planung', color: '#64748b', ampelColor: ampel };
    
    const allDone = tasks.every(t => t.status?.toLowerCase() === 'erledigt');
    if (allDone) return { label: 'Erledigt', color: '#166534', ampelColor: '#94a3b8' }; // Grau, da erledigt

    const hasProgress = tasks.some(t => t.status?.toLowerCase() === 'erledigt' || t.status?.toLowerCase() === 'in arbeit');
    if (hasProgress) return { label: 'Aktiv', color: '#1e40af', ampelColor: ampel };

    return { label: 'In Planung', color: '#64748b', ampelColor: ampel };
};

/**
 * Berechnet Status & Ampel eines Ziels
 */
export const getCalculatedGoalStatus = (ziel: Goal, projects: Project[], allTasks: Task[]): StatusResult => {
    if (!projects || projects.length === 0) {
        return { label: 'In Planung', color: '#64748b', ampelColor: '#94a3b8' };
    }

    // Berechne Risiko basierend auf Projekten
    let maxLevel = getAmpelLevel(ziel.faelligkeit);
    
    const statuses = projects.map(p => {
        const tasks = allTasks.filter(a => String(a.projekt_id) === String(p.id));
        const status = getCalculatedStatus(p, tasks);
        
        // Vererbung: Wenn ein Projekt rot/orange ist, soll das Ziel das auch anzeigen
        if (status.ampelColor === '#ef4444') maxLevel = Math.max(maxLevel, 2);
        else if (status.ampelColor === '#f59e0b') maxLevel = Math.max(maxLevel, 1);
        
        return status.label;
    });

    const goalAmpel = levelToColor(maxLevel);

    // Logik für Ziel-Status
    if (statuses.every(s => s === 'Erledigt')) return { label: 'Erreicht', color: '#166534', ampelColor: '#94a3b8' };
    if (statuses.some(s => s === 'Aktiv' || s === 'Erledigt')) return { label: 'Aktiv', color: '#1e40af', ampelColor: goalAmpel };
    
    return { label: 'In Planung', color: '#64748b', ampelColor: goalAmpel };
};