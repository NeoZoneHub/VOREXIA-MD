async function resolveRealJid(sock, jid, from, isGroup) {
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
    name: 'unblock',
    description: 'Débloque un contact',
    usage: '.unblock @user | .unblock (en répondant)',
    category: 'Général'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        const ctx = messages.message?.extendedTextMessage?.contextInfo;
        const mentioned = ctx?.mentionedJid || [];
        const quotedParticipant = ctx?.participant;

        let targetJid = null;

        if (mentioned.length > 0) {
            targetJid = mentioned[0];
        } else if (quotedParticipant) {
            targetJid = quotedParticipant;
        } else if (!isGroup) {
            targetJid = from;
        }

        if (!targetJid) {
            await sock.sendMessage(from, { 
                text: `╔═════════════════════════════╗
   🔓 *DÉBLOQUER UN CONTACT*
╚═════════════════════════════╝

📌 *Utilisation:*
*.unblock @user* → Débloquer un contact
*.unblock* (en répondant) → Débloquer l'auteur du message

💡 Vous pouvez aussi utiliser la commande en privé pour débloquer le contact actuel.` 
            });
            return;
        }

        await sock.sendMessage(from, { text: '⏳ Déblocage en cours...' });

        const realTargetJid = await resolveRealJid(sock, targetJid, from, isGroup);

        if (!realTargetJid || realTargetJid.endsWith('@g.us') || realTargetJid === 'status@broadcast') {
            await sock.sendMessage(from, { text: '❌ Impossible de débloquer ce type de contact.' });
            return;
        }

        try {
            await sock.updateBlockStatus(realTargetJid, 'unblock');
            
            await sock.sendMessage(from, { 
                text: `✅ *Contact débloqué avec succès !*\n\n👤 Contact: @${realTargetJid.split('@')[0]}`,
                mentions: [realTargetJid]
            });
        } catch (unblockErr) {
            console.error('Erreur unblock:', unblockErr.message);
            await sock.sendMessage(from, { text: `❌ Impossible de débloquer. Erreur: ${unblockErr.message}` });
        }

    } catch (error) {
        console.error('Erreur unblock:', error);
        await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
    }
}