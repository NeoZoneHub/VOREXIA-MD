import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const configFile = path.join(__dirname, '..', 'data', 'chreact-config.json');

function loadConfig() {
    try {
        return JSON.parse(fs.readFileSync(configFile, 'utf8'));
    } catch {
        return { enabled: false, emoji: '❤️' };
    }
}

function saveConfig(data) {
    fs.writeFileSync(configFile, JSON.stringify(data, null, 2));
}

export const meta = {
    name: 'chreact',
    description: 'Active ou désactive la réaction automatique aux posts de la chaîne',
    usage: '.chreact on | .chreact off | .chreact emoji <emoji>',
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
                text: `✅ *Réaction automatique aux posts de chaîne activée*\n\nChaque nouveau post recevra une réaction ${config.emoji}` 
            });
        } else if (action === 'off') {
            config.enabled = false;
            saveConfig(config);
            await sock.sendMessage(from, { 
                text: '❌ *Réaction automatique aux posts de chaîne désactivée*' 
            });
        } else if (action === 'emoji' && args[1]) {
            config.emoji = args[1];
            saveConfig(config);
            await sock.sendMessage(from, { 
                text: `✅ *Emoji de réaction modifié:* ${config.emoji}` 
            });
        } else {
            const status = config.enabled ? '✅ Activée' : '❌ Désactivée';
            await sock.sendMessage(from, { 
                text: `📢 *Réaction automatique chaîne:* ${status}\n😊 *Emoji:* ${config.emoji}\n\nUtilisation:\n*.chreact on* | *.chreact off*\n*.chreact emoji <emoji>*` 
            });
        }
    } catch (error) {
        console.error('Erreur chreact:', error);
        await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
    }
}