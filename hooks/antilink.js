import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const configFile = path.join(__dirname, '..', 'data', 'antilink-config.json');
const allowFile = path.join(__dirname, '..', 'data', 'antilink-allow.json');

function loadConfig() {
    try {
        return JSON.parse(fs.readFileSync(configFile, 'utf8'));
    } catch {
        return {};
    }
}

function loadAllow() {
    try {
        return JSON.parse(fs.readFileSync(allowFile, 'utf8'));
    } catch {
        return {};
    }
}

function saveAllow(data) {
    fs.writeFileSync(allowFile, JSON.stringify(data, null, 2));
}

function containsLink(text) {
    const linkRegex = /(https?:\/\/[^\s]+)|(www\.[^\s]+)|([a-zA-Z0-9-]+\.(com|net|org|xyz|link|me|io|gg|tv|co|info|club|site|online|shop|app)[^\s]*)/gi;
    return linkRegex.test(text);
}

export default async function(context) {
    try {
        const { sock, from, sender, isGroup, isOwner, isSudoer, body, messages } = context;

        if (!isGroup) return false;
        if (isOwner || isSudoer) return false;

        const config = loadConfig();
        if (!config[from] || !config[from].enabled) return false;

        if (!containsLink(body)) return false;

        const allowData = loadAllow();
        const groupAllow = allowData[from] || {};
        const userAllow = groupAllow[sender];

        if (userAllow) {
            if (Date.now() > userAllow.expiresAt) {
                delete groupAllow[sender];
                allowData[from] = groupAllow;
                saveAllow(allowData);
            } else if (userAllow.usedLinks < userAllow.maxLinks) {
                userAllow.usedLinks++;
                allowData[from] = groupAllow;
                saveAllow(allowData);
                return false;
            } else {
                try {
                    const metadata = await sock.groupMetadata(from);
                    const participant = metadata.participants.find(p =>
                        p.id === sender || p.jid === sender || p.lid === sender
                    );
                    const isAdmin = participant?.admin === 'admin' || participant?.admin === 'superadmin';
                    if (isAdmin) return false;

                    await sock.sendMessage(from, { delete: messages.key });
                    await sock.sendMessage(from, {
                        text: `🚫 @${sender.split('@')[0]}, vous avez atteint votre limite de ${userAllow.maxLinks} lien(s) autorisé(s).`,
                        mentions: [sender]
                    });
                } catch (e) {
                    console.error('Erreur suppression lien:', e.message);
                }
                return true;
            }
        }

        try {
            const metadata = await sock.groupMetadata(from);
            const participant = metadata.participants.find(p =>
                p.id === sender || p.jid === sender || p.lid === sender
            );
            const isAdmin = participant?.admin === 'admin' || participant?.admin === 'superadmin';
            if (isAdmin) return false;

            await sock.sendMessage(from, { delete: messages.key });
            await sock.sendMessage(from, {
                text: `🚫 @${sender.split('@')[0]}, les liens sont interdits dans ce groupe.`,
                mentions: [sender]
            });
        } catch (e) {
            console.error('Erreur suppression lien:', e.message);
        }

        return true;
    } catch (e) {
        console.error('Erreur hook antilink:', e.message);
        return false;
    }
}