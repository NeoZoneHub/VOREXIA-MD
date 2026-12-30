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

function looksLikeBot(text) {
    if (!text) return false;
    const patterns = [
        /^\.\w+/,
        /^[!/#]\w+/,
        /bot\s*detected/i,
        /auto.?reply/i,
        /welcome to/i,
        /thank you for/i,
        /i am a bot/i,
        /je suis un bot/i
    ];
    return patterns.some(p => p.test(text));
}

export default async function(context) {
    try {
        const { sock, from, sender, isGroup, isOwner, isSudoer, body, messages } = context;

        if (!isGroup) return false;
        if (isOwner || isSudoer) return false;

        const config = loadConfig();
        if (!config[from] || !config[from].enabled) return false;

        if (!looksLikeBot(body)) return false;

        try {
            const metadata = await sock.groupMetadata(from);
            const participant = metadata.participants.find(p =>
                p.id === sender || p.jid === sender || p.lid === sender
            );
            const isAdmin = participant?.admin === 'admin' || participant?.admin === 'superadmin';
            if (isAdmin) return false;

            await sock.sendMessage(from, { delete: messages.key });
            await sock.sendMessage(from, {
                text: `🤖 @${sender.split('@')[0]}, les bots ne sont pas autorisés dans ce groupe.`,
                mentions: [sender]
            });
        } catch (e) {
            console.error('Erreur suppression bot:', e.message);
        }

        return true;
    } catch (e) {
        console.error('Erreur hook antibot:', e.message);
        return false;
    }
}