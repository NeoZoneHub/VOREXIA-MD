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
    name: 'welcome',
    description: 'Configure le message de bienvenue pour les nouveaux membres',
    usage: '.welcome on | .welcome off | .welcome set <message> | .welcome status',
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
            await sock.sendMessage(from, { text: '❌ Seuls les admins peuvent configurer le message de bienvenue.' });
            return;
        }

        const action = args[0]?.toLowerCase();
        const data = loadWelcome();

        if (action === 'on') {
            if (!data[from]) data[from] = {};
            data[from].enabled = true;
            saveWelcome(data);
            await sock.sendMessage(from, { text: '✅ *Message de bienvenue activé*' });
        } else if (action === 'off') {
            if (!data[from]) data[from] = {};
            data[from].enabled = false;
            saveWelcome(data);
            await sock.sendMessage(from, { text: '❌ *Message de bienvenue désactivé*' });
        } else if (action === 'set') {
            const customMsg = args.slice(1).join(' ');
            if (!customMsg) {
                await sock.sendMessage(from, {
                    text: '❌ Utilisation: *.welcome set <message>*\n\nVariables disponibles:\n{user} → mention du membre\n{group} → nom du groupe\n{count} → nombre de membres\n\nExemple: .welcome set Bienvenue {user} dans {group} ! Nous sommes {count}.'
                });
                return;
            }
            if (!data[from]) data[from] = {};
            data[from].message = customMsg;
            saveWelcome(data);
            await sock.sendMessage(from, { text: '✅ *Message personnalisé enregistré*' });
        } else if (action === 'status') {
            const cfg = data[from] || {};
            const status = cfg.enabled ? '✅ Activé' : '❌ Désactivé';
            const msg = cfg.message || 'Message par défaut';
            await sock.sendMessage(from, {
                text: `╔═════════════════════════════╗
   👋 *BIENVENUE - CONFIG*
╚═════════════════════════════╝

📊 *Statut:* ${status}
📝 *Message:* ${msg}

💡 Commandes:
.welcome on
.welcome off
.welcome set <message>
.welcome status`
            });
        } else {
            await sock.sendMessage(from, {
                text: `╔═════════════════════════════╗
   👋 *COMMANDE WELCOME*
╚═════════════════════════════╝

*.welcome on* → Active
*.welcome off* → Désactive
*.welcome set <msg>* → Personnalise
*.welcome status* → Voir la config

📌 *Variables:*
{user} → mention du membre
{group} → nom du groupe
{count} → nombre de membres`
            });
        }
    } catch (error) {
        console.error('Erreur welcome:', error);
        await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
    }
}

export function getWelcomeConfig(groupJid) {
    const data = loadWelcome();
    return data[groupJid] || { enabled: false, message: null };
}

export function buildWelcomeMessage(cfg, userJid, groupName, memberCount) {
    const defaultMsg = `╔═════════════════════════════╗
   👋 *BIENVENUE*
╚═════════════════════════════╝

🎉 Salut {user} !
Bienvenue dans *{group}*

📊 Tu es le membre n°{count}
💜 Créé par DIGITAL CREW 243
> NEXORA MD | YOUR DIGITAL ASSISTANT`;

    const template = cfg.message || defaultMsg;
    return template
        .replace(/{user}/g, `@${userJid.split('@')[0]}`)
        .replace(/{group}/g, groupName)
        .replace(/{count}/g, String(memberCount));
}