import { useState } from 'react';

export default function Login({ onLogin }: { onLogin: (user: any) => void }) {
  const [email, setEmail] = useState('');
  const [passwort, setPasswort] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const res = await fetch('http://localhost:3001/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, passwort }),
      });

      if (res.ok) {
        const userData = await res.json();
        
        // --- SAUBERE BEREINIGUNG ---
        // Entferne alte Reste aus dem LocalStorage und SessionStorage
        localStorage.removeItem('user');
        sessionStorage.removeItem('user');
        
        // Speichere die neue Session
        sessionStorage.setItem('user', JSON.stringify(userData));
        
        onLogin(userData); // Übergibt den Nutzer an App.tsx
      } else if (res.status === 401) {
        setError('E-Mail oder Passwort falsch.');
      } else {
        setError('Server-Fehler. Bitte später versuchen.');
      }
    } catch (err) {
      setError('Verbindungsfehler. Läuft der Server?');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div style={{
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      height: '100vh',
      backgroundColor: '#f3f4f6'
    }}>
      <form onSubmit={handleSubmit} style={{
        background: 'white',
        padding: '40px',
        borderRadius: '12px',
        boxShadow: '0 10px 25px rgba(0,0,0,0.1)',
        width: '100%',
        maxWidth: '400px'
      }}>
        <h2 style={{ textAlign: 'center', marginBottom: '25px', color: '#1f2937' }}>Willkommen</h2>
        
        {error && (
          <div style={{ color: '#dc2626', background: '#fee2e2', padding: '10px', borderRadius: '6px', marginBottom: '15px', fontSize: '14px' }}>
            {error}
          </div>
        )}

        <div style={{ marginBottom: '15px' }}>
          <label style={{ display: 'block', marginBottom: '5px', fontWeight: '500' }}>E-Mail</label>
          <input 
            type="text" 
            value={email} 
            onChange={(e) => setEmail(e.target.value)}
            style={{ width: '100%', padding: '12px', borderRadius: '6px', border: '1px solid #d1d5db', boxSizing: 'border-box' }}
            placeholder="Deine E-Mail"
            required
          />
        </div>

        <div style={{ marginBottom: '25px' }}>
          <label style={{ display: 'block', marginBottom: '5px', fontWeight: '500' }}>Passwort</label>
          <input 
            type="password" 
            value={passwort} 
            onChange={(e) => setPasswort(e.target.value)}
            style={{ width: '100%', padding: '12px', borderRadius: '6px', border: '1px solid #d1d5db', boxSizing: 'border-box' }}
            placeholder="Dein Passwort"
            required
          />
        </div>

        <button 
          type="submit" 
          disabled={isLoading}
          style={{
            width: '100%',
            padding: '12px',
            backgroundColor: isLoading ? '#9ca3af' : '#2563eb',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            fontSize: '16px',
            cursor: isLoading ? 'not-allowed' : 'pointer',
            fontWeight: '600'
          }}
        >
          {isLoading ? 'Anmeldung...' : 'Einloggen'}
        </button>
      </form>
    </div>
  );
}