import { useState } from 'react';
import { authFetch } from '../utils/api';

export default function CreateGoalModal({ onClose, onSuccess }: { onClose: () => void, onSuccess: () => void }) {
  const [formData, setFormData] = useState({ titel: '', beschreibung: '', faelligkeit: '' });
  const [isLoading, setIsLoading] = useState(false);

  const saveGoal = async () => {
    if (!formData.titel) return alert("Titel ist Pflicht!");
    setIsLoading(true);
    try {
      await authFetch('http://localhost:3001/api/ziele', {
        method: 'POST',
        body: JSON.stringify(formData)
      });
      onSuccess();
    } catch (e) { alert("Fehler beim Erstellen."); }
    finally { setIsLoading(false); }
  };

  const inputStyle = { width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '14px', boxSizing: 'border-box' as const };
  const labelStyle = { fontSize: '13px', fontWeight: '600', color: '#374151', marginBottom: '8px', display: 'block' };

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 3000, backdropFilter: 'blur(2px)' }}>
      <div style={{ background: '#fff', padding: '40px', borderRadius: '20px', width: '500px', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)' }}>
        <h2 style={{ marginTop: 0, fontSize: '20px' }}>Neues Ziel anlegen</h2>
        
        <div style={{ display: 'grid', gap: '20px', marginTop: '20px' }}>
            <div>
                <label style={labelStyle}>Titel des Ziels</label>
                <input placeholder="z.B. Internationalisierung Q4" onChange={e => setFormData({...formData, titel: e.target.value})} style={inputStyle} />
            </div>
            <div>
                <label style={labelStyle}>Fälligkeit</label>
                <input type="date" onChange={e => setFormData({...formData, faelligkeit: e.target.value})} style={inputStyle} />
            </div>
            <div>
                <label style={labelStyle}>Beschreibung</label>
                <textarea placeholder="Was soll erreicht werden?..." onChange={e => setFormData({...formData, beschreibung: e.target.value})} style={{...inputStyle, minHeight: '80px'}} />
            </div>
        </div>

        <div style={{ marginTop: '32px', display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
            <button onClick={onClose} style={{ padding: '10px 20px', background: '#f3f4f6', border: 'none', borderRadius: '8px', cursor: 'pointer' }}>Abbrechen</button>
            <button onClick={saveGoal} disabled={isLoading} style={{ padding: '10px 20px', background: '#0f172a', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer' }}>
                {isLoading ? '...' : 'Ziel erstellen'}
            </button>
        </div>
      </div>
    </div>
  );
}