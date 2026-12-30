import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const configFile = path.join(__dirname, '..', 'data', 'antibot-config.json');

function loadConfig() {
    try {
        return JSON.parse(fs.readFileSync(configFile, 'utf8'));
    } catch {
        return {};
    }
}

function saveConfig(data) {
    fs.writeFileSync(configFile, JSON.stringify(data, null, 2));
}

export const meta = {
    name: 'antibot',
    description: 'Active ou désactive la suppression automatique des messages de bots dans un groupe',
    usage: '.antibot on | .antibot off | .antibot status',
    category: 'Groupe'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        if (!isGroup) {
            await sock.sendMessage(from, { text: '❌ Commande réservée aux groupes.' });
            return;
        }

        const metadata = await sock.groupMetadata(from);
        const senderParticipant = metadata.participants.find(p =>
            p.id === sender || p.jid === sender || p.lid === sender
        );
        const isAdmin = senderParticipant?.admin === 'admin' || senderParticipant?.admin === 'superadmin';

        if (!isAdmin) {
            await sock.sendMessage(from, { text: '❌ Seuls les administrateurs peuvent utiliser cette commande.' });
            return;
        }

        const action = args[0]?.toLowerCase();
        const config = loadConfig();
        if (!config[from]) config[from] = { enabled: false };

        if (action === 'on') {
            config[from].enabled = true;
            saveConfig(config);
            await sock.sendMessage(from, { 
                text: '✅ *Anti-bot activé*\n\nTous les messages ressemblant à des commandes de bots seront supprimés automatiquement.' 
            });
        } else if (action === 'off') {
            config[from].enabled = false;
            saveConfig(config);
            await sock.sendMessage(from, { 
                text: '❌ *Anti-bot désactivé*' 
            });
        } else if (action === 'status') {
            const status = config[from].enabled ? '✅ Activé' : '❌ Désactivé';
            await sock.sendMessage(from, { 
                text: `🤖 *Anti-bot:* ${status}` 
            });
        } else {
            await sock.sendMessage(from, { 
                text: '🤖 *Anti-bot*\n\nUtilisation:\n*.antibot on* → Activer\n*.antibot off* → Désactiver\n*.antibot status* → Voir l\'état' 
            });
        }
    } catch (error) {
        console.error('Erreur antibot:', error);
        await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
    }
}