import { useState, useEffect } from 'react';
import TaskDetailModal from './TaskDetailModal';
import CreateTaskModal from './CreateTaskModal';
import EditProjectModal from './EditProjectModal'; 
import EditTaskModal from './EditTaskModal';
import { getCalculatedStatus } from '../utils/projectStatus'; 
import { getAmpelColor } from '../utils/helper';
import { authFetch } from '../utils/auth'; 

const formatDate = (dateStr: string | null) => {
    if (!dateStr) return 'Keine Angabe';
    const [year, month, day] = dateStr.split('T')[0].split('-');
    return `${day}.${month}.${year}`;
};

const styles = {
    overlay: {
        position: 'fixed' as const, top: 0, left: 0, right: 0, bottom: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.5)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        zIndex: 2000, backdropFilter: 'blur(6px)', transition: 'all 0.3s ease'
    },
    modal: {
        backgroundColor: '#fff', width: '700px', borderRadius: '20px',
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
        overflow: 'hidden' as const, display: 'flex', flexDirection: 'column' as const, 
        maxHeight: '90vh'
    },
    header: { 
        padding: '24px 32px', background: '#f8fafc', borderBottom: '1px solid #e2e8f0', 
        display: 'flex', justifyContent: 'space-between', alignItems: 'center' 
    },
    label: { 
        fontSize: '11px', fontWeight: '700', color: '#64748b', 
        textTransform: 'uppercase' as const, letterSpacing: '0.06em', marginBottom: '6px' 
    },
    value: { 
        fontSize: '14px', fontWeight: '600', color: '#1e293b', marginBottom: '16px' 
    },
    kebabStyle: {
        cursor: 'pointer', color: '#64748b', fontSize: '24px', lineHeight: '1',
        padding: '4px', fontWeight: 'bold', transition: 'all 0.2s',
        display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '6px'
    } as const,
    footer: {
        padding: '20px 32px', background: '#f8fafc', borderTop: '1px solid #e2e8f0', 
        textAlign: 'right' as const
    },
    taskRow: {
        display: 'flex', justifyContent: 'space-between', padding: '14px 16px', 
        borderBottom: '1px solid #f1f5f9', alignItems: 'center', cursor: 'pointer',
        transition: 'background-color 0.2s ease'
    } as const,
    historyBox: {
        padding: '12px 16px', backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0',
        fontSize: '12px', color: '#475569'
    },
    historyItem: {
        padding: '12px', borderBottom: '1px solid #f1f5f9', fontSize: '13px'
    },
    deleteBtn: {
        padding: '6px 12px', backgroundColor: '#fee2e2', color: '#b91c1c',
        border: '1px solid #fecaca', borderRadius: '6px', cursor: 'pointer',
        fontSize: '11px', fontWeight: '600', marginLeft: '10px'
    }
};

interface Aufgabe {
    id: number;
    titel: string;
    projekt_id: number;
    status: string;
    beschreibung?: string;
    prioritaet?: string;
    faelligkeit: string | null; 
    workload?: number;
    verantwortung_id?: number;
}

interface Props {
    project: any;
    aufgaben: Aufgabe[];
    onClose: () => void;
    onRefresh: () => void;
    user: any;
}

export default function ProjectDetailModal({ project, aufgaben = [], onClose, onRefresh, user }: Props) {
    const [selectedTask, setSelectedTask] = useState<Aufgabe | null>(null);
    const [editingTask, setEditingTask] = useState<Aufgabe | null>(null);
    const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
    const [isEditProjectModalOpen, setIsEditProjectModalOpen] = useState(false);
    
    // Protokoll State
    const [showProjectHistory, setShowProjectHistory] = useState(false);
    const [projectHistory, setProjectHistory] = useState<any[]>([]);
    
    const isGlobalRole = user ? ['admin', 'gf', 'prokurist', 'qhse'].includes(user.rolle?.toLowerCase()) : false;
    const isProjectLead = user && project && user.id === project.projektleiter_id;
    const canViewStatus = isGlobalRole || isProjectLead;

    // Lade Projekt-Protokoll wenn View aktiv
    useEffect(() => {
        if (showProjectHistory && project) {
            authFetch(`http://localhost:3001/api/projekte_protokoll/${project.id}`)
                .then(res => res.json())
                .then(setProjectHistory)
                .catch(err => console.error("Fehler beim Laden der Projekthistorie", err));
        }
    }, [showProjectHistory, project]);

    const handlePauseProject = async () => {
        const note = window.prompt("Bitte Grund für die Pause angeben:");
        if (note !== null) { 
            try {
                await authFetch(`http://localhost:3001/api/projekte/${project.id}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ ...project, status: 'Pausiert', status_notiz: note })
                });
                onRefresh(); onClose();
            } catch (err) {
                console.error("Fehler beim Pausieren:", err);
                alert("Fehler beim Pausieren des Projekts.");
            }
        }
    };

    const handleResumeProject = async () => {
        try {
            await authFetch(`http://localhost:3001/api/projekte/${project.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...project, status: 'In Arbeit', status_notiz: '' })
            });
            onRefresh(); onClose();
        } catch (err) {
            console.error("Fehler beim Fortsetzen:", err);
            alert("Fehler beim Fortsetzen des Projekts.");
        }
    };

    const handleDeleteProject = async () => {
        if (!window.confirm("Wirklich löschen? Diese Aktion kann nicht rückgängig gemacht werden.")) return;
        try {
            await authFetch(`http://localhost:3001/api/projekte/${project.id}`, { method: 'DELETE' });
            onRefresh();
            onClose();
        } catch (err) {
            console.error("Fehler beim Löschen:", err);
            alert("Fehler beim Löschen des Projekts.");
        }
    };

    if (!project) return null;

    const projectTasks = aufgaben
        .filter(a => String(a.projekt_id) === String(project.id))
        .map(a => ({ ...a, faelligkeit: a.faelligkeit || null }));

    const statusInfo = getCalculatedStatus(project, projectTasks);
    const totalWorkload = projectTasks.reduce((sum, task) => sum + (Number(task.workload) || 0), 0);
    const isProjectPaused = (project.status || '').toLowerCase() === 'pausiert';

    return (
        <>
            <div style={styles.overlay} onClick={onClose}>
                <div style={styles.modal} onClick={e => e.stopPropagation()}>
                    
                    {/* Header */}
                    <div style={styles.header}>
                        <h2 style={{ margin: 0, fontSize: '18px', color: '#0f172a', fontWeight: '700' }}>{project.titel}</h2>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <button 
                                onClick={() => setShowProjectHistory(!showProjectHistory)}
                                style={{ fontSize: '11px', padding: '6px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', background: showProjectHistory ? '#e2e8f0' : '#fff', color: '#64748b', cursor: 'pointer' }}
                            >
                                {showProjectHistory ? 'Projektdetails' : 'Projekt-Protokoll'}
                            </button>
                            {isProjectPaused ? (
                                <button 
                                    onClick={handleResumeProject}
                                    style={{ fontSize: '11px', padding: '6px 12px', borderRadius: '6px', border: '1px solid #22c55e', background: '#f0fdf4', color: '#166534', cursor: 'pointer', fontWeight: '600' }}
                                >
                                    Weiterführen
                                </button>
                            ) : (
                                <button 
                                    onClick={handlePauseProject}
                                    style={{ fontSize: '11px', padding: '6px 12px', borderRadius: '6px', border: '1px solid #fbbf24', background: '#fffbeb', color: '#b45309', cursor: 'pointer', fontWeight: '600' }}
                                >
                                    Pausieren
                                </button>
                            )}

                            {/* ADMIN LÖSCHEN BUTTON */}
                            {user?.rolle?.toLowerCase() === 'admin' && (
                                <button onClick={handleDeleteProject} style={styles.deleteBtn}>Löschen</button>
                            )}

                            <div 
                                onClick={() => setIsEditProjectModalOpen(true)}
                                style={styles.kebabStyle}
                                onMouseOver={(e) => e.currentTarget.style.color = '#0f172a'}
                                onMouseOut={(e) => e.currentTarget.style.color = '#64748b'}
                            >
                                ⋯
                            </div>
                            <button onClick={onClose} style={{ border: 'none', background: 'none', fontSize: '24px', cursor: 'pointer', color: '#94a3b8' }}>&times;</button>
                        </div>
                    </div>

                    {/* Content */}
                    <div style={{ padding: '32px', overflowY: 'auto' }}>
                        
                        {showProjectHistory ? (
                            // PROJEKT PROTOKOLL ANSICHT
                            <div>
                                <h3 style={styles.label}>Gesamte Projekt-Historie</h3>
                                {projectHistory.length > 0 ? (
                                    projectHistory.map((h: any) => (
                                        <div key={h.id} style={styles.historyItem}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                                                <span style={{ fontWeight: '600', color: '#0f172a' }}>{h.aufgabe_titel}</span>
                                                <span style={{ color: '#94a3b8', fontSize: '11px' }}>{new Date(h.zeitpunkt).toLocaleString('de-DE')}</span>
                                            </div>
                                            <div style={{ color: '#475569' }}>
                                                {h.nutzer_name}: {h.notiz} 
                                                <span style={{ marginLeft: '10px', fontSize: '11px', background: '#f1f5f9', padding: '2px 6px', borderRadius: '4px' }}>
                                                    Workload: {h.workload_snapshot}h
                                                </span>
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                    <div style={{ padding: '40px', color: '#94a3b8', textAlign: 'center' }}>Keine Einträge vorhanden.</div>
                                )}
                            </div>
                        ) : (
                            // STANDARD PROJEKT DETAILS ANSICHT
                            <>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
                                    <div>
                                        <div style={styles.label}>Projektstatus</div>
                                        {canViewStatus ? (
                                            <div style={{ ...styles.value }}>
                                                {isProjectPaused ? (
                                                    <>
                                                        <span style={{ backgroundColor: '#fee2e2', color: '#b91c1c', padding: '4px 10px', borderRadius: '6px', fontSize: '13px' }}>PAUSIERT</span>
                                                        {project.status_notiz && <div style={{ fontSize: '11px', color: '#b45309', marginTop: '8px' }}>Grund: {project.status_notiz}</div>}
                                                    </>
                                                ) : <span style={{ color: statusInfo.color }}>{statusInfo.label}</span>}
                                            </div>
                                        ) : <div style={{ ...styles.value, color: '#94a3b8' }}>Zugriff eingeschränkt</div>}
                                    </div>
                                    <div>
                                        <div style={styles.label}>Projektverantwortlicher</div>
                                        <div style={styles.value}>{project.projektleiter_name || 'Nicht zugewiesen'}</div>
                                    </div>
                                </div>

                                <div style={{ marginTop: '8px' }}>
                                    <div style={styles.label}>Projektbeschreibung</div>
                                    <div style={{ ...styles.value, fontWeight: '400', color: '#475569', marginBottom: '24px' }}>{project.beschreibung || 'Keine Beschreibung.'}</div>
                                </div>

                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', background: '#f8fafc', padding: '20px', borderRadius: '12px' }}>
                                    <div><div style={styles.label}>Workload</div><div style={styles.value}>{totalWorkload} Std.</div></div>
                                    <div><div style={styles.label}>Erstellt am</div><div style={styles.value}>{formatDate(project.erstelldatum || null)}</div></div>
                                    <div><div style={styles.label}>Fälligkeit</div><div style={{ ...styles.value, color: '#ef4444' }}>{formatDate(project.faelligkeitsdatum || null)}</div></div>
                                </div>

                                <div style={{ marginTop: '32px' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                                        <div style={styles.label}>Aufgaben ({projectTasks.length})</div>
                                        <button onClick={() => setIsTaskModalOpen(true)} style={{ fontSize: '11px', background: 'transparent', border: '1px solid #cbd5e1', color: '#64748b', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer', fontWeight: '600' }}>+ Aufgabe erstellen</button>
                                    </div>

                                    <div style={{ border: '1px solid #e2e8f0', borderRadius: '10px', overflow: 'hidden' }}>
                                        {projectTasks.length > 0 ? (
                                            projectTasks.map(task => (
                                                <div 
                                                    key={task.id} 
                                                    style={{ ...styles.taskRow, backgroundColor: (task.status || '').toLowerCase() === 'pausiert' ? '#fffbeb' : '#fff' }}
                                                    onClick={() => setSelectedTask(task)}
                                                >
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                                        <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: (task.status || '').toLowerCase() === 'erledigt' ? '#94a3b8' : getAmpelColor(task.faelligkeit) }} />
                                                        <span style={{ fontSize: '14px', fontWeight: '500', color: '#334155' }}>{task.titel}</span>
                                                    </div>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                                        <span style={{ fontSize: '10px', fontWeight: '700', padding: '3px 8px', borderRadius: '10px', background: (task.status || '').toLowerCase() === 'erledigt' ? '#dcfce7' : '#f1f5f9' }}>{task.status}</span>
                                                        <div onClick={(e) => { e.stopPropagation(); setEditingTask(task); }} style={styles.kebabStyle}>⋯</div>
                                                    </div>
                                                </div>
                                            ))
                                        ) : (
                                            <div style={{ padding: '24px', fontSize: '13px', color: '#94a3b8', textAlign: 'center' }}>Keine Aufgaben zugewiesen.</div>
                                        )}
                                    </div>
                                </div>
                            </>
                        )}
                    </div>

                    <div style={styles.footer}>
                        <button onClick={onClose} style={{ padding: '10px 24px', background: '#0f172a', color: '#fff', border: 'none', borderRadius: '10px', cursor: 'pointer', fontWeight: '600' }}>Schließen</button>
                    </div>
                </div>
            </div>

            {isEditProjectModalOpen && <EditProjectModal project={project} onClose={() => setIsEditProjectModalOpen(false)} onSuccess={() => { setIsEditProjectModalOpen(false); onRefresh(); }} />}
            {editingTask && <EditTaskModal task={editingTask} onClose={() => setEditingTask(null)} onSuccess={() => { setEditingTask(null); onRefresh(); }} />}
            {isTaskModalOpen && <CreateTaskModal projektId={project.id} onClose={() => setIsTaskModalOpen(false)} onSuccess={() => { setIsTaskModalOpen(false); onRefresh(); }} />}
            {selectedTask && <TaskDetailModal task={selectedTask} user={user} onClose={() => setSelectedTask(null)} onSuccess={() => { setSelectedTask(null); onRefresh(); }} />}
        </>
    );
}