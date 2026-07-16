const nodemailer = require('nodemailer');

// Wir speichern den Transporter in einer Variable (Caching)
let transporter = null;

// Hilfsfunktion zum Laden oder Erstellen des Transporters
const getTransporter = async () => {
    // Wenn der Transporter schon existiert, gib ihn zurück (wiederverwenden)
    if (transporter) return transporter;

    // Wenn nicht, erstelle ihn einmalig
    const testAccount = await nodemailer.createTestAccount();
    transporter = nodemailer.createTransport({
        host: "smtp.ethereal.email",
        port: 587,
        secure: false,
        auth: {
            user: testAccount.user,
            pass: testAccount.pass,
        },
    });
    console.log("E-Mail Transporter für Ethereal wurde erfolgreich initialisiert.");
    return transporter;
};

const sendEmail = async (toEmail, name, subject, text) => {
    try {
        // Transporter holen
        const transport = await getTransporter();

        // E-Mail versenden
        const info = await transport.sendMail({
            from: '"Taskmanager" <noreply@taskmanager.de>',
            to: toEmail,
            subject: subject,
            text: `Hallo ${name},\n\n${text}` 
        });

        console.log("--- E-Mail gesendet ---");
        console.log("Empfänger:", toEmail);
        console.log("Vorschau-URL:", nodemailer.getTestMessageUrl(info));
        
    } catch (err) {
        console.error("Fehler beim E-Mail-Versand:", err);
    }
};

module.exports = { sendEmail };