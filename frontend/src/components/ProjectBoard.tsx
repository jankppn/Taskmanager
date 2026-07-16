import { useState } from 'react';
import ProjectDetailModal from './ProjectDetailModal'; 
import CreateProjectModal from './CreateProjectModal';
import { getCalculatedStatus } from '../utils/projectStatus'; 

const formatDate = (dateStr: string | null) => {
    if (!dateStr) return 'Kein Datum';
    const [year, month, day] = dateStr.split('T')[0].split('-');
    return `${day}.${month}.${year}`;
};

const styles = {
    header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', padding: '0 4px' },
    filterBar: { display: 'flex', gap: '10px', marginBottom: '20px', alignItems: 'center', background: '#f8fafc', padding: '15px', borderRadius: '12px', border: '1px solid #e2e8f0' },
    column: { flex: 1, padding: '16px', borderRadius: '12px', minHeight: '500px', border: '1px solid', transition: 'all 0.3s ease' },
    columnTitle: { marginTop: 0, color: '#475569', fontSize: '13px', textTransform: 'uppercase' as const, letterSpacing: '0.05em', marginBottom: '16px' },
    card: { 
        background: '#fff', padding: '16px', borderRadius: '8px', marginBottom: '12px', cursor: 'pointer', 
        border: '1px solid #e2e8f0', boxShadow: '0 1px 2px rgba(0,0,0,0.05)', transition: 'all 0.2s ease',
        position: 'relative' as const 
    },
    addButton: { fontSize: '12px', background: 'transparent', border: '1px solid #cbd5e1', color: '#64748b', padding: '6px 14px', borderRadius: '6px', cursor: 'pointer', fontWeight: '500', transition: 'all 0.2s ease' },
    filterToggleButton: { 
        padding: '6px 12px', background: '#f1f5f9', border: '1px solid #cbd5e1', 
        borderRadius: '6px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748b' 
    },
    input: { padding: '6px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px', outline: 'none' },
    ampel: { 
        width: '12px', height: '12px', borderRadius: '50%', position: 'absolute' as const, 
        right: '16px', top: '16px' 
    }
};

interface Project {
    id: number;
    titel: string;
    beschreibung: string;
    faelligkeitsdatum: string | null;
    organisation_id: number;
    projektleiter_id: number;
    projektleiter_name?: string;
    ziel_id: number;
    status: string;
    status_notiz?: string;
}

interface Props {
    projekte: Project[];
    aufgaben: any[]; 
    user: any; 
    onRefresh: () => void;
    allOrganisations: { id: number; name: string }[];
    allLeads: { id: number; name: string }[];
}

export default function ProjectBoard({ projekte, aufgaben, user, onRefresh, allOrganisations, allLeads }: Props) {
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [showPaused, setShowPaused] = useState(false); 
  const [showFilters, setShowFilters] = useState(false);
  
  // Filter States
  const [searchTerm, setSearchTerm] = useState('');
  const [orgFilter, setOrgFilter] = useState('');
  const [leadFilter, setLeadFilter] = useState('');
  
  const canViewFullAccess = user ? ['admin', 'gf', 'prokurist', 'qhse', 'teamleiter'].includes(user.rolle?.toLowerCase()) : false;
  const isProjectLead = selectedProject && user && user.id === selectedProject.projektleiter_id;

  const baseColumns = [
      { label: 'In Planung', keys: ['in planung'], bg: '#f8fafc', border: '#e2e8f0' },
      { label: 'Aktiv', keys: ['aktiv'], bg: '#eff6ff', border: '#dbeafe' },
      { label: 'Erledigt', keys: ['erledigt', 'erreicht'], bg: '#f0fdf4', border: '#dcfce7' }
  ];

  const columns = showPaused 
    ? [...baseColumns.slice(0, 2), { label: 'Pausiert', keys: ['pausiert'], bg: '#fffbeb', border: '#fef3c7' }, baseColumns[2]]
    : baseColumns;

  // Filter zurücksetzen
  const resetFilters = () => {
      setSearchTerm('');
      setOrgFilter('');
      setLeadFilter('');
  };

  // Filter Logik
  const filteredProjects = projekte.filter(p => {
      const matchesSearch = p.titel.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesOrg = !orgFilter || String(p.organisation_id) === orgFilter;
      const matchesLead = !leadFilter || String(p.projektleiter_id) === leadFilter;
      return matchesSearch && matchesOrg && matchesLead;
  }).map(p => {
      const pTasks = aufgaben.filter(a => String(a.projekt_id) === String(p.id));
      const statusInfo = getCalculatedStatus(p, pTasks); 
      return { ...p, statusInfo }; 
  });

  return (
    <div style={{ width: '100%' }}>
      <div style={styles.header}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <button style={styles.filterToggleButton} onClick={() => setShowFilters(!showFilters)}>🔍</button>
            <label style={{ fontSize: '13px', color: '#64748b', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <input type="checkbox" checked={showPaused} onChange={(e) => setShowPaused(e.target.checked)} />
                Pausierte anzeigen
            </label>
        </div>
        
        {canViewFullAccess && (
            <button style={styles.addButton} onClick={() => setIsCreateModalOpen(true)}>
                + Projekt erstellen
            </button>
        )}
      </div>

      {/* Filter Bar */}
      {showFilters && (
          <div style={styles.filterBar}>
            <input style={styles.input} placeholder="Suche..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
            <select style={styles.input} value={orgFilter} onChange={(e) => setOrgFilter(e.target.value)}>
                <option value="">Alle Organisationen</option>
                {allOrganisations.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
            </select>
            <select style={styles.input} value={leadFilter} onChange={(e) => setLeadFilter(e.target.value)}>
                <option value="">Alle Verantwortlichen</option>
                {allLeads.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
            
            <button onClick={resetFilters} style={{ ...styles.addButton, marginLeft: 'auto', background: '#fee2e2', borderColor: '#fecaca', color: '#b91c1c' }}>
                ✕ Filter zurücksetzen
            </button>
          </div>
      )}

      <div style={{ display: 'flex', gap: '20px', width: '100%', alignItems: 'flex-start' }}>
        {columns.map(col => (
            <div 
                key={col.label} 
                style={{ ...styles.column, backgroundColor: col.bg, borderColor: col.border }}
            >
            <h3 style={styles.columnTitle}>{col.label}</h3>
            
            {filteredProjects
                .filter(p => col.keys.includes((p.statusInfo.label || '').toLowerCase())) 
                .sort((a, b) => {
                    const timeA = a.faelligkeitsdatum ? new Date(a.faelligkeitsdatum).getTime() : Infinity;
                    const timeB = b.faelligkeitsdatum ? new Date(b.faelligkeitsdatum).getTime() : Infinity;
                    return timeA - timeB;
                })
                .map(p => {
                    const isPaused = (p.status || '').toLowerCase() === 'pausiert';
                    return (
                        <div key={p.id} onClick={() => setSelectedProject(p)} style={{ ...styles.card, border: isPaused ? '1px solid #fbbf24' : '1px solid #e2e8f0', background: isPaused ? '#fffbeb' : '#fff' }}>
                            <div style={{ ...styles.ampel, backgroundColor: p.statusInfo.ampelColor }} />
                            <div style={{ paddingRight: '25px' }}>
                                <div style={{ fontWeight: '600', color: isPaused ? '#92400e' : '#0f172a', marginBottom: '4px', fontSize: '14px' }}>{p.titel}</div>
                                <div style={{ fontSize: '11px', color: '#64748b', marginBottom: '4px' }}><span style={{ fontWeight: '600' }}>Leitung:</span> {p.projektleiter_name || 'Nicht zugewiesen'}</div>
                                <div style={{ fontSize: '11px', color: '#64748b' }}>{formatDate(p.faelligkeitsdatum || null)}</div>
                                {isPaused && p.status_notiz && <div style={{ fontSize: '10px', color: '#b45309', marginTop: '6px', fontStyle: 'italic' }}>Pause: {p.status_notiz}</div>}
                            </div>
                        </div>
                    );
                })
            }
            </div>
        ))}
      </div>

      {selectedProject && (
        <ProjectDetailModal 
            project={selectedProject} 
            aufgaben={
                (canViewFullAccess || isProjectLead)
                ? aufgaben.filter(a => String(a.projekt_id) === String(selectedProject.id))
                : aufgaben.filter(a => String(a.projekt_id) === String(selectedProject.id) && String(a.verantwortung_id) === String(user.id))
            }
            onClose={() => setSelectedProject(null)} 
            onRefresh={onRefresh}
            user={user} // Prop hier eingefügt
        />
      )}

      {isCreateModalOpen && (
        <CreateProjectModal 
            zielId={0} 
            onClose={() => setIsCreateModalOpen(false)} 
            onSuccess={() => { setIsCreateModalOpen(false); onRefresh(); }}
        />
      )}
    </div>
  );
}