import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { downloadMediaMessage } from '@whiskeysockets/baileys';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const statusConfigFile = path.join(__dirname, '..', 'data', 'status-config.json');
const statusReactConfigFile = path.join(__dirname, '..', 'data', 'status-react-config.json');
const OWNER_NUMBER = '243833389567';

function loadStatusConfig() {
    try {
        return JSON.parse(fs.readFileSync(statusConfigFile, 'utf8'));
    } catch {
        return { enabled: false };
    }
}

function loadStatusReactConfig() {
    try {
        return JSON.parse(fs.readFileSync(statusReactConfigFile, 'utf8'));
    } catch {
        return { enabled: false, emoji: '❤️' };
    }
}

export default async function(context) {
    try {
        const { sock, messages, from } = context;

        if (from !== 'status@broadcast') return false;
        if (!messages.message) return false;

        const statusConfig = loadStatusConfig();
        const reactConfig = loadStatusReactConfig();

        const senderJid = messages.key.participant || messages.key.remoteJid;
        const senderNumber = senderJid.split('@')[0].split(':')[0];

        if (senderNumber === OWNER_NUMBER) return false;

        if (statusConfig.enabled) {
            try {
                const messageType = Object.keys(messages.message)[0];
                let statusContent = '';

                if (messageType === 'imageMessage') {
                    const buffer = await downloadMediaMessage(
                        messages,
                        'buffer',
                        { logger: console },
                        { logger: console, reuploadRequest: sock.updateMediaMessage }
                    );
                    const caption = messages.message.imageMessage?.caption || '';
                    await sock.sendMessage(OWNER_NUMBER + '@s.whatsapp.net', {
                        image: buffer,
                        caption: `📸 *Statut de @${senderNumber}*\n\n${caption}`
                    });
                } else if (messageType === 'videoMessage') {
                    const buffer = await downloadMediaMessage(
                        messages,
                        'buffer',
                        { logger: console },
                        { logger: console, reuploadRequest: sock.updateMediaMessage }
                    );
                    const caption = messages.message.videoMessage?.caption || '';
                    await sock.sendMessage(OWNER_NUMBER + '@s.whatsapp.net', {
                        video: buffer,
                        caption: `🎥 *Statut de @${senderNumber}*\n\n${caption}`
                    });
                } else if (messageType === 'conversation') {
                    statusContent = messages.message.conversation;
                    await sock.sendMessage(OWNER_NUMBER + '@s.whatsapp.net', {
                        text: `📝 *Statut de @${senderNumber}*\n\n${statusContent}`
                    });
                } else if (messageType === 'extendedTextMessage') {
                    statusContent = messages.message.extendedTextMessage?.text || '';
                    await sock.sendMessage(OWNER_NUMBER + '@s.whatsapp.net', {
                        text: `📝 *Statut de @${senderNumber}*\n\n${statusContent}`
                    });
                }
            } catch (e) {
                console.error('Erreur envoi statut au propriétaire:', e.message);
            }
        }

        if (reactConfig.enabled) {
            try {
                await sock.sendMessage('status@broadcast', {
                    react: {
                        text: reactConfig.emoji,
                        key: messages.key
                    }
                }, {
                    statusJidList: [senderJid]
                });
            } catch (e) {
                console.error('Erreur réaction statut:', e.message);
            }
        }

        return true;
    } catch (e) {
        console.error('Erreur hook statusHandler:', e.message);
        return false;
    }
}