import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const configFile = path.join(__dirname, '..', 'data', 'bot-config.json');
const sudoFile = path.join(__dirname, '..', 'data', 'sudo.json');

const OWNER_NUMBER = '243833389567';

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

function loadSudo() {
    try {
        return JSON.parse(fs.readFileSync(sudoFile, 'utf8'));
    } catch {
        return { sudoers: {} };
    }
}

async function resolveRealNumber(sock, jid, from, isGroup) {
    let target = jid;
    if (isGroup) {
        try {
            const metadata = await sock.groupMetadata(from);
            const participant = metadata.participants.find(p => p.id === target || p.lid === target || p.jid === target);
            if (participant) {
                if (participant.jid) target = participant.jid;
                else if (participant.id && !participant.id.endsWith('@lid')) target = participant.id;
            }
        } catch (e) {}
    }
    if (target.endsWith('@lid')) {
        try {
            const onWa = await sock.onWhatsApp(target);
            if (onWa && onWa.length > 0 && onWa[0].jid) target = onWa[0].jid;
        } catch (e) {}
    }
    return target.split('@')[0].split(':')[0];
}

export const meta = {
    name: 'setprefix',
    description: 'Change le préfixe des commandes du bot',
    usage: '.setprefix <nouveau_prefix>',
    category: 'Général'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        const senderNumber = await resolveRealNumber(sock, sender, from, isGroup);
        const sudoData = loadSudo();
        const isSudoer = !!sudoData.sudoers[senderNumber];
        const isOwner = senderNumber === OWNER_NUMBER;

        if (!isOwner && !isSudoer) {
            await sock.sendMessage(from, { text: '❌ Commande réservée au propriétaire ou aux sudoers.' });
            return;
        }

        const config = loadConfig();
        const currentPrefix = config.prefix || '.';
        const newPrefix = args[0];

        if (!newPrefix) {
            await sock.sendMessage(from, { 
                text: `⚙️ *Préfixe actuel:* \`${currentPrefix}\`\n\nUtilisation: *${currentPrefix}setprefix <nouveau_prefix>*\n💡 Exemple: ${currentPrefix}setprefix !`
            });
            return;
        }

        if (newPrefix.length > 3) {
            await sock.sendMessage(from, { text: '❌ Le préfixe ne doit pas dépasser 3 caractères.' });
            return;
        }

        config.prefix = newPrefix;
        saveConfig(config);

        await sock.sendMessage(from, { 
            text: `✅ *Préfixe modifié !*\n\nNouveau préfixe: \`${newPrefix}\`\n💡 Exemple: ${newPrefix}menu` 
        });
    } catch (error) {
        console.error('Erreur setprefix:', error);
        await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
    }
}