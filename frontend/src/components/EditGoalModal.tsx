import { useState } from 'react';
import { authFetch } from '../utils/auth'; // Import des zentralen Fetch-Wrappers

interface Goal {
  id: number;
  titel: string;
  beschreibung?: string;
  faelligkeit?: string;
}

interface EditGoalModalProps {
  goal: Goal;
  onClose: () => void;
  onSuccess: () => void;
}

export default function EditGoalModal({ goal, onClose, onSuccess }: EditGoalModalProps) {
  const [titel, setTitel] = useState(goal.titel || '');
  const [beschreibung, setBeschreibung] = useState(goal.beschreibung || '');
  
  // Das Datum wird per Split vom Zeitanteil getrennt, um Zeitzonen-Fehler zu vermeiden
  const [faelligkeit, setFaelligkeit] = useState(
    goal.faelligkeit ? goal.faelligkeit.split('T')[0] : ''
  );
  
  const [isLoading, setIsLoading] = useState(false);

  const handleSave = async () => {
    setIsLoading(true);
    
    try {
        // authFetch sorgt für die automatische Authentifizierung über den sessionStorage
        const response = await authFetch(`http://localhost:3001/api/ziele/${goal.id}`, {
            method: 'PUT',
            body: JSON.stringify({ titel, beschreibung, faelligkeit })
        });

        if (response.ok) {
            onSuccess();
        } else {
            const result = await response.json();
            alert(`Fehler: ${result.message || 'Speichern fehlgeschlagen'}`);
        }
    } catch (err) {
        console.error("Netzwerkfehler:", err);
    } finally {
        setIsLoading(false);
    }
  };

  return (
    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
      <div style={{ background: '#fff', padding: '32px', borderRadius: '16px', width: '400px', boxShadow: '0 10px 15px rgba(0,0,0,0.1)' }}>
        <h3 style={{ marginTop: 0, marginBottom: '24px' }}>Ziel bearbeiten</h3>
        
        <div style={{ marginBottom: '16px' }}>
            <label style={{ fontSize: '12px', color: '#666' }}>Titel</label>
            <input 
                value={titel} 
                onChange={e => setTitel(e.target.value)} 
                style={{ width: '100%', padding: '10px', marginTop: '4px', borderRadius: '6px', border: '1px solid #ddd' }} 
            />
        </div>
        
        <div style={{ marginBottom: '16px' }}>
            <label style={{ fontSize: '12px', color: '#666' }}>Beschreibung</label>
            <textarea 
                value={beschreibung} 
                onChange={e => setBeschreibung(e.target.value)} 
                style={{ width: '100%', padding: '10px', marginTop: '4px', borderRadius: '6px', border: '1px solid #ddd', minHeight: '80px' }} 
            />
        </div>
        
        <div style={{ marginBottom: '24px' }}>
            <label style={{ fontSize: '12px', color: '#666' }}>Fälligkeit</label>
            <input 
                type="date" 
                value={faelligkeit} 
                onChange={e => setFaelligkeit(e.target.value)} 
                style={{ width: '100%', padding: '10px', marginTop: '4px', borderRadius: '6px', border: '1px solid #ddd' }} 
            />
        </div>
        
        <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
            <button 
                onClick={onClose} 
                style={{ padding: '10px 20px', cursor: 'pointer', background: '#f3f4f6', border: 'none', borderRadius: '6px' }}
            >
                Abbrechen
            </button>
            <button 
                onClick={handleSave} 
                disabled={isLoading} 
                style={{ padding: '10px 20px', background: '#0f172a', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer' }}
            >
                {isLoading ? 'Speichert...' : 'Speichern'}
            </button>
        </div>
      </div>
    </div>
  );
}