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
    name: 'block',
    description: 'Bloque un contact',
    usage: '.block @user | .block (en répondant)',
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
   🚫 *BLOQUER UN CONTACT*
╚═════════════════════════════╝

📌 *Utilisation:*
*.block @user* → Bloquer un contact
*.block* (en répondant) → Bloquer l'auteur du message

💡 Vous pouvez aussi utiliser la commande en privé pour bloquer le contact actuel.` 
            });
            return;
        }

        await sock.sendMessage(from, { text: '⏳ Blocage en cours...' });

        const realTargetJid = await resolveRealJid(sock, targetJid, from, isGroup);

        if (!realTargetJid || realTargetJid.endsWith('@g.us') || realTargetJid === 'status@broadcast') {
            await sock.sendMessage(from, { text: '❌ Impossible de bloquer ce type de contact.' });
            return;
        }

        const botJid = sock.user.id.split(':')[0] + '@s.whatsapp.net';
        if (realTargetJid === botJid) {
            await sock.sendMessage(from, { text: '❌ Vous ne pouvez pas bloquer le bot.' });
            return;
        }

        try {
            await sock.updateBlockStatus(realTargetJid, 'block');
            
            await sock.sendMessage(from, { 
                text: `✅ *Contact bloqué avec succès !*\n\n👤 Contact: @${realTargetJid.split('@')[0]}`,
                mentions: [realTargetJid]
            });
        } catch (blockErr) {
            console.error('Erreur block:', blockErr.message);
            await sock.sendMessage(from, { text: `❌ Impossible de bloquer. Erreur: ${blockErr.message}` });
        }

    } catch (error) {
        console.error('Erreur block:', error);
        await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
    }
}