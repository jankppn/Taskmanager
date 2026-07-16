import { useState } from 'react';
import TaskDetailModal from './TaskDetailModal';
import CreateTaskModal from './CreateTaskModal';
import { getAmpelColor } from '../utils/helper'; 

const formatDate = (dateStr: string | null) => {
    if (!dateStr) return 'Kein Datum';
    const [year, month, day] = dateStr.split('T')[0].split('-');
    return `${day}.${month}.${year}`;
};

const styles = {
    header: { 
        display: 'flex', justifyContent: 'space-between', alignItems: 'center', 
        marginBottom: '20px', padding: '0 4px' 
    },
    filterBar: { 
        display: 'flex', gap: '10px', marginBottom: '20px', alignItems: 'center', 
        flexWrap: 'wrap' as const, background: '#f8fafc', padding: '15px', 
        borderRadius: '12px', border: '1px solid #e2e8f0' 
    },
    filterContainer: { 
        fontSize: '12px', color: '#64748b', cursor: 'pointer', 
        display: 'flex', alignItems: 'center', gap: '6px' 
    },
    filterToggleButton: { 
        padding: '6px 12px', background: '#f1f5f9', border: '1px solid #cbd5e1', 
        borderRadius: '6px', cursor: 'pointer', display: 'flex', alignItems: 'center', 
        justifyContent: 'center', color: '#64748b', marginRight: '10px' 
    },
    addButton: { 
        fontSize: '12px', 
        background: 'transparent', 
        border: '1px solid #cbd5e1', 
        color: '#64748b', 
        padding: '6px 14px', 
        borderRadius: '6px', 
        cursor: 'pointer', 
        fontWeight: '500', 
        transition: 'all 0.2s ease'
    },
    input: { padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '13px', outline: 'none', background: '#fff' },
    column: { 
        flex: 1, background: '#f8fafc', padding: '16px', borderRadius: '12px', 
        minHeight: '500px', border: '1px solid #e2e8f0' 
    },
    columnTitle: { 
        marginTop: 0, color: '#475569', fontSize: '13px', 
        textTransform: 'uppercase' as const, letterSpacing: '0.05em', marginBottom: '16px' 
    },
    card: { 
        background: '#fff', padding: '16px', borderRadius: '8px', 
        marginBottom: '12px', cursor: 'pointer', border: '1px solid #e2e8f0', 
        boxShadow: '0 1px 2px rgba(0,0,0,0.05)', transition: 'all 0.2s ease' 
    }
};

interface Aufgabe {
    id: number;
    titel: string;
    projekt_id: number;
    status: string;
    prioritaet?: string;
    faelligkeit?: string;
    workload?: number;
    beschreibung?: string;
    verantwortung_id?: number;
}

interface Props {
    projekte: any[]; 
    aufgaben: Aufgabe[];
    onRefresh: () => void;
    allOrganisations: { id: number; name: string }[];
    allUsers: { id: number; name: string }[];
    user: any; // Hier wurde der user hinzugefügt
}

export default function KanbanBoard({ projekte, aufgaben, onRefresh, allOrganisations, allUsers, user }: Props) {
  const [selectedTask, setSelectedTask] = useState<Aufgabe | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [showFinished, setShowFinished] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  // Filter States
  const [searchTerm, setSearchTerm] = useState('');
  const [orgFilter, setOrgFilter] = useState('');
  const [userFilter, setUserFilter] = useState('');
  
  const columns = ['Offen', 'In Arbeit', 'Erledigt'];

  // Funktion zum Zurücksetzen aller Filter
  const resetFilters = () => {
      setSearchTerm('');
      setOrgFilter('');
      setUserFilter('');
  };

  const filteredTasks = aufgaben.filter(task => {
      const project = projekte.find(p => String(p.id) === String(task.projekt_id));
      const isPaused = project && (project.status || '').toLowerCase() === 'pausiert';
      if (isPaused) return false;

      const matchesSearch = task.titel.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesOrg = !orgFilter || (project && String(project.organisation_id) === orgFilter);
      const matchesUser = !userFilter || String(task.verantwortung_id) === userFilter;
      const matchesFinished = showFinished || (task.status || '').toLowerCase() !== 'erledigt';
      
      return matchesSearch && matchesOrg && matchesUser && matchesFinished;
  });

  return (
    <div style={{ width: '100%' }}>
      {/* Header Bereich */}
      <div style={styles.header}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <button style={styles.filterToggleButton} onClick={() => setShowFilters(!showFilters)}>🔍</button>
            <label style={styles.filterContainer}>
                <input 
                    type="checkbox" 
                    checked={showFinished} 
                    onChange={(e) => setShowFinished(e.target.checked)} 
                />
                Erledigte Aufgaben anzeigen
            </label>
        </div>
        
        <button 
            style={styles.addButton} 
            onClick={() => setIsCreateModalOpen(true)}
            onMouseOver={(e) => { e.currentTarget.style.borderColor = '#94a3b8'; e.currentTarget.style.color = '#334155'; }}
            onMouseOut={(e) => { e.currentTarget.style.borderColor = '#cbd5e1'; e.currentTarget.style.color = '#64748b'; }}
        >
            + Aufgabe erstellen
        </button>
      </div>

      {/* Filter Bar */}
      {showFilters && (
          <div style={styles.filterBar}>
            <input style={styles.input} placeholder="Suche..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
            
            <select style={styles.input} value={orgFilter} onChange={(e) => setOrgFilter(e.target.value)}>
                <option value="">Alle Organisationen</option>
                {allOrganisations.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
            </select>

            <select style={styles.input} value={userFilter} onChange={(e) => setUserFilter(e.target.value)}>
                <option value="">Alle Verantwortlichen</option>
                {allUsers.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>

            <button onClick={resetFilters} style={{ ...styles.addButton, marginLeft: 'auto', background: '#fee2e2', borderColor: '#fecaca', color: '#b91c1c' }}>
                ✕ Filter zurücksetzen
            </button>
          </div>
      )}

      {/* Kanban Spalten */}
      <div style={{ display: 'flex', gap: '20px', alignItems: 'flex-start' }}>
        {columns.map(statusLabel => (
            <div key={statusLabel} style={styles.column}>
            <h3 style={styles.columnTitle}>{statusLabel}</h3>
            
            {filteredTasks
                .filter(a => (a.status || '').toLowerCase() === statusLabel.toLowerCase())
                .sort((a, b) => {
                    const timeA = a.faelligkeit ? new Date(a.faelligkeit).getTime() : Infinity;
                    const timeB = b.faelligkeit ? new Date(b.faelligkeit).getTime() : Infinity;
                    return timeA - timeB;
                })
                .map(task => {
                    const isFinished = (task.status || '').toLowerCase() === 'erledigt';
                    const dateColor = isFinished ? '#94a3b8' : getAmpelColor(task.faelligkeit || null);
                    
                    return (
                        <div 
                            key={task.id} 
                            onClick={() => setSelectedTask(task)}
                            style={styles.card}
                            onMouseEnter={(e) => {
                                e.currentTarget.style.transform = 'translateY(-2px)';
                                e.currentTarget.style.boxShadow = '0 4px 6px -1px rgba(0,0,0,0.1)';
                            }}
                            onMouseLeave={(e) => {
                                e.currentTarget.style.transform = 'translateY(0)';
                                e.currentTarget.style.boxShadow = '0 1px 2px rgba(0,0,0,0.05)';
                            }}
                        >
                            <div style={{ fontWeight: '600', color: '#0f172a', marginBottom: '6px' }}>{task.titel}</div>
                            <div style={{ fontSize: '11px', color: dateColor, fontWeight: '600' }}>
                                {task.prioritaet || 'Keine Prio'} • {formatDate(task.faelligkeit || null)}
                            </div>
                        </div>
                    );
                })
            }
            </div>
        ))}
      </div>
      
      {/* Modals */}
      {selectedTask && (
        <TaskDetailModal 
            task={selectedTask} 
            user={user} // Prop hier übergeben
            onClose={() => setSelectedTask(null)} 
            onSuccess={() => {
                setSelectedTask(null);
                onRefresh();
            }}
        />
      )}

      {isCreateModalOpen && (
        <CreateTaskModal 
            onClose={() => setIsCreateModalOpen(false)} 
            onSuccess={() => {
                setIsCreateModalOpen(false);
                onRefresh();
            }}
        />
      )}
    </div>
  );
}