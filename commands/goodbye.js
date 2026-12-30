import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const welcomeFile = path.join(__dirname, '..', 'data', 'welcome.json');

if (!fs.existsSync(welcomeFile)) {
    fs.writeFileSync(welcomeFile, JSON.stringify({}, null, 2));
}

function loadWelcome() {
    try {
        return JSON.parse(fs.readFileSync(welcomeFile, 'utf8'));
    } catch {
        return {};
    }
}

function saveWelcome(data) {
    fs.writeFileSync(welcomeFile, JSON.stringify(data, null, 2));
}

export const meta = {
    name: 'goodbye',
    description: 'Configure le message d\'adieu pour les membres qui quittent le groupe',
    usage: '.goodbye on | .goodbye off | .goodbye set <message> | .goodbye status',
    category: 'Groupe'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        if (!isGroup) {
            await sock.sendMessage(from, { text: '❌ Commande réservée aux groupes.' });
            return;
        }

        const metadata = await sock.groupMetadata(from);
        const participant = metadata.participants.find(p =>
            p.id === sender || p.jid === sender || p.lid === sender
        );
        const isAdmin = participant?.admin === 'admin' || participant?.admin === 'superadmin';

        if (!isAdmin) {
            await sock.sendMessage(from, { text: '❌ Seuls les admins peuvent configurer le message d\'adieu.' });
            return;
        }

        const action = args[0]?.toLowerCase();
        const data = loadWelcome();

        if (action === 'on') {
            if (!data[from]) data[from] = {};
            data[from].goodbyeEnabled = true;
            saveWelcome(data);
            await sock.sendMessage(from, { text: '✅ *Message d\'adieu activé*' });
        } else if (action === 'off') {
            if (!data[from]) data[from] = {};
            data[from].goodbyeEnabled = false;
            saveWelcome(data);
            await sock.sendMessage(from, { text: '❌ *Message d\'adieu désactivé*' });
        } else if (action === 'set') {
            const customMsg = args.slice(1).join(' ');
            if (!customMsg) {
                await sock.sendMessage(from, {
                    text: '❌ Utilisation: *.goodbye set <message>*\n\nVariables disponibles:\n{user} → mention du membre\n{group} → nom du groupe\n\nExemple: .goodbye set 👋 Au revoir {user} de {group} !'
                });
                return;
            }
            if (!data[from]) data[from] = {};
            data[from].goodbyeMessage = customMsg;
            saveWelcome(data);
            await sock.sendMessage(from, { text: '✅ *Message d\'adieu personnalisé enregistré*' });
        } else if (action === 'status') {
            const cfg = data[from] || {};
            const status = cfg.goodbyeEnabled ? '✅ Activé' : '❌ Désactivé';
            const msg = cfg.goodbyeMessage || 'Message par défaut';
            await sock.sendMessage(from, {
                text: `╔═════════════════════════════╗
   👋 *ADIEU - CONFIG*
╚═════════════════════════════╝

📊 *Statut:* ${status}
📝 *Message:* ${msg}

💡 Commandes:
.goodbye on
.goodbye off
.goodbye set <message>
.goodbye status`
            });
        } else {
            await sock.sendMessage(from, {
                text: `╔═════════════════════════════╗
   👋 *COMMANDE GOODBYE*
╚═════════════════════════════╝

*.goodbye on* → Active
*.goodbye off* → Désactive
*.goodbye set <msg>* → Personnalise
*.goodbye status* → Voir la config

📌 *Variables:*
{user} → mention du membre
{group} → nom du groupe`
            });
        }
    } catch (error) {
        console.error('Erreur goodbye:', error);
        await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
    }
}