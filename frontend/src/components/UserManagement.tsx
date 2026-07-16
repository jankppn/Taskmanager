import { useState, useEffect } from 'react';
import { authFetch } from '../utils/auth';

interface User {
  id: number;
  name: string;
  email: string;
  rolle: string;
  organisationen: { id: number; name: string }[]; 
}

interface Organisation {
  id: number;
  name: string;
}

interface UserManagementProps {
  onSave: () => void;
  onCancel: () => void;
}

export default function UserManagement({ onSave, onCancel }: UserManagementProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [organisations, setOrganisations] = useState<Organisation[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<any | null>(null);

  // User aus SessionStorage lesen für die Admin-Prüfung
  const savedUser = sessionStorage.getItem('user');
  const user = savedUser ? JSON.parse(savedUser) : null;
  const isAdmin = user?.rolle?.toLowerCase() === 'admin';

  // formData nutzt jetzt ein Array für die IDs
  const [formData, setFormData] = useState({ 
    id: 0, name: '', email: '', passwort: '', rolle: 'user', organisation_ids: [] as number[] 
  });

  const inputStyle = { 
    width: '100%', padding: '12px', borderRadius: '8px', 
    border: '1px solid #d1d5db', fontSize: '14px',
    boxSizing: 'border-box' as const, outline: 'none'
  };
  const labelStyle = { display: 'block', fontSize: '13px', fontWeight: '600', color: '#374151', marginBottom: '8px' };

  useEffect(() => { 
    loadUsers(); 
    loadOrganisations();
  }, []);

  const loadUsers = async () => {
    try {
      const res = await authFetch('http://localhost:3001/api/nutzer');
      const data = await res.json();
      setUsers(data);
    } catch (err) { console.error("Fehler beim Laden:", err); }
  };

  const loadOrganisations = async () => {
    try {
        const res = await authFetch('http://localhost:3001/api/organisationen');
        const data = await res.json();
        setOrganisations(data);
    } catch (err) { console.error("Fehler beim Laden der Orgs:", err); }
  };

  const handleEdit = (user: User) => {
    setEditingUser(user);
    setFormData({ 
      id: user.id, 
      name: user.name, 
      email: user.email, 
      passwort: '', 
      rolle: user.rolle.toLowerCase(), 
      organisation_ids: user.organisationen.map(o => o.id)
    });
    setIsFormOpen(true);
  };

  const deleteUser = async (id: number) => {
    if (!window.confirm("Diesen Nutzer wirklich löschen? Diese Aktion kann nicht rückgängig gemacht werden.")) return;
    try {
        const response = await authFetch(`http://localhost:3001/api/admin/nutzer/${id}`, { method: 'DELETE' });
        if (!response.ok) throw new Error("Fehler beim Löschen");
        loadUsers(); // Liste aktualisieren
    } catch (err) {
        alert("Fehler beim Löschen des Nutzers.");
    }
  };

  const toggleOrganisation = (orgId: number) => {
      setFormData(prev => {
          const ids = prev.organisation_ids.includes(orgId) 
              ? prev.organisation_ids.filter(id => id !== orgId)
              : [...prev.organisation_ids, orgId];
          return { ...prev, organisation_ids: ids };
      });
  };

  const saveUser = async () => {
    if (!formData.name || !formData.email) {
        alert("Name und E-Mail sind Pflicht!");
        return;
    }
    setIsLoading(true);
    
    const url = editingUser 
        ? `http://localhost:3001/api/admin/nutzer/${formData.id}` 
        : 'http://localhost:3001/api/admin/nutzer';

    try {
      const response = await authFetch(url, {
        method: editingUser ? 'PUT' : 'POST',
        body: JSON.stringify(formData)
      });

      if (!response.ok) throw new Error("Fehler beim Speichern");

      setIsFormOpen(false);
      loadUsers();
      onSave(); 
    } catch (e: any) { 
      alert("Fehler beim Speichern: " + e.message); 
    } 
    finally { setIsLoading(false); }
  };

  return (
    <div style={{ background: '#fff', padding: '32px', borderRadius: '16px', border: '1px solid #f3f4f6' }}>
      {!isFormOpen ? (
        <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
            <h2 style={{ margin: 0, fontSize: '22px', color: '#111827' }}>Nutzerverwaltung</h2>
            <button onClick={() => { setEditingUser(null); setFormData({id:0, name:'', email:'', passwort:'', rolle:'user', organisation_ids: []}); setIsFormOpen(true); }} 
                    style={{ padding: '10px 20px', background: '#0f172a', color: 'white', borderRadius: '8px', border: 'none', cursor: 'pointer', fontSize: '14px', fontWeight: '500' }}>
              + Neuer Nutzer
            </button>
          </div>

          <div style={{ borderRadius: '12px', border: '1px solid #e5e7eb', overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead style={{ background: '#f9fafb' }}>
                <tr style={{ color: '#6b7280', fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  {['Name', 'Email', 'Rolle', 'Organisation', 'Aktionen'].map(h => <th key={h} style={{ padding: '16px' }}>{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {users.map(u => (
                  <tr key={u.id} style={{ borderTop: '1px solid #f3f4f6' }}>
                    <td style={{ padding: '16px', color: '#111827', fontWeight: '500' }}>{u.name}</td>
                    <td style={{ padding: '16px', color: '#6b7280' }}>{u.email}</td>
                    <td style={{ padding: '16px' }}>
                        <span style={{ padding: '4px 10px', borderRadius: '6px', background: '#f3f4f6', fontSize: '12px', fontWeight: '600', color: '#374151' }}>{u.rolle.toUpperCase()}</span>
                    </td>
                    <td style={{ padding: '16px', color: '#374151', fontWeight: '500' }}>
                        {['admin', 'gf', 'prokurist', 'qhse', 'teamleiter'].includes(u.rolle.toLowerCase()) 
                            ? "Alle" 
                            : (u.organisationen && u.organisationen.length > 0 
                                ? u.organisationen.map(o => o.name).join(', ') 
                                : "Keine")
                        }
                    </td>
                    <td style={{ padding: '16px', textAlign: 'right' }}>
                      <button onClick={() => handleEdit(u)} style={{ background: '#f3f4f6', border: 'none', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer', fontSize: '12px', fontWeight: '600', marginRight: '8px' }}>Bearbeiten</button>
                      
                      {/* LÖSCHEN BUTTON - NUR FÜR ADMINS */}
                      {isAdmin && (
                        <button onClick={() => deleteUser(u.id)} style={{ background: '#fee2e2', color: '#b91c1c', border: 'none', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer', fontSize: '12px', fontWeight: '600' }}>Löschen</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div style={{ maxWidth: '800px', margin: '0 auto' }}>
          <div style={{ marginBottom: '32px' }}>
            <h2 style={{ margin: 0, fontSize: '22px', color: '#111827' }}>{editingUser ? 'Nutzer bearbeiten' : 'Neuen Nutzer anlegen'}</h2>
          </div>
          
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
            <div>
              <label style={labelStyle}>Name</label>
              <input value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>Email Adresse</label>
              <input value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} style={inputStyle} />
            </div>
            
            <div style={{ gridColumn: 'span 2' }}>
                <label style={labelStyle}>Organisationen</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
                    {organisations.map(o => (
                        <label key={o.id} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px', color: '#374151' }}>
                            <input type="checkbox" checked={formData.organisation_ids.includes(o.id)} onChange={() => toggleOrganisation(o.id)} />
                            {o.name}
                        </label>
                    ))}
                </div>
            </div>

            <div>
              <label style={labelStyle}>Passwort {editingUser && <span style={{fontWeight: 'normal', color: '#9ca3af'}}>(optional)</span>}</label>
              <input type="password" placeholder="••••••••" onChange={e => setFormData({...formData, passwort: e.target.value})} style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>Rolle zuweisen</label>
              <select value={formData.rolle} onChange={e => setFormData({...formData, rolle: e.target.value})} style={{...inputStyle, background: '#fff', cursor: 'pointer'}}>
                <option value="user">User</option>
                <option value="teamleiter">Teamleiter</option>
                <option value="prokurist">Prokurist</option>
                <option value="gf">Geschäftsführer</option>
                <option value="qhse">QHSE</option>
                <option value="admin">Admin</option>
              </select>
            </div>
          </div>

          <div style={{ marginTop: '40px', display: 'flex', gap: '16px' }}>
            <button onClick={saveUser} disabled={isLoading} style={{ padding: '12px 28px', background: '#0f172a', color: 'white', borderRadius: '8px', border: 'none', cursor: 'pointer', fontSize: '14px', fontWeight: '600' }}>
                {isLoading ? 'Speichere...' : 'Speichern'}
            </button>
            <button onClick={() => { setIsFormOpen(false); onCancel(); }} style={{ padding: '12px 28px', background: '#f3f4f6', borderRadius: '8px', border: 'none', cursor: 'pointer', fontSize: '14px', fontWeight: '600', color: '#374151' }}>
                Abbrechen
            </button>
          </div>
        </div>
      )}
    </div>
  );
}