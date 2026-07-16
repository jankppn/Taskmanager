import { useState, useEffect } from 'react';
import { authFetch } from '../utils/auth'; // Verwenden des authentifizierten Fetch-Wrappers[cite: 3]

const styles = {
    card: { background: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', padding: '20px', marginBottom: '20px' },
    label: { fontSize: '11px', color: '#64748b', textTransform: 'uppercase' as const, marginBottom: '8px' },
    input: { padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '14px' }
};

export default function ProjectManagement() {
  const [projekte, setProjekte] = useState<any[]>([]);
  const [orgs, setOrgs] = useState<any[]>([]);
  const [titel, setTitel] = useState('');
  const [orgId, setOrgId] = useState('');
  const [statusAmpel, setStatusAmpel] = useState('2'); // Default: Gelb

  const fetchData = async () => {
    try {
        // Nutzung von authFetch statt Standard-Fetch[cite: 3]
        const [pRes, oRes] = await Promise.all([
            authFetch('http://localhost:3001/api/projekte'),
            authFetch('http://localhost:3001/api/organisationen')
        ]);
        setProjekte(await pRes.json());
        setOrgs(await oRes.json());
    } catch (err) { 
        console.error("Fehler beim Laden:", err); 
    }
  };

  useEffect(() => { fetchData(); }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
        // Nutzung von authFetch für den POST-Request[cite: 3]
        await authFetch('http://localhost:3001/api/projekte', {
            method: 'POST',
            body: JSON.stringify({ 
                titel, 
                organisation_id: orgId, 
                status: 'aktiv',
                status_ampel: Number(statusAmpel)
            })
        });
        setTitel('');
        setOrgId('');
        setStatusAmpel('2');
        fetchData();
    } catch (err) {
        console.error("Fehler beim Speichern:", err);
        alert("Fehler beim Anlegen des Projekts.");
    }
  };

  const getAmpelColor = (status: number) => {
    switch (Number(status)) {
        case 1: return '#ef4444'; // Rot
        case 2: return '#f59e0b'; // Gelb
        case 3: return '#10b981'; // Grün
        default: return '#94a3b8';
    }
  };

  return (
    <div style={{ width: '100%' }}>
        <h3 style={{ marginBottom: '20px' }}>Projekt-Stammdaten pflegen</h3>
        
        {/* Formular */}
        <form onSubmit={handleSave} style={{ marginBottom: '30px', display: 'flex', gap: '10px', background: '#f1f5f9', padding: '20px', borderRadius: '12px' }}>
            <input 
                placeholder="Neuer Projekt-Titel" 
                value={titel} 
                onChange={(e) => setTitel(e.target.value)} 
                style={{ ...styles.input, flexGrow: 1 }}
                required 
            />
            <select 
                value={orgId} 
                onChange={(e) => setOrgId(e.target.value)} 
                style={styles.input}
                required
            >
                <option value="">Abteilung wählen...</option>
                {orgs.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
            </select>
            
            <select 
                value={statusAmpel} 
                onChange={(e) => setStatusAmpel(e.target.value)} 
                style={styles.input}
            >
                <option value="1">Rot (Kritisch)</option>
                <option value="2">Gelb (In Arbeit)</option>
                <option value="3">Grün (Im Plan)</option>
            </select>

            <button type="submit" style={{ padding: '10px 20px', background: '#0f172a', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: '600' }}>
                + Projekt anlegen
            </button>
        </form>

        {/* Tabelle */}
        <table style={{ width: '100%', borderCollapse: 'collapse', background: '#fff', borderRadius: '8px', overflow: 'hidden' }}>
            <thead>
                <tr style={{ textAlign: 'left', background: '#f8fafc', color: '#64748b', fontSize: '13px' }}>
                    <th style={{ padding: '16px' }}>PROJEKT</th>
                    <th style={{ padding: '16px' }}>ABTEILUNG</th>
                    <th style={{ padding: '16px' }}>STATUS</th>
                    <th style={{ padding: '16px' }}>AMPEL</th>
                </tr>
            </thead>
            <tbody>
                {projekte.map(p => (
                    <tr key={p.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ padding: '16px', fontWeight: '500' }}>{p.titel}</td>
                        <td style={{ padding: '16px', color: '#64748b' }}>{orgs.find(o => o.id == p.organisation_id)?.name || 'N/A'}</td>
                        <td style={{ padding: '16px' }}>
                            <span style={{ fontSize: '11px', padding: '4px 8px', background: '#dcfce7', color: '#166534', borderRadius: '4px', fontWeight: 'bold' }}>
                                {p.status?.toUpperCase()}
                            </span>
                        </td>
                        <td style={{ padding: '16px' }}>
                            <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: getAmpelColor(p.status_ampel) }}></div>
                        </td>
                    </tr>
                ))}
            </tbody>
        </table>
    </div>
  );
}