import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const configFile = path.join(__dirname, '..', 'data', 'status-config.json');

function loadConfig() {
    try {
        return JSON.parse(fs.readFileSync(configFile, 'utf8'));
    } catch {
        return { enabled: false };
    }
}

function saveConfig(data) {
    fs.writeFileSync(configFile, JSON.stringify(data, null, 2));
}

export const meta = {
    name: 'status',
    description: 'Active ou désactive la récupération automatique des statuts en privé',
    usage: '.status on | .status off',
    category: 'Général'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        const action = args[0]?.toLowerCase();
        const config = loadConfig();

        if (action === 'on') {
            config.enabled = true;
            saveConfig(config);
            await sock.sendMessage(from, { 
                text: '✅ *Récupération des statuts activée*\n\nTous les nouveaux statuts de vos contacts vous seront envoyés en message privé.' 
            });
        } else if (action === 'off') {
            config.enabled = false;
            saveConfig(config);
            await sock.sendMessage(from, { 
                text: '❌ *Récupération des statuts désactivée*' 
            });
        } else {
            const status = config.enabled ? '✅ Activée' : '❌ Désactivée';
            await sock.sendMessage(from, { 
                text: `📸 *Récupération des statuts:* ${status}\n\nUtilisation: *.status on* | *.status off*` 
            });
        }
    } catch (error) {
        console.error('Erreur status:', error);
        await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
    }
}