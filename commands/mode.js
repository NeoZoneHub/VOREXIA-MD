import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { checkSender } from '../lib/owner.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const configFile = path.join(__dirname, '..', 'data', 'bot-config.json');

function loadConfig() {
    try {
        return JSON.parse(fs.readFileSync(configFile, 'utf8'));
    } catch {
        return { mode: 'public', prefix: '.' };
    }
}

function saveConfig(data) {
    fs.writeFileSync(configFile, JSON.stringify(data, null, 2));
}

function getPrefix() {
    try {
        return JSON.parse(fs.readFileSync(configFile, 'utf8')).prefix || '.';
    } catch {
        return '.';
    }
}

export const meta = {
    name: 'mode',
    description: 'Change le mode du bot (public/privé)',
    usage: '.mode public | .mode privé',
    category: 'Général'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        const { isOwner, isSudoer } = await checkSender(sock, sender, from, isGroup);

        if (!isOwner && !isSudoer) {
            await sock.sendMessage(from, { text: '❌ Commande réservée au propriétaire ou aux sudoers.' });
            return;
        }

        const prefix = getPrefix();
        const action = args[0]?.toLowerCase();
        const config = loadConfig();

        if (action === 'public') {
            config.mode = 'public';
            saveConfig(config);
            await sock.sendMessage(from, { 
                text: '🌐 *Mode PUBLIC activé*\n\nLe bot répondra à tout le monde (privé et groupes).' 
            });
        } else if (action === 'private' || action === 'privé') {
            config.mode = 'private';
            saveConfig(config);
            await sock.sendMessage(from, { 
                text: '🔒 *Mode PRIVÉ activé*\n\nSeul le propriétaire et les sudoers peuvent utiliser le bot.' 
            });
        } else {
            await sock.sendMessage(from, { 
                text: `⚙️ *Mode actuel:* ${config.mode === 'public' ? '🌐 Public' : '🔒 Privé'}\n\nUtilisation: *${prefix}mode public* | *${prefix}mode privé*`
            });
        }
    } catch (error) {
        console.error('Erreur mode:', error);
        await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
    }
}