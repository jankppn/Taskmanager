import { useState, useEffect } from 'react';
import { authFetch } from '../utils/api';

const styles = {
    overlay: {
        position: 'fixed' as const, top: 0, left: 0, right: 0, bottom: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.5)', backdropFilter: 'blur(6px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        zIndex: 3000, transition: 'all 0.3s ease'
    },
    modal: {
        backgroundColor: '#fff', width: '550px', borderRadius: '20px',
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
        overflow: 'hidden' as const, padding: '32px'
    },
    header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' },
    label: { 
        fontSize: '11px', fontWeight: '700', color: '#64748b', 
        textTransform: 'uppercase' as const, letterSpacing: '0.06em', marginBottom: '8px', display: 'block' 
    },
    input: { 
        width: '100%', padding: '10px 12px', border: '1px solid #e2e8f0', 
        borderRadius: '8px', marginBottom: '16px', fontSize: '14px', 
        outline: 'none', transition: 'border-color 0.2s', boxSizing: 'border-box' as const
    },
    primaryBtn: { 
        padding: '12px 24px', backgroundColor: '#0f172a', color: '#fff', 
        border: 'none', borderRadius: '10px', cursor: 'pointer', 
        fontWeight: '600', fontSize: '14px', transition: 'opacity 0.2s' 
    }
};

interface CreateProjectModalProps {
  zielId: number;
  onClose: () => void;
  onSuccess: () => void;
}

export default function CreateProjectModal({ zielId, onClose, onSuccess }: CreateProjectModalProps) {
  const [formData, setFormData] = useState({ 
    titel: '', 
    beschreibung: '', 
    organisation_id: '', 
    projektleiter_id: '', 
    faelligkeitsdatum: '' 
  });
  const [users, setUsers] = useState<any[]>([]);
  const [orgs, setOrgs] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const loadDependencies = async () => {
      try {
        const [uRes, oRes] = await Promise.all([
          authFetch('http://localhost:3001/api/nutzer'),
          authFetch('http://localhost:3001/api/organisationen')
        ]);
        setUsers(await uRes.json());
        setOrgs(await oRes.json());
      } catch (e) { console.error("Fehler beim Laden der Abhängigkeiten"); }
    };
    loadDependencies();
  }, []);

  const saveProject = async () => {
    if (!formData.titel || !formData.organisation_id) {
        alert("Titel und Organisation sind Pflichtfelder!");
        return;
    }

    setIsLoading(true);
    // Hier setzen wir den Status fest auf "in planung", damit er in der App konsistent erkannt wird.
    const payload = { 
        ...formData, 
        status: 'in planung', 
        ziel_id: zielId, 
        workload_stunden: 0,
        organisation_id: formData.organisation_id || null,
        projektleiter_id: formData.projektleiter_id || null
    };

    try {
      const response = await authFetch('http://localhost:3001/api/projekte', {
        method: 'POST',
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Server-Fehler beim Speichern");
      }
      onSuccess();
    } catch (e: any) { 
      console.error(e);
      alert(e.message); 
    }
    finally { setIsLoading(false); }
  };

  return (
    <div style={styles.overlay} onClick={onClose}>
      <div style={styles.modal} onClick={e => e.stopPropagation()}>
        
        {/* Header */}
        <div style={styles.header}>
            <h2 style={{ margin: 0, fontSize: '20px', color: '#0f172a', fontWeight: '700' }}>Neues Projekt erstellen</h2>
            <button onClick={onClose} style={{ border: 'none', background: 'none', fontSize: '24px', cursor: 'pointer', color: '#94a3b8' }}>&times;</button>
        </div>
        
        {/* Formular */}
        <label style={styles.label}>Projekttitel</label>
        <input placeholder="z.B. Q3 Marketing Kampagne" onChange={e => setFormData({...formData, titel: e.target.value})} style={styles.input} />
        
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div>
                <label style={styles.label}>Organisation</label>
                <select onChange={e => setFormData({...formData, organisation_id: e.target.value})} style={styles.input}>
                    <option value="">Bitte wählen...</option>
                    {orgs.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
                </select>
            </div>
            <div>
                <label style={styles.label}>Projektleiter</label>
                <select onChange={e => setFormData({...formData, projektleiter_id: e.target.value})} style={styles.input}>
                    <option value="">Nicht zugewiesen</option>
                    {users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                </select>
            </div>
        </div>

        <label style={styles.label}>Fälligkeitsdatum</label>
        <input type="date" onChange={e => setFormData({...formData, faelligkeitsdatum: e.target.value})} style={styles.input} />

        <label style={styles.label}>Beschreibung</label>
        <textarea placeholder="Was ist das Ziel des Projekts?..." onChange={e => setFormData({...formData, beschreibung: e.target.value})} style={{...styles.input, minHeight: '100px', resize: 'vertical'}} />

        {/* Footer */}
        <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '16px' }}>
            <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', fontWeight: '500' }}>Abbrechen</button>
            <button onClick={saveProject} disabled={isLoading} style={styles.primaryBtn}>
                {isLoading ? 'Speichere...' : 'Projekt erstellen'}
            </button>
        </div>
      </div>
    </div>
  );
}