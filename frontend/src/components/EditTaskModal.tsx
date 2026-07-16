import { useState } from 'react';
import { authFetch } from '../utils/auth'; // Import des zentralen Fetch-Wrappers

const styles = {
    input: {
        width: '100%',
        padding: '10px 0',
        border: 'none',
        borderBottom: '1px solid #e2e8f0',
        outline: 'none',
        background: 'transparent',
        fontSize: '14px',
        color: '#1e293b',
        fontFamily: 'inherit'
    },
    label: {
        fontSize: '11px',
        color: '#94a3b8',
        textTransform: 'uppercase' as const,
        fontWeight: '600',
        letterSpacing: '0.05em',
        marginBottom: '4px',
        display: 'block'
    }
};

interface EditTaskModalProps {
  task: any;
  onClose: () => void;
  onSuccess: () => void;
}

export default function EditTaskModal({ task, onClose, onSuccess }: EditTaskModalProps) {
  const [titel, setTitel] = useState(task.titel || '');
  const [beschreibung, setBeschreibung] = useState(task.beschreibung || '');
  const [status, setStatus] = useState(task.status || 'Offen');
  const [workload, setWorkload] = useState(task.workload || 0);
  
  // Das Datum wird per Split vom Zeitanteil getrennt, um Zeitzonen-Fehler zu vermeiden
  const [faelligkeit, setFaelligkeit] = useState(
    task.faelligkeit ? task.faelligkeit.split('T')[0] : ''
  );
  
  const [isLoading, setIsLoading] = useState(false);

  const handleSave = async () => {
    setIsLoading(true);
    
    try {
        // Nutzung von authFetch statt Standard-Fetch für konsistente Session-Prüfung[cite: 3]
        const response = await authFetch(`http://localhost:3001/api/aufgaben/${task.id}`, {
            method: 'PUT',
            body: JSON.stringify({ 
                titel, 
                beschreibung, 
                status, 
                workload, 
                faelligkeit, 
                verantwortung_id: task.verantwortung_id 
            })
        });

        if (response.ok) {
            onSuccess();
        } else {
            alert("Fehler beim Speichern der Aufgabe.");
        }
    } catch (err) {
        console.error("Fehler:", err);
    } finally {
        setIsLoading(false);
    }
  };

  return (
    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(15, 23, 42, 0.6)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 3000 }}>
      <div style={{ background: '#fff', padding: '40px', borderRadius: '16px', width: '400px', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)' }}>
        <h3 style={{ marginTop: 0, marginBottom: '30px', color: '#0f172a', fontWeight: '600' }}>Aufgabe bearbeiten</h3>
        
        <div style={{ marginBottom: '24px' }}>
            <label style={styles.label}>Titel</label>
            <input value={titel} onChange={e => setTitel(e.target.value)} style={{ ...styles.input, fontSize: '16px', fontWeight: '500' }} />
        </div>

        <div style={{ marginBottom: '24px' }}>
            <label style={styles.label}>Beschreibung</label>
            <textarea value={beschreibung} onChange={e => setBeschreibung(e.target.value)} style={{ ...styles.input, minHeight: '80px' }} />
        </div>

        <div style={{ marginBottom: '24px' }}>
            <label style={styles.label}>Status</label>
            <select value={status} onChange={e => setStatus(e.target.value)} style={{ ...styles.input, cursor: 'pointer' }}>
                <option value="Offen">Offen</option>
                <option value="In Arbeit">In Arbeit</option>
                <option value="Erledigt">Erledigt</option>
            </select>
        </div>

        <div style={{ marginBottom: '24px' }}>
            <label style={styles.label}>Fälligkeit</label>
            <input 
                type="date" 
                value={faelligkeit} 
                onChange={e => setFaelligkeit(e.target.value)} 
                style={styles.input} 
            />
        </div>

        <div style={{ marginBottom: '30px' }}>
            <label style={styles.label}>Workload (Stunden)</label>
            <input type="number" value={workload} onChange={e => setWorkload(Number(e.target.value))} style={styles.input} />
        </div>
        
        <div style={{ display: 'flex', gap: '20px', justifyContent: 'flex-end' }}>
            <button 
                onClick={onClose} 
                style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', fontSize: '13px', fontWeight: '500' }}
            >
                Abbrechen
            </button>
            <button 
                onClick={handleSave} 
                disabled={isLoading} 
                style={{ padding: '8px 20px', background: '#0f172a', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontSize: '13px', fontWeight: '500' }}
            >
                {isLoading ? 'Speichert...' : 'Speichern'}
            </button>
        </div>
      </div>
    </div>
  );
}