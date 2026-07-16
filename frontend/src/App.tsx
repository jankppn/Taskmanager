import { useState, useEffect } from 'react';
import Login from './Login';
import Dashboard from './components/Dashboard';
import KanbanBoard from './components/KanbanBoard';
import ProjectBoard from './components/ProjectBoard';
import UserManagement from './components/UserManagement';
import { authFetch } from './utils/auth';

interface User { id: number; name: string; rolle: string; token: string; }
interface AppData { organisationen: any[]; projekte: any[]; ziele: any[]; aufgaben: any[]; }

export default function App() {
  const [user, setUser] = useState<User | null>(() => {
    const savedUser = sessionStorage.getItem('user');
    return savedUser ? JSON.parse(savedUser) : null;
  });

  // Zugriffsberechtigungen
  const canViewFullAccess = user ? ['admin', 'gf', 'prokurist', 'qhse', 'teamleiter'].includes(user.rolle?.toLowerCase() || '') : false;

  const [view, setView] = useState<'ziele' | 'projekte' | 'kanban' | 'admin'>(() => {
     if (user && !canViewFullAccess) return 'projekte';
     return 'ziele';
  });

  const [data, setData] = useState<AppData>({ ziele: [], projekte: [], organisationen: [], aufgaben: [] });
  const [users, setUsers] = useState<any[]>([]); // NEU: Nutzerliste für Filter
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) {
        window.history.replaceState(null, '', `/${view}`);
    }
  }, [view, user]);

  const fetchData = async () => {
    if (!user || !user.token) return;
    setLoading(true);
    try {
      // Lädt: Orgas, Projekte, Aufgaben, Nutzer
      const [orgRes, projRes, aufgRes, userRes] = await Promise.all([
        authFetch('http://localhost:3001/api/organisationen'),
        authFetch('http://localhost:3001/api/projekte'),
        authFetch('http://localhost:3001/api/aufgaben'),
        authFetch('http://localhost:3001/api/nutzer')
      ]);

      // Bedingt laden: Ziele
      let ziele = [];
      if (canViewFullAccess) {
        const zielRes = await authFetch('http://localhost:3001/api/ziele');
        ziele = await zielRes.json();
      }

      setData({
        organisationen: await orgRes.json(),
        projekte: await projRes.json(),
        aufgaben: await aufgRes.json(),
        ziele: ziele
      });
      setUsers(await userRes.json());
    } catch (err) { 
      console.error("Daten konnten nicht geladen werden:", err); 
      sessionStorage.removeItem('user');
      setUser(null);
    } finally { 
      setLoading(false); 
    }
  };

  useEffect(() => { if (user) fetchData(); }, [user]);

  const handleLogout = () => {
    sessionStorage.removeItem('user');
    setUser(null);
    window.location.href = '/login';
  };

  // Liste der eindeutigen Projektleiter für das ProjectBoard berechnen
  const allLeads = Array.from(
      new Map(
          data.projekte
              .filter(p => p.projektleiter_id)
              .map(p => [p.projektleiter_id, { id: p.projektleiter_id, name: p.projektleiter_name }])
      ).values()
  );

  if (!user) return <Login onLogin={setUser} />;
  
  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', padding: '24px 32px' }}>
      <nav style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#fff', padding: '16px 24px', borderRadius: '16px', marginBottom: '32px', border: '1px solid #e2e8f0' }}>
        <div style={{ display: 'flex', gap: '8px' }}>
          {[
            { id: 'ziele', label: 'Ziele', access: canViewFullAccess },
            { id: 'projekte', label: 'Projekte', access: true },
            { id: 'kanban', label: 'Aufgaben', access: true },
            { id: 'admin', label: 'Einstellungen', access: ['admin', 'gf', 'prokurist'].includes(user.rolle?.toLowerCase() || '') }
          ].map((item) => {
            if (!item.access) return null;
            const isActive = view === item.id;
            return (
              <button key={item.id} onClick={() => setView(item.id as any)} 
                style={{ padding: '8px 20px', background: isActive ? '#0f172a' : 'transparent', color: isActive ? '#fff' : '#475569', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: '600' }}>
                {item.label}
              </button>
            );
          })}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
          <span style={{ color: '#64748b', fontSize: '13px', fontWeight: '500' }}>{user.name}</span>
          <button onClick={handleLogout} style={{ padding: '6px 16px', background: '#f1f5f9', color: '#475569', border: 'none', borderRadius: '8px', fontWeight: '600', fontSize: '13px', cursor: 'pointer' }}>
            Logout
          </button>
        </div>
      </nav>

      <main>
        {loading ? <div>Lädt...</div> : (
          <>
            {view === 'ziele' && canViewFullAccess && <Dashboard data={data} user={user} onRefresh={fetchData} />} 
            {view === 'projekte' && (
                <ProjectBoard 
                    projekte={data.projekte} 
                    aufgaben={data.aufgaben} 
                    user={user} 
                    onRefresh={fetchData}
                    allOrganisations={data.organisationen}
                    allLeads={allLeads}
                />
            )}
            {view === 'kanban' && (
                <KanbanBoard 
                    aufgaben={data.aufgaben} 
                    projekte={data.projekte} 
                    onRefresh={fetchData}
                    allOrganisations={data.organisationen}
                    allUsers={users}
                    user={user} 
                />
            )}
            {view === 'admin' && <UserManagement onSave={fetchData} onCancel={() => setView('ziele')} />}
          </>
        )}
      </main>
    </div>
  );
}