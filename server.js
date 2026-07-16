const express = require('express');
const sql = require('mssql');
const cors = require('cors');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');

const app = express();
app.use(cors());
app.use(express.json());

const JWT_SECRET = 'dein_sehr_geheimer_schluessel_123'; 

// MSSQL Konfiguration
const dbConfig = {
    user: 'sa', // Dein MSSQL User
    password: 'dein_passwort',
    server: 'localhost',
    database: 'QMDB',
    options: { encrypt: false, trustServerCertificate: true } // Für lokale Entwicklung
};

// Verbindungspool global
const poolPromise = new sql.ConnectionPool(dbConfig).connect();

// --- EMAIL SERVICE ---
let mailTransporter;
const initEmailService = async () => {
    try {
        const testAccount = await nodemailer.createTestAccount();
        mailTransporter = nodemailer.createTransport({
            host: "smtp.ethereal.email", port: 587, secure: false,
            auth: { user: testAccount.user, pass: testAccount.pass },
        });
    } catch (err) { console.error("E-Mail Init Fehler:", err); }
};

const sendTestEmail = async (userId, subject, text) => {
    if (!mailTransporter) return;
    try {
        const pool = await poolPromise;
        const res = await pool.request().input('uid', sql.Int, userId).query('SELECT email, name FROM nutzer WHERE id = @uid');
        if (res.recordset.length === 0) return;
        const { email, name } = res.recordset[0];
        await mailTransporter.sendMail({ from: '"Taskmanager" <noreply@taskmanager.de>', to: email, subject, text: `Hallo ${name},\n\n${text}` });
    } catch (err) { console.error("E-Mail Versand Fehler:", err); }
};

// --- AUTH & ROLES ---
const isGlobalRole = (rolle) => ['admin', 'gf', 'prokurist', 'qhse', 'teamleiter'].includes((rolle || '').toLowerCase());

const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (!token) return res.status(401).json({ error: 'Kein Token' });
    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) return res.status(403).json({ error: 'Token ungültig' });
        req.user = user;
        next();
    });
};

const isAdmin = (req, res, next) => {
    if (req.user && (req.user.rolle || '').toLowerCase() === 'admin') next();
    else res.status(403).json({ error: 'Zugriff verweigert.' });
};

// --- LOGIN ---
app.post('/api/login', async (req, res) => {
    try {
        const pool = await poolPromise;
        const result = await pool.request()
            .input('login', sql.VarChar, req.body.email)
            .query('SELECT * FROM nutzer WHERE email = @login OR name = @login');
        if (result.recordset.length === 0) return res.status(401).json({ error: 'Nutzer nicht gefunden' });
        
        const nutzer = result.recordset[0];
        const stimmt = await bcrypt.compare(req.body.passwort, nutzer.passwort_hash);
        if (!stimmt) return res.status(401).json({ error: 'Falsches Passwort' });

        const token = jwt.sign({ id: nutzer.id, rolle: nutzer.rolle }, JWT_SECRET, { expiresIn: '8h' });
        res.json({ token, id: nutzer.id, name: nutzer.name, rolle: nutzer.rolle });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// --- ADMIN & NUTZER ---
app.get('/api/nutzer', authenticateToken, async (req, res) => {
    try {
        const pool = await poolPromise;
        // Einfache Abfrage ohne JSON_AGG (für MSSQL komplexer)
        const result = await pool.request().query('SELECT id, name, email, rolle FROM nutzer');
        res.json(result.recordset);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/admin/nutzer', authenticateToken, async (req, res) => {
    const { name, email, passwort, rolle } = req.body;
    try {
        const pool = await poolPromise;
        const hash = await bcrypt.hash(passwort, 10);
        await pool.request()
            .input('n', sql.VarChar, name).input('e', sql.VarChar, email)
            .input('h', sql.VarChar, hash).input('r', sql.VarChar, rolle)
            .query('INSERT INTO nutzer (name, email, passwort_hash, rolle) VALUES (@n, @e, @h, @r)');
        res.json({ message: "Erstellt" });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

app.delete('/api/admin/nutzer/:id', authenticateToken, isAdmin, async (req, res) => {
    try {
        const pool = await poolPromise;
        const transaction = new sql.Transaction(pool);
        await transaction.begin();
        const request = new sql.Request(transaction);
        await request.input('id', sql.Int, req.params.id).query('DELETE FROM nutzer_organisation WHERE nutzer_id = @id');
        await request.query('DELETE FROM nutzer WHERE id = @id');
        await transaction.commit();
        res.json({ message: "Gelöscht" });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// --- PROJEKTE ---
app.get('/api/projekte', authenticateToken, async (req, res) => {
    try {
        const pool = await poolPromise;
        let query = `SELECT p.*, o.name as org_name, n.name as projektleiter_name, FORMAT(p.faelligkeitsdatum, 'yyyy-MM-dd') as faelligkeitsdatum 
                     FROM projekt p LEFT JOIN organisation o ON p.organisation_id = o.id LEFT JOIN nutzer n ON p.projektleiter_id = n.id`;
        
        if (!isGlobalRole(req.user.rolle)) {
            const result = await pool.request().input('uid', sql.Int, req.user.id).query(query + ' WHERE p.projektleiter_id = @uid');
            res.json(result.recordset);
        } else {
            const result = await pool.request().query(query);
            res.json(result.recordset);
        }
    } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/projekte', authenticateToken, async (req, res) => {
    if (!isGlobalRole(req.user.rolle)) return res.status(403).json({ error: "Kein Zugriff" });
    const { titel, beschreibung, organisation_id, projektleiter_id, faelligkeitsdatum } = req.body;
    try {
        const pool = await poolPromise;
        await pool.request()
            .input('t', sql.VarChar, titel).input('d', sql.VarChar, beschreibung)
            .input('o', sql.Int, organisation_id).input('p', sql.Int, projektleiter_id)
            .input('f', sql.Date, faelligkeitsdatum)
            .query("INSERT INTO projekt (titel, beschreibung, organisation_id, projektleiter_id, faelligkeitsdatum, status) VALUES (@t, @d, @o, @p, @f, 'Offen')");
        res.json({ message: "Erstellt" });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

app.delete('/api/projekte/:id', authenticateToken, isAdmin, async (req, res) => {
    try {
        const pool = await poolPromise;
        await pool.request().input('id', sql.Int, req.params.id).query('DELETE FROM projekt WHERE id = @id');
        res.json({ message: "Gelöscht" });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// --- ZIELE ---
app.get('/api/ziele', authenticateToken, async (req, res) => {
    try {
        const pool = await poolPromise;
        const query = "SELECT *, FORMAT(faelligkeit, 'yyyy-MM-dd') as faelligkeit FROM ziel";
        const result = await pool.request().query(query);
        res.json(result.recordset);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

app.delete('/api/ziele/:id', authenticateToken, isAdmin, async (req, res) => {
    try {
        const pool = await poolPromise;
        const transaction = new sql.Transaction(pool);
        await transaction.begin();
        const request = new sql.Request(transaction);
        const check = await request.input('id', sql.Int, req.params.id).query('SELECT COUNT(*) as cnt FROM projekt WHERE ziel_id = @id');
        
        if (check.recordset[0].cnt > 0) {
            await transaction.rollback();
            return res.status(400).json({ error: "Ziel ist noch verknüpft." });
        }
        await request.query('DELETE FROM ziel WHERE id = @id');
        await transaction.commit();
        res.json({ message: "Gelöscht" });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// --- AUFGABEN ---
app.get('/api/aufgaben', authenticateToken, async (req, res) => {
    try {
        const pool = await poolPromise;
        const result = await pool.request().query("SELECT *, FORMAT(faelligkeit, 'yyyy-MM-dd') as faelligkeit FROM aufgaben");
        res.json(result.recordset);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/aufgaben', authenticateToken, async (req, res) => {
    try {
        const pool = await poolPromise;
        const transaction = new sql.Transaction(pool);
        await transaction.begin();
        const request = new sql.Request(transaction);
        
        const resInsert = await request
            .input('t', sql.VarChar, req.body.titel)
            .input('p_id', sql.Int, req.body.projekt_id)
            .query("INSERT INTO aufgaben (titel, projekt_id, status) OUTPUT INSERTED.id VALUES (@t, @p_id, 'Offen')");
        
        await transaction.commit();
        res.json({ id: resInsert.recordset[0].id });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

app.delete('/api/aufgaben/:id', authenticateToken, isAdmin, async (req, res) => {
    try {
        const pool = await poolPromise;
        await pool.request().input('id', sql.Int, req.params.id).query('DELETE FROM aufgaben WHERE id = @id');
        res.json({ message: "Gelöscht" });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// Protokoll & Rest
app.post('/api/aufgaben/erledigen', authenticateToken, async (req, res) => {
    try {
        const pool = await poolPromise;
        const transaction = new sql.Transaction(pool);
        await transaction.begin();
        const request = new sql.Request(transaction);
        await request.input('id', sql.Int, req.body.aufgabe_id).input('w', sql.Int, req.body.workload)
            .query('UPDATE aufgaben SET status = \'Erledigt\', workload = @w WHERE id = @id');
        await transaction.commit();
        res.json({ message: "Erledigt" });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

app.listen(3001, async () => {
    await initEmailService();
    console.log('Server läuft (MSSQL Modus)');
});