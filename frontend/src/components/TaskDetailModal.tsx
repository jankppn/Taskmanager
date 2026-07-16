import { useState, useEffect } from 'react';
import { authFetch } from '../utils/api'; 

const styles = {
    overlay: { position: 'fixed' as const, inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.4)', backdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 3000, transition: 'all 0.3s ease' },
    modal: { backgroundColor: '#fff', width: '450px', borderRadius: '20px', padding: '32px', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1), 0 10px 10px -5px rgba(0,0,0,0.04)', position: 'relative' as const, maxHeight: '90vh', overflowY: 'auto' as const },
    label: { fontSize: '11px', color: '#64748b', textTransform: 'uppercase' as const, fontWeight: '700', letterSpacing: '0.06em', marginBottom: '8px', display: 'block' },
    value: { fontSize: '15px', color: '#334155', marginBottom: '24px', lineHeight: '1.5' },
    input: { width: '100%', padding: '10px 12px', border: '1px solid #e2e8f0', borderRadius: '8px', fontSize: '14px', outline: 'none', boxSizing: 'border-box' as const },
    header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '28px' },
    pill: { fontSize: '11px', backgroundColor: '#f1f5f9', padding: '5px 10px', borderRadius: '12px', color: '#475569', fontWeight: '600', marginBottom: '20px', display: 'inline-block' },
    btnIcon: { background: 'none', border: 'none', cursor: 'pointer', fontSize: '20px', color: '#94a3b8', padding: '4px', borderRadius: '6px', transition: 'all 0.2s' },
    primaryBtn: { width: '100%', padding: '12px', backgroundColor: '#0f172a', color: '#fff', border: 'none', borderRadius: '10px', cursor: 'pointer', fontWeight: '600', fontSize: '14px' },
    // Neuer Style für den Löschen-Button
    deleteBtn: { width: '100%', marginTop: '16px', padding: '10px', background: '#fee2e2', color: '#b91c1c', border: '1px solid #fecaca', borderRadius: '8px', cursor: 'pointer', fontWeight: '600', fontSize: '13px' },
    historySection: { marginTop: '24px', borderTop: '1px solid #e2e8f0', paddingTop: '20px' },
    historyItem: { fontSize: '12px', padding: '10px', background: '#f8fafc', borderRadius: '8px', marginBottom: '8px' },
    sectionBox: { marginTop: '20px', padding: '20px', backgroundColor: '#f8fafc', borderRadius: '16px', border: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column' as const, gap: '16px' },
    infoGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px', marginBottom: '20px' }
};

export default function TaskDetailModal({ task, onClose, onSuccess, user }: { task: any, onClose: () => void, onSuccess: () => void, user: any }) {
    const [isEditing, setIsEditing] = useState(false);
    const [users, setUsers] = useState<any[]>([]);
    const [isUpdating, setIsUpdating] = useState(false);
    const [history, setHistory] = useState<any[]>([]);
    const [showHistory, setShowHistory] = useState(false);
    
    const [completionNote, setCompletionNote] = useState('');
    const [completionWorkload, setCompletionWorkload] = useState(task.workload || '');

    const [formData, setFormData] = useState({ 
        ...task, 
        faelligkeit: task.faelligkeit ? task.faelligkeit.split('T')[0] : '' 
    });

    const getDeadlineColor = (dateString: string) => {
        if (!dateString || task.status === 'Erledigt') return '#334155';
        const today = new Date(); today.setHours(0,0,0,0);
        const deadline = new Date(dateString); deadline.setHours(0,0,0,0);
        const diffDays = Math.ceil((deadline.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
        
        if (diffDays <= 0) return '#ef4444';
        if (diffDays <= 3) return '#f97316';
        return '#334155';
    };

    useEffect(() => {
        authFetch('http://localhost:3001/api/nutzer')
            .then(res => res.json())
            .then(setUsers)
            .catch(err => console.error(err));
        
        authFetch(`http://localhost:3001/api/aufgaben_protokoll/${task.id}`)
            .then(res => res.json())
            .then(setHistory)
            .catch(err => console.error(err));
    }, [task.id]);

    const assignedUser = users.find(u => u.id === Number(task.verantwortung_id))?.name || 'Nicht zugewiesen';

    const handleSave = async (data: any) => {
        setIsUpdating(true);
        try {
            await authFetch(`http://localhost:3001/api/aufgaben/${task.id}`, { method: 'PUT', body: JSON.stringify(data) });
            onSuccess();
        } catch (e) { alert("Fehler beim Speichern"); } finally { setIsUpdating(false); }
    };

    const handleDelete = async () => {
        if (!window.confirm("Wirklich löschen? Diese Aktion kann nicht rückgängig gemacht werden.")) return;
        setIsUpdating(true);
        try {
            await authFetch(`http://localhost:3001/api/aufgaben/${task.id}`, { method: 'DELETE' });
            onSuccess();
        } catch (e) { alert("Fehler beim Löschen"); } finally { setIsUpdating(false); }
    };

    const handleComplete = async () => {
        if (!completionNote) return alert("Bitte eine Notiz angeben.");
        setIsUpdating(true);
        try {
            await authFetch('http://localhost:3001/api/aufgaben/erledigen', { 
                method: 'POST', 
                body: JSON.stringify({ aufgabe_id: task.id, notiz: completionNote, workload: completionWorkload }) 
            });
            onSuccess();
        } catch (e) { alert("Fehler beim Abschließen"); } finally { setIsUpdating(false); }
    };

    return (
        <div style={styles.overlay} onClick={onClose}>
            <div style={styles.modal} onClick={e => e.stopPropagation()}>
                <div style={styles.header}>
                    <h2 style={{ margin: 0, fontSize: '20px', color: '#0f172a' }}>
                        {isEditing ? 'Aufgabe bearbeiten' : task.titel}
                    </h2>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        {!isEditing && (
                            <button style={styles.btnIcon} onClick={() => setIsEditing(true)}>...</button>
                        )}
                        <button style={{ ...styles.btnIcon, fontSize: '24px' }} onClick={onClose}>×</button>
                    </div>
                </div>

                {isEditing ? (
                    <>
                        <label style={styles.label}>Titel</label>
                        <input value={formData.titel} onChange={e => setFormData({...formData, titel: e.target.value})} style={styles.input} />
                        
                        <label style={styles.label}>Verantwortlich</label>
                        <select value={formData.verantwortung_id || ''} onChange={e => setFormData({...formData, verantwortung_id: Number(e.target.value)})} style={styles.input}>
                            <option value="">Keiner zugewiesen</option>
                            {users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                        </select>

                        <label style={styles.label}>Status</label>
                        <select value={formData.status} onChange={e => setFormData({...formData, status: e.target.value})} style={styles.input}>
                            <option value="Offen">Offen</option>
                            <option value="In Arbeit">In Arbeit</option>
                            <option value="Erledigt">Erledigt</option>
                        </select>

                        <label style={styles.label}>Fälligkeit</label>
                        <input type="date" value={formData.faelligkeit} onChange={e => setFormData({...formData, faelligkeit: e.target.value})} style={styles.input} />

                        <button onClick={() => handleSave(formData)} disabled={isUpdating} style={styles.primaryBtn}>
                            {isUpdating ? 'Speichert...' : 'Speichern'}
                        </button>
                        <button onClick={() => setIsEditing(false)} style={{ width: '100%', marginTop: '8px', padding: '10px', background: 'none', border: 'none', color: '#64748b', cursor: 'pointer' }}>
                            Abbrechen
                        </button>
                    </>
                ) : (
                    <>
                        <span style={styles.pill}>{assignedUser}</span>
                        
                        <div style={styles.infoGrid}>
                            <div>
                                <label style={styles.label}>Priorität</label>
                                <div style={{ fontSize: '13px', fontWeight: '600', color: '#334155' }}>{task.prioritaet || '-'}</div>
                            </div>
                            <div>
                                <label style={styles.label}>Fälligkeit</label>
                                <div style={{ fontSize: '13px', fontWeight: '600', color: getDeadlineColor(task.faelligkeit) }}>
                                    {task.faelligkeit ? new Date(task.faelligkeit).toLocaleDateString('de-DE') : '-'}
                                </div>
                            </div>
                            <div>
                                <label style={styles.label}>Workload</label>
                                <div style={{ fontSize: '13px', fontWeight: '600', color: '#334155' }}>{task.workload || 0} Std.</div>
                            </div>
                        </div>

                        <label style={styles.label}>Status</label>
                        <div style={{ ...styles.value, color: task.status === 'Erledigt' ? '#10b981' : '#3b82f6', fontWeight: '700' }}>{task.status}</div>
                        
                        <label style={styles.label}>Beschreibung</label>
                        <div style={{ ...styles.value, color: '#475569' }}>{task.beschreibung || 'Keine Beschreibung vorhanden.'}</div>
                        
                        {task.status === 'Erledigt' ? (
                            <div style={{ padding: '16px', background: '#ecfdf5', color: '#065f46', borderRadius: '12px', fontSize: '13px', marginBottom: '20px', border: '1px solid #d1fae5' }}>
                                ✅ Diese Aufgabe wurde erledigt.
                            </div>
                        ) : task.status === 'In Arbeit' ? (
                            <div style={styles.sectionBox}>
                                <div>
                                    <label style={styles.label}>Abschluss-Notiz (Pflicht)</label>
                                    <textarea placeholder="Was wurde gemacht?" value={completionNote} onChange={e => setCompletionNote(e.target.value)} style={{ ...styles.input, minHeight: '80px', resize: 'vertical' }} />
                                </div>
                                <div>
                                    <label style={styles.label}>Tatsächlicher Workload (Std)</label>
                                    <input type="number" value={completionWorkload} onChange={e => setCompletionWorkload(e.target.value)} style={styles.input} />
                                </div>
                                <button onClick={handleComplete} disabled={isUpdating || !completionNote} style={{ ...styles.primaryBtn, backgroundColor: '#10b981' }}>
                                    Aufgabe erledigen
                                </button>
                            </div>
                        ) : (
                            <button onClick={() => handleSave({...task, status: 'In Arbeit'})} style={{ ...styles.primaryBtn, backgroundColor: '#3b82f6', marginBottom: '20px' }}>
                                Aufgabe starten
                            </button>
                        )}

                        {/* ADMIN-BEREICH: LÖSCHEN */}
                        {user?.rolle?.toLowerCase() === 'admin' && (
                            <button onClick={handleDelete} style={styles.deleteBtn}>Aufgabe löschen</button>
                        )}

                        <div style={styles.historySection}>
                            <button onClick={() => setShowHistory(!showHistory)} style={{ background: 'none', border: 'none', color: '#3b82f6', fontWeight: '600', cursor: 'pointer', fontSize: '13px' }}>
                                {showHistory ? '▲ Protokoll ausblenden' : '▼ Protokoll anzeigen'}
                            </button>
                            {showHistory && (
                                <div style={{ marginTop: '10px' }}>
                                    {history.length > 0 ? history.map((h: any) => (
                                        <div key={h.id} style={styles.historyItem}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                                                <strong style={{ fontSize: '11px', color: '#334155' }}>{h.aktion || 'Notiz'}</strong>
                                                <span style={{ fontSize: '10px', color: '#94a3b8' }}>{new Date(h.zeitpunkt).toLocaleDateString()}</span>
                                            </div>
                                            <div style={{ fontSize: '12px', color: '#475569' }}>{h.notiz}</div>
                                            {h.workload_snapshot && <div style={{ fontSize: '10px', color: '#0f172a', marginTop: '4px', fontWeight: '600' }}>Workload: {h.workload_snapshot}h</div>}
                                        </div>
                                    )) : <p style={{ fontSize: '12px', color: '#94a3b8' }}>Keine Einträge vorhanden.</p>}
                                </div>
                            )}
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}