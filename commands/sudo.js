import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const sudoFile = path.join(__dirname, '..', 'data', 'sudo.json');
const OWNER_NUMBER = '243833389567';

if (!fs.existsSync(sudoFile)) fs.writeFileSync(sudoFile, JSON.stringify({ sudoers: {} }, null, 2));
function loadSudo() { try { return JSON.parse(fs.readFileSync(sudoFile, 'utf8')); } catch { return { sudoers: {} }; } }
function saveSudo(data) { fs.writeFileSync(sudoFile, JSON.stringify(data, null, 2)); }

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
    name: 'sudo',
    description: 'Gère les super-utilisateurs',
    usage: '.sudo add @user | .sudo del @user | .sudo list | .sudo allow @user <cmd> | .sudo deny @user <cmd>',
    category: 'Général'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        const directSenderNumber = sender.split('@')[0].split(':')[0];
        let senderNumber = directSenderNumber;

        if (senderNumber !== OWNER_NUMBER) {
            senderNumber = await resolveRealNumber(sock, sender, from, isGroup);
        }
        
        if (senderNumber !== OWNER_NUMBER) {
            return await sock.sendMessage(from, { text: '❌ Réservé au propriétaire principal.' });
        }

        const action = args[0]?.toLowerCase();
        const data = loadSudo();
        const mentioned = messages.message?.extendedTextMessage?.contextInfo?.mentionedJid || [];
        const quotedParticipant = messages.message?.extendedTextMessage?.contextInfo?.participant;
        
        if (action === 'list') {
            const entries = Object.entries(data.sudoers);
            if (entries.length === 0) return await sock.sendMessage(from, { text: '📭 Aucun sudoer.' });
            let list = '👑 *SUDOERS*\n\n';
            entries.forEach(([num, info]) => {
                list += `👤 @${num}\n✅ Autorisées: ${info.allowed.length > 0 ? info.allowed.join(', ') : 'Toutes'}\n❌ Interdites: ${info.denied.length > 0 ? info.denied.join(', ') : 'Aucune'}\n\n`;
            });
            await sock.sendMessage(from, { text: list, mentions: entries.map(e => `${e[0]}@s.whatsapp.net`) });
            return;
        }

        let targetJid = mentioned.length > 0 ? mentioned[0] : quotedParticipant;
        
        if (!targetJid && action !== 'list') {
            return await sock.sendMessage(from, { text: '❌ Mentionnez un utilisateur ou répondez à son message.' });
        }

        const directTargetNumber = targetJid?.split('@')[0].split(':')[0];
        let targetNumber = directTargetNumber;

        if (targetNumber !== OWNER_NUMBER && targetJid) {
            targetNumber = await resolveRealNumber(sock, targetJid, from, isGroup);
        }

        if (targetNumber === OWNER_NUMBER) {
            return await sock.sendMessage(from, { text: '❌ Impossible de modifier le propriétaire.' });
        }

        if (action === 'add') {
            if (!data.sudoers[targetNumber]) {
                data.sudoers[targetNumber] = { allowed: [], denied: [] };
                saveSudo(data);
                await sock.sendMessage(from, { text: `✅ @${targetNumber} est maintenant sudoer.`, mentions: [`${targetNumber}@s.whatsapp.net`] });
            } else {
                await sock.sendMessage(from, { text: `⚠️ @${targetNumber} est déjà sudoer.`, mentions: [`${targetNumber}@s.whatsapp.net`] });
            }
        } else if (action === 'del') {
            if (data.sudoers[targetNumber]) {
                delete data.sudoers[targetNumber];
                saveSudo(data);
                await sock.sendMessage(from, { text: `✅ @${targetNumber} n'est plus sudoer.`, mentions: [`${targetNumber}@s.whatsapp.net`] });
            } else {
                await sock.sendMessage(from, { text: `⚠️ @${targetNumber} n'est pas sudoer.`, mentions: [`${targetNumber}@s.whatsapp.net`] });
            }
        } else if (action === 'allow') {
            const cmd = args[2]?.toLowerCase();
            if (!cmd) return await sock.sendMessage(from, { text: '❌ Utilisation: *.sudo allow @user <commande>*' });
            if (!data.sudoers[targetNumber]) data.sudoers[targetNumber] = { allowed: [], denied: [] };
            if (!data.sudoers[targetNumber].allowed.includes(cmd)) data.sudoers[targetNumber].allowed.push(cmd);
            data.sudoers[targetNumber].denied = data.sudoers[targetNumber].denied.filter(c => c !== cmd);
            saveSudo(data);
            await sock.sendMessage(from, { text: `✅ Commande *.${cmd}* autorisée pour @${targetNumber}.`, mentions: [`${targetNumber}@s.whatsapp.net`] });
        } else if (action === 'deny') {
            const cmd = args[2]?.toLowerCase();
            if (!cmd) return await sock.sendMessage(from, { text: '❌ Utilisation: *.sudo deny @user <commande>*' });
            if (!data.sudoers[targetNumber]) data.sudoers[targetNumber] = { allowed: [], denied: [] };
            if (!data.sudoers[targetNumber].denied.includes(cmd)) data.sudoers[targetNumber].denied.push(cmd);
            data.sudoers[targetNumber].allowed = data.sudoers[targetNumber].allowed.filter(c => c !== cmd);
            saveSudo(data);
            await sock.sendMessage(from, { text: `✅ Commande *.${cmd}* interdite pour @${targetNumber}.`, mentions: [`${targetNumber}@s.whatsapp.net`] });
        } else {
            await sock.sendMessage(from, { text: `👑 *COMMANDES SUDO*\n\n.sudo add @user (ou répondre au message)\n.sudo del @user\n.sudo list\n.sudo allow @user <cmd>\n.sudo deny @user <cmd>` });
        }
    } catch (error) { 
        await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` }); 
    }
}