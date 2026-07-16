import { useState } from 'react';
import { authFetch } from '../utils/auth'; // Korrigierter Import

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSave: () => void;
  users: any[];
  projekt_id: number;
}

export default function DashTaskModal({ isOpen, onClose, onSave, users, projekt_id }: Props) {
  // Styles für Konsistenz
  const inputStyle = { width: '100%', marginBottom: '15px', padding: '10px', borderRadius: '6px', border: '1px solid #ddd', boxSizing: 'border-box' as const };
  const labelStyle = { display: 'block', marginBottom: '5px', fontWeight: 'bold' };

  const [task, setTask] = useState({
    titel: '',
    beschreibung: '',
    prioritaet: 'Mittel',
    verantwortung_id: '',
    status: 'Offen',
    workload: 0
  });
  const [isLoading, setIsLoading] = useState(false);

  if (!isOpen) return null;

  const handleSave = async () => {
    if (!task.titel) { alert("Bitte einen Titel eingeben."); return; }

    // Hole User aus dem sessionStorage für die Ersteller-ID
    const userStr = sessionStorage.getItem('user');
    const user = userStr ? JSON.parse(userStr) : null;
    
    setIsLoading(true);
    try {
      // authFetch verwendet automatisch das Token aus der Session
      await authFetch('http://localhost:3001/api/aufgaben', {
        method: 'POST',
        body: JSON.stringify({
          ...task,
          projekt_id: projekt_id,
          ersteller_id: user?.id // Sicherer Zugriff auf die ID
        })
      });
      
      onSave(); // Aktualisiert die Kanban/Dashboard-Ansicht
      onClose(); // Modal schließen
    } catch (err) {
      console.error("Fehler beim Speichern:", err);
      alert("Fehler beim Speichern der Aufgabe.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 99999 }}>
      <div style={{ background: 'white', padding: '25px', borderRadius: '12px', width: '450px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}>
        <h2 style={{ marginTop: 0 }}>Neue Aufgabe</h2>
        
        <label style={labelStyle}>Titel</label>
        <input 
          placeholder="Titel..." 
          value={task.titel} 
          onChange={e => setTask({...task, titel: e.target.value})} 
          style={inputStyle} 
        />
        
        <label style={labelStyle}>Beschreibung</label>
        <textarea 
          placeholder="Beschreibung..." 
          value={task.beschreibung} 
          onChange={e => setTask({...task, beschreibung: e.target.value})} 
          style={{...inputStyle, minHeight: '80px'}} 
        />
        
        <label style={labelStyle}>Verantwortlich</label>
        <select 
            value={task.verantwortung_id} 
            onChange={e => setTask({...task, verantwortung_id: e.target.value})} 
            style={inputStyle}
        >
            <option value="">-- Person wählen --</option>
            {users?.map((u: any) => <option key={u.id} value={u.id}>{u.name}</option>)}
        </select>

        <div style={{ display: 'flex', gap: '15px' }}>
            <div style={{ flex: 1 }}>
                <label style={labelStyle}>Priorität</label>
                <select 
                    value={task.prioritaet} 
                    onChange={e => setTask({...task, prioritaet: e.target.value})} 
                    style={inputStyle}
                >
                    <option value="Hoch">Hoch</option>
                    <option value="Mittel">Mittel</option>
                    <option value="Niedrig">Niedrig</option>
                </select>
            </div>
            <div style={{ flex: 1 }}>
                <label style={labelStyle}>Workload (Std.)</label>
                <input 
                    type="number"
                    value={task.workload} 
                    onChange={e => setTask({...task, workload: Number(e.target.value)})} 
                    style={inputStyle} 
                />
            </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
          <button onClick={onClose} style={{ padding: '8px 16px', borderRadius: '4px', cursor: 'pointer', border: '1px solid #ccc', background: 'transparent' }}>
            Abbrechen
          </button>
          <button 
            onClick={handleSave} 
            disabled={isLoading}
            style={{ 
                background: isLoading ? '#9ca3af' : '#10b981', 
                color: 'white', padding: '8px 16px', border: 'none', borderRadius: '4px', cursor: 'pointer' 
            }}
          >
            {isLoading ? 'Speichert...' : 'Speichern'}
          </button>
        </div>
      </div>
    </div>
  );
}