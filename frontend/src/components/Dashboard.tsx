import { useState, useEffect } from 'react';
import ProjectDetailModal from './ProjectDetailModal';
import CreateProjectModal from './CreateProjectModal'; 
import CreateGoalModal from './CreateGoalModal';
import EditGoalModal from './EditGoalModal';
import { getCalculatedGoalStatus, getCalculatedStatus } from '../utils/projectStatus'; 
import { authFetch } from '../utils/auth'; 

const formatDate = (dateStr: string | null) => {
    if (!dateStr) return 'Keine Angabe';
    const [year, month, day] = dateStr.split('T')[0].split('-');
    return `${day}.${month}.${year}`;
};

const styles = {
    card: {
        background: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0', 
        boxShadow: '0 1px 3px rgba(0,0,0,0.1)', transition: 'all 0.2s', width: '100%'
    },
    label: {
        fontSize: '11px', color: '#64748b', textTransform: 'uppercase' as const, marginBottom: '8px'
    },
    value: {
        fontWeight: '600', fontSize: '14px'
    },
    badge: {
        fontSize: '10px',
        fontWeight: '600',
        backgroundColor: '#f1f5f9',
        color: '#475569',
        padding: '2px 8px',
        borderRadius: '12px',
        display: 'inline-block',
        marginTop: '4px'
    }
};

interface DashboardData {
  ziele: any[];
  projekte: any[];
  organisationen: any[];
  aufgaben: any[];
}

interface DashboardProps {
    data: DashboardData;
    user: any;
    onRefresh: () => void;
}

export default function Dashboard({ data, user, onRefresh }: DashboardProps) {
  const canViewFullAccess = user ? ['admin', 'gf', 'prokurist', 'qhse', 'teamleiter'].includes(user.rolle?.toLowerCase()) : false;

  const [expandedGoalId, setExpandedGoalId] = useState<number | null>(null);
  const [selectedProject, setSelectedProject] = useState<any>(null);
  const [activeMenuId, setActiveMenuId] = useState<number | null>(null);
  const [isEditGoalModalOpen, setIsEditGoalModalOpen] = useState(false);
  const [showFinished, setShowFinished] = useState(false);
  const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);
  const [isGoalModalOpen, setIsGoalModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<any>(null);
  const [targetGoalId, setTargetGoalId] = useState<number | null>(null);

  useEffect(() => {
    const handleClickOutside = () => setActiveMenuId(null);
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  const deleteGoal = async (id: number) => {
    if (!window.confirm("Ziel wirklich löschen?")) return;
    try {
        await authFetch(`http://localhost:3001/api/ziele/${id}`, { method: 'DELETE' });
        onRefresh();
    } catch (err) { console.error("Fehler beim Löschen", err); }
  };

  const { ziele, projekte, aufgaben } = data;

  const processedZiele = canViewFullAccess ? ziele
    .map((z: any) => {
        const pOfG = projekte.filter((p: any) => p.ziel_id === z.id);
        let total = 0, done = 0;
        pOfG.forEach((p: any) => {
            const tasks = aufgaben.filter((a: any) => String(a.projekt_id) === String(p.id));
            tasks.forEach((t: any) => {
                const workload = Number(t.workload) || 0;
                total += workload;
                if (t.status?.toLowerCase() === 'erledigt') done += workload;
            });
        });
        return { 
            ...z, 
            statusObj: getCalculatedGoalStatus(z, pOfG, aufgaben), 
            projectsOfGoal: pOfG, 
            progress: total > 0 ? Math.round((done / total) * 100) : 0 
        };
    })
    .filter((z: any) => showFinished ? true : !['erledigt', 'erreicht'].some(s => z.statusObj.label.toLowerCase().includes(s)))
    .sort((a: any, b: any) => (a.faelligkeit || '').localeCompare(b.faelligkeit || '')) : [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '32px', width: '100%' }}>
      
      {canViewFullAccess ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center' }}>
                <div style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
                    <label style={{ fontSize: '12px', color: '#64748b', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <input type="checkbox" checked={showFinished} onChange={(e) => setShowFinished(e.target.checked)} />
                        Erreichte Ziele anzeigen
                    </label>
                    <button onClick={() => setIsGoalModalOpen(true)} style={{ fontSize: '12px', background: 'transparent', border: '1px solid #cbd5e1', color: '#64748b', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer', fontWeight: '500' }}>
                        + Ziel erstellen
                    </button>
                </div>
            </div>

            {processedZiele.map((ziel: any) => {
                const isExpanded = expandedGoalId === ziel.id;
                const isFinished = ['erledigt', 'erreicht'].some(s => ziel.statusObj.label.toLowerCase().includes(s));
                return (
                <div key={ziel.id} style={{ ...styles.card, background: isFinished ? '#f8fafc' : '#fff', opacity: isFinished ? 0.7 : 1, border: isExpanded ? '2px solid #0f172a' : '1px solid #e2e8f0' }}>
                    <div onClick={() => setExpandedGoalId(isExpanded ? null : ziel.id)} style={{ padding: '20px 24px', display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
                        <div style={{ fontWeight: '700', fontSize: '15px', color: '#0f172a', flex: 1 }}>{ziel.titel}</div>
                        <div style={{ width: '280px', display: 'flex', alignItems: 'center', gap: '15px' }}>
                            <div style={{ flex: 1, height: '8px', background: '#f1f5f9', borderRadius: '4px', overflow: 'hidden' }}>
                                <div style={{ width: `${ziel.progress}%`, height: '100%', background: '#3b82f6' }}></div>
                            </div>
                            <div style={{ fontSize: '13px', fontWeight: '700', color: '#0f172a', minWidth: '40px' }}>{ziel.progress}%</div>
                        </div>
                        <div style={{ width: '50px', textAlign: 'center' }}>
                            <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: ziel.statusObj.ampelColor, display: 'inline-block' }}></div>
                        </div>
                        <div style={{ width: '140px' }}>
                            <div style={{ fontSize: '11px', fontWeight: '700', padding: '6px 0', borderRadius: '20px', background: `${ziel.statusObj.color}20`, color: ziel.statusObj.color, textAlign: 'center' }}>
                                {ziel.statusObj.label.toUpperCase()}
                            </div>
                        </div>
                    </div>

                    {isExpanded && (
                      <div style={{ padding: '30px 24px', borderTop: '1px solid #f1f5f9', background: '#fafafa', borderRadius: '0 0 12px 12px', position: 'relative' }}>
                        <div style={{ position: 'absolute', top: '15px', right: '20px', cursor: 'pointer', padding: '5px', fontSize: '18px', color: '#64748b' }}
                             onClick={(e) => { e.stopPropagation(); setActiveMenuId(activeMenuId === ziel.id ? null : ziel.id); }}>...</div>
                        
                        {activeMenuId === ziel.id && (
                            <div style={{ position: 'absolute', top: '45px', right: '20px', background: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px', zIndex: 10, boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)', width: '120px' }}>
                                <div style={{ padding: '8px 16px', cursor: 'pointer', fontSize: '13px' }} onClick={() => { setEditingGoal(ziel); setIsEditGoalModalOpen(true); setActiveMenuId(null); }}>Bearbeiten</div>
                                <div style={{ padding: '8px 16px', cursor: 'pointer', fontSize: '13px', color: '#e11d48' }} onClick={() => deleteGoal(ziel.id)}>Löschen</div>
                            </div>
                        )}

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '60px', marginBottom: '24px' }}>
                            <div>
                                <div style={styles.label}>Beschreibung</div>
                                <p style={{ margin: 0, color: '#334155', fontSize: '14px', lineHeight: '1.6' }}>{ziel.beschreibung || 'Keine Beschreibung vorhanden.'}</p>
                            </div>
                            <div style={{ display: 'flex', gap: '40px' }}>
                                <div><div style={styles.label}>Start</div><div style={styles.value}>{formatDate(ziel.erstelldatum || null)}</div></div>
                                <div><div style={styles.label}>Fälligkeit</div><div style={{ ...styles.value, color: '#e11d48' }}>{formatDate(ziel.faelligkeit || null)}</div></div>
                            </div>
                        </div>

                        <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: '20px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                                <div style={styles.label}>Zugehörige Projekte</div>
                                <button onClick={() => { setTargetGoalId(ziel.id); setIsProjectModalOpen(true); }} style={{ fontSize: '11px', background: 'transparent', border: '1px solid #cbd5e1', color: '#64748b', padding: '5px 10px', borderRadius: '6px', cursor: 'pointer', fontWeight: '500' }}>+ Projekt hinzufügen</button>
                            </div>
                            
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '12px' }}>
                                {ziel.projectsOfGoal.length > 0 ? (
                                    ziel.projectsOfGoal.map((p: any) => {
                                        const pTasks = aufgaben.filter((a: any) => String(a.projekt_id) === String(p.id));
                                        const pStatus = getCalculatedStatus(p, pTasks);
                                        const isFinished = ['erledigt', 'erreicht'].includes((p.status || '').toLowerCase());
                                        const isPaused = (p.status || '').toLowerCase() === 'pausiert';
                                        
                                        return (
                                            <div key={p.id} onClick={() => setSelectedProject(p)} style={{ 
                                                padding: '16px', 
                                                background: '#fff', 
                                                border: isFinished ? '1px solid #86efac' : (isPaused ? '1px solid #fbbf24' : '1px solid #e2e8f0'), 
                                                borderRadius: '10px', 
                                                cursor: 'pointer', 
                                                display: 'flex', 
                                                flexDirection: 'column', 
                                                gap: '4px' 
                                            }}>
                                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                    <span style={{ fontSize: '13px', fontWeight: '600', color: '#1e293b' }}>{p.titel}</span>
                                                    {isPaused ? (
                                                        <span style={{ fontSize: '8px', fontWeight: '700', textTransform: 'uppercase', padding: '2px 6px', backgroundColor: '#fef3c7', color: '#92400e', borderRadius: '4px' }}>
                                                            Pausiert
                                                        </span>
                                                    ) : (
                                                        <div style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: pStatus.ampelColor }} />
                                                    )}
                                                </div>
                                                <span style={styles.badge}>{p.projektleiter_name || 'Kein Leiter'}</span>
                                            </div>
                                        );
                                    })
                                ) : (
                                    <div style={{ fontSize: '12px', color: '#94a3b8', fontStyle: 'italic', padding: '10px' }}>Keine Projekte zugewiesen.</div>
                                )}
                            </div>
                        </div>
                      </div>
                    )}
                </div>
                );
            })}
          </div>
      ) : (
          <div style={{ color: '#64748b', textAlign: 'center', padding: '40px', background: '#f8fafc', borderRadius: '12px' }}>
              Keine Berechtigung zur Ansicht.
          </div>
      )}

      {/* Modals */}
      {selectedProject && (
        <ProjectDetailModal 
            project={selectedProject} 
            aufgaben={
                (canViewFullAccess || user.id === selectedProject.projektleiter_id)
                ? aufgaben.filter((a: any) => String(a.projekt_id) === String(selectedProject.id))
                : aufgaben.filter((a: any) => String(a.projekt_id) === String(selectedProject.id) && String(a.verantwortung_id) === String(user.id))
            } 
            onClose={() => setSelectedProject(null)} 
            onRefresh={onRefresh} 
            user={user} 
        />
      )}
      {isProjectModalOpen && targetGoalId && <CreateProjectModal zielId={targetGoalId} onClose={() => setIsProjectModalOpen(false)} onSuccess={() => { setIsProjectModalOpen(false); onRefresh(); }} />}
      {isGoalModalOpen && <CreateGoalModal onClose={() => setIsGoalModalOpen(false)} onSuccess={() => { setIsGoalModalOpen(false); onRefresh(); }} />}
      {isEditGoalModalOpen && editingGoal && <EditGoalModal goal={editingGoal} onClose={() => setIsEditGoalModalOpen(false)} onSuccess={() => { setIsEditGoalModalOpen(false); onRefresh(); }} />}
    </div>
  );
}