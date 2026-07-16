import { useState, useEffect } from 'react';
import { authFetch } from '../utils/api';

const styles = {
    overlay: {
        position: 'fixed' as const, inset: 0, background: 'rgba(15, 23, 42, 0.6)', 
        backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', 
        justifyContent: 'center', zIndex: 3000
    },
    modal: {
        background: '#fff', padding: '40px', borderRadius: '16px', 
        width: '450px', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)'
    },
    input: {
        width: '100%', padding: '10px 0', border: 'none', 
        borderBottom: '1px solid #e2e8f0', outline: 'none', 
        background: 'transparent', fontSize: '14px', color: '#1e293b', 
        fontFamily: 'inherit'
    },
    label: {
        fontSize: '11px', color: '#94a3b8', textTransform: 'uppercase' as const, 
        fontWeight: '600', letterSpacing: '0.05em', marginBottom: '4px', display: 'block'
    }
};

interface User {
    id: number;
    name: string;
}

// projektId ist jetzt optional (mit dem ? gekennzeichnet)
export default function CreateTaskModal({ projektId, onClose, onSuccess }: { projektId?: number, onClose: () => void, onSuccess: () => void }) {
  const [formData, setFormData] = useState({ 
      titel: '', 
      beschreibung: '', 
      verantwortung_id: '', 
      workload: 0, 
      faelligkeit: '' 
  });
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    authFetch('http://localhost:3001/api/nutzer')
      .then(res => res.json())
      .then(data => setUsers(data))
      .catch(console.error);
  }, []);

  const saveTask = async () => {
    if (!formData.titel) return alert("Titel ist Pflicht!");
    setIsLoading(true);
    try {
      await authFetch('http://localhost:3001/api/aufgaben', {
        method: 'POST',
        body: JSON.stringify({ 
            ...formData, 
            // Hier nutzen wir projektId oder senden null, falls keine übergeben wurde
            projekt_id: projektId || null, 
            status: 'Offen' 
        })
      });
      onSuccess();
    } catch (e) { 
        console.error(e);
        alert("Fehler beim Erstellen der Aufgabe."); 
    }
    finally { setIsLoading(false); }
  };

  return (
    <div style={styles.overlay}>
      <div style={styles.modal}>
        <h3 style={{ marginTop: 0, marginBottom: '30px', color: '#0f172a', fontWeight: '600' }}>Neue Aufgabe erstellen</h3>
        
        <div style={{ display: 'grid', gap: '24px' }}>
            <div>
                <label style={styles.label}>Titel</label>
                <input 
                    placeholder="Titel der Aufgabe..." 
                    onChange={e => setFormData({...formData, titel: e.target.value})} 
                    style={{...styles.input, fontSize: '16px', fontWeight: '500'}} 
                />
            </div>
            
            <div>
                <label style={styles.label}>Verantwortung</label>
                <select 
                    onChange={e => setFormData({...formData, verantwortung_id: e.target.value})} 
                    style={{...styles.input, cursor: 'pointer'}}
                >
                    <option value="">Keiner zugewiesen</option>
                    {users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                </select>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                <div>
                    <label style={styles.label}>Workload (Std.)</label>
                    <input 
                        type="number" 
                        onChange={e => setFormData({...formData, workload: Number(e.target.value)})} 
                        style={styles.input} 
                    />
                </div>
                <div>
                    <label style={styles.label}>Fälligkeit</label>
                    <input 
                        type="date" 
                        onChange={e => setFormData({...formData, faelligkeit: e.target.value})} 
                        style={styles.input} 
                    />
                </div>
            </div>
        </div>

        <div style={{ marginTop: '40px', display: 'flex', gap: '20px', justifyContent: 'flex-end' }}>
            <button 
                onClick={onClose} 
                style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', fontSize: '13px', fontWeight: '500' }}
            >
                Abbrechen
            </button>
            <button 
                onClick={saveTask} 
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