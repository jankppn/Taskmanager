import { useState } from 'react';
import { authFetch } from '../utils/auth'; // Zentraler Fetch-Wrapper

const styles = {
    overlay: {
        position: 'fixed' as const, top: 0, left: 0, right: 0, bottom: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.5)', backdropFilter: 'blur(6px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        zIndex: 3000, transition: 'all 0.3s ease'
    },
    modal: {
        backgroundColor: '#fff', width: '480px', borderRadius: '20px',
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
        overflow: 'hidden' as const, padding: '32px'
    },
    header: { 
        display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' 
    },
    label: { 
        fontSize: '11px', fontWeight: '700', color: '#64748b', 
        textTransform: 'uppercase' as const, letterSpacing: '0.06em', marginBottom: '8px', display: 'block' 
    },
    input: { 
        width: '100%', padding: '10px 12px', border: '1px solid #e2e8f0', 
        borderRadius: '8px', marginBottom: '16px', fontSize: '14px', 
        outline: 'none', transition: 'border-color 0.2s' 
    },
    primaryBtn: { 
        padding: '12px 24px', backgroundColor: '#0f172a', color: '#fff', 
        border: 'none', borderRadius: '10px', cursor: 'pointer', 
        fontWeight: '600', fontSize: '14px', transition: 'opacity 0.2s' 
    }
};

interface Project {
    id: number;
    titel: string;
    beschreibung: string;
    faelligkeitsdatum: string | null;
    organisation_id: number;
    projektleiter_id: number;
    status: string;
}

interface EditProjectModalProps {
  project: Project;
  onClose: () => void;
  onSuccess: () => void;
}

export default function EditProjectModal({ project, onClose, onSuccess }: EditProjectModalProps) {
  const [titel, setTitel] = useState(project.titel || '');
  const [beschreibung, setBeschreibung] = useState(project.beschreibung || '');
  const [faelligkeitsdatum, setFaelligkeitsdatum] = useState(
    project.faelligkeitsdatum ? project.faelligkeitsdatum.split('T')[0] : ''
  );
  const [isLoading, setIsLoading] = useState(false);

  const handleSave = async () => {
    if (!titel.trim()) return alert("Titel ist erforderlich.");
    
    setIsLoading(true);
    
    try {
        // authFetch sorgt für die automatische Authentifizierung
        const response = await authFetch(`http://localhost:3001/api/projekte/${project.id}`, {
            method: 'PUT',
            body: JSON.stringify({ 
                titel, 
                beschreibung, 
                faelligkeitsdatum,
                organisation_id: project.organisation_id, 
                projektleiter_id: project.projektleiter_id,
                status: project.status 
            })
        });

        if (response.ok) {
            onSuccess();
        } else {
            alert("Fehler beim Speichern.");
        }
    } catch (err) {
        console.error("Fehler:", err);
        alert("Verbindungsfehler beim Speichern.");
    } finally {
        setIsLoading(false);
    }
  };

  return (
    <div style={styles.overlay} onClick={onClose}>
      <div style={styles.modal} onClick={e => e.stopPropagation()}>
        
        {/* Header */}
        <div style={styles.header}>
            <h2 style={{ margin: 0, fontSize: '20px', color: '#0f172a', fontWeight: '700' }}>Projekt bearbeiten</h2>
            <button 
                onClick={onClose} 
                style={{ border: 'none', background: 'none', fontSize: '24px', cursor: 'pointer', color: '#94a3b8' }}
            >
                &times;
            </button>
        </div>
        
        {/* Formular */}
        <label style={styles.label}>Titel</label>
        <input 
            value={titel} 
            onChange={e => setTitel(e.target.value)} 
            style={styles.input} 
        />

        <label style={styles.label}>Beschreibung</label>
        <textarea 
            value={beschreibung} 
            onChange={e => setBeschreibung(e.target.value)} 
            style={{ ...styles.input, minHeight: '100px', resize: 'vertical' }} 
        />

        <label style={styles.label}>Fälligkeitsdatum</label>
        <input 
            type="date" 
            value={faelligkeitsdatum} 
            onChange={e => setFaelligkeitsdatum(e.target.value)} 
            style={styles.input} 
        />
        
        {/* Footer */}
        <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '16px' }}>
            <button 
                onClick={onClose} 
                style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', fontWeight: '500' }}
            >
                Abbrechen
            </button>
            <button 
                onClick={handleSave} 
                disabled={isLoading} 
                style={styles.primaryBtn}
            >
                {isLoading ? 'Speichert...' : 'Änderungen speichern'}
            </button>
        </div>
      </div>
    </div>
  );
}