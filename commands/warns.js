import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const warnsFile = path.join(__dirname, '..', 'data', 'warns.json');

if (!fs.existsSync(warnsFile)) {
    fs.writeFileSync(warnsFile, JSON.stringify({}, null, 2));
}

function loadWarns() {
    try {
        return JSON.parse(fs.readFileSync(warnsFile, 'utf8'));
    } catch {
        return {};
    }
}

function saveWarns(data) {
    fs.writeFileSync(warnsFile, JSON.stringify(data, null, 2));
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
    return target;
}

export const meta = {
    name: 'warns',
    description: 'Avertit un membre du groupe (3 warns = kick automatique)',
    usage: '.warns @user [raison] | .warns (en répondant) [raison] | .warns reset @user | .warns list',
    category: 'Groupe'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        if (!isGroup) {
            await sock.sendMessage(from, { text: '❌ Commande réservée aux groupes.' });
            return;
        }

        const ctx = messages.message?.extendedTextMessage?.contextInfo;
        const mentioned = ctx?.mentionedJid || [];
        const quotedParticipant = ctx?.participant;
        
        const realSenderJid = await resolveRealNumber(sock, sender, from, isGroup);

        const metadata = await sock.groupMetadata(from);
        const senderParticipant = metadata.participants.find(p =>
            p.id === sender || p.jid === sender || p.lid === sender
        );
        const isAdmin = senderParticipant?.admin === 'admin' || senderParticipant?.admin === 'superadmin';

        if (args[0]?.toLowerCase() === 'list') {
            const warns = loadWarns();
            const groupWarns = warns[from] || {};
            const entries = Object.entries(groupWarns);
            if (entries.length === 0) {
                await sock.sendMessage(from, { text: '📭 Aucun avertissement dans ce groupe.' });
                return;
            }
            let list = '╔══════════════════════════╗\n   ⚠️ *AVERTISSEMENTS*\n╚══════════════════════════╝\n\n';
            entries.forEach(([jid, data], i) => {
                list += `${i + 1}. @${jid.split('@')[0]}\n   📊 Warns: ${data.count}/3\n`;
                if (data.reasons && data.reasons.length > 0) {
                    list += `   📝 Raisons: ${data.reasons.join(', ')}\n`;
                }
                list += '\n';
            });
            await sock.sendMessage(from, {
                text: list,
                mentions: entries.map(([jid]) => jid)
            });
            return;
        }

        if (args[0]?.toLowerCase() === 'reset') {
            if (!isAdmin) {
                await sock.sendMessage(from, { text: '❌ Seuls les admins peuvent réinitialiser les warns.' });
                return;
            }
            
            let targetsToReset = [];
            if (mentioned.length > 0) targetsToReset = mentioned;
            else if (quotedParticipant) targetsToReset = [quotedParticipant];

            if (targetsToReset.length === 0) {
                await sock.sendMessage(from, { text: '❌ Mentionnez un utilisateur ou répondez à son message.' });
                return;
            }

            const warns = loadWarns();
            if (!warns[from]) warns[from] = {};
            
            for (const jid of targetsToReset) {
                const realJid = await resolveRealNumber(sock, jid, from, isGroup);
                delete warns[from][realJid];
            }
            saveWarns(warns);
            await sock.sendMessage(from, {
                text: `✅ Warns réinitialisés pour ${targetsToReset.length} membre(s).`,
                mentions: targetsToReset
            });
            return;
        }

        if (!isAdmin) {
            await sock.sendMessage(from, { text: '❌ Seuls les admins peuvent avertir des membres.' });
            return;
        }

        let targetJid = null;
        let reasonArgs = [];

        if (mentioned.length > 0) {
            targetJid = mentioned[0];
            reasonArgs = args.filter(a => !a.startsWith('@'));
        } else if (quotedParticipant) {
            targetJid = quotedParticipant;
            reasonArgs = args;
        }

        if (!targetJid) {
            await sock.sendMessage(from, { text: '❌ Mentionnez un utilisateur (@) ou répondez à son message.\n\nUsage: *.warns @user [raison]*' });
            return;
        }

        const realTargetJid = await resolveRealNumber(sock, targetJid, from, isGroup);
        const reason = reasonArgs.join(' ') || 'Aucune raison spécifiée';

        if (realTargetJid === realSenderJid) {
            await sock.sendMessage(from, { text: '❌ Vous ne pouvez pas vous avertir vous-même.' });
            return;
        }

        const targetParticipant = metadata.participants.find(p =>
            p.id === targetJid || p.jid === targetJid || p.lid === targetJid
        );
        
        if (targetParticipant?.admin) {
            await sock.sendMessage(from, { text: '❌ Impossible d\'avertir un administrateur.' });
            return;
        }

        const warns = loadWarns();
        if (!warns[from]) warns[from] = {};
        if (!warns[from][realTargetJid]) {
            warns[from][realTargetJid] = { count: 0, reasons: [] };
        }

        warns[from][realTargetJid].count += 1;
        warns[from][realTargetJid].reasons.push(reason);
        const count = warns[from][realTargetJid].count;
        saveWarns(warns);

        if (count >= 3) {
            try {
                await sock.sendMessage(from, {
                    text: `╔══════════════════════════╗
   ⚠️ *3ÈME AVERTISSEMENT*
╚══════════════════════════╝

👤 Membre: @${realTargetJid.split('@')[0]}
📊 Warns: 3/3
📝 Raison: ${reason}

🚪 Le membre va être exclu du groupe.`,
                    mentions: [realTargetJid]
                });
                await sock.groupParticipantsUpdate(from, [realTargetJid], 'remove');
                delete warns[from][realTargetJid];
                saveWarns(warns);
            } catch (kickErr) {
                console.error('Erreur kick:', kickErr.message);
                await sock.sendMessage(from, { text: `❌ Impossible de kick: ${kickErr.message}` });
            }
        } else {
            await sock.sendMessage(from, {
                text: `╔════════════════════════╗
   ⚠️ *AVERTISSEMENT*
╚════════════════════════╝

👤 Membre: @${realTargetJid.split('@')[0]}
📊 Warns: ${count}/3
📝 Raison: ${reason}

${count === 2 ? '⚠️ Dernier avertissement avant exclusion !' : '💡 Prochain avertissement = exclusion.'}`,
                mentions: [realTargetJid]
            });
        }

    } catch (error) {
        console.error('Erreur warns:', error);
        await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
    }
}