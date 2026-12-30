import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const configFile = path.join(__dirname, '..', 'data', 'chreact-config.json');
const CHANNEL_JID = '120363422227312356@newsletter';

function loadConfig() {
    try {
        return JSON.parse(fs.readFileSync(configFile, 'utf8'));
    } catch {
        return { enabled: false, emoji: '❤️' };
    }
}

export default async function(context) {
    try {
        const { sock, messages, from } = context;

        if (from !== CHANNEL_JID) return false;
        if (!messages.message) return false;

        const config = loadConfig();
        if (!config.enabled) return false;

        const serverId = messages.key?.server_id;
        if (!serverId) return false;

        if (messages.key.fromMe) return false;

        try {
            await sock.newsletterReactMessage(CHANNEL_JID, serverId, config.emoji);
            console.log(`✅ Réaction ${config.emoji} envoyée au post ${serverId}`);
        } catch (e) {
            console.error('Erreur réaction chaîne:', e.message);
        }

        return false;
    } catch (e) {
        console.error('Erreur hook channelReact:', e.message);
        return false;
    }
}