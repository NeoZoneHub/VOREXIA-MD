export const meta = {
    name: 'group',
    description: 'Gère les membres du groupe (add, kick, promote, demote)',
    usage: '.group add @user | .group kick @user | .group promote @user | .group demote @user',
    category: 'Groupe'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        if (!isGroup) {
            await sock.sendMessage(from, { text: '❌ Commande réservée aux groupes.' });
            return;
        }

        const metadata = await sock.groupMetadata(from);
        
        let realSenderJid = sender;
        let participant = metadata.participants.find(p => p.id === sender || p.lid === sender || p.jid === sender);
        
        if (participant) {
            if (participant.jid) realSenderJid = participant.jid;
            else if (participant.id && !participant.id.endsWith('@lid')) realSenderJid = participant.id;
        }

        if (realSenderJid.endsWith('@lid')) {
            try {
                const onWa = await sock.onWhatsApp(realSenderJid);
                if (onWa && onWa.length > 0 && onWa[0].jid) {
                    realSenderJid = onWa[0].jid;
                }
            } catch (e) {
                console.error('Erreur résolution onWhatsApp:', e.message);
            }
        }

        const isAdmin = participant && (participant.admin === 'admin' || participant.admin === 'superadmin');

        if (!isAdmin) {
            await sock.sendMessage(from, { text: '❌ Seuls les administrateurs du groupe peuvent utiliser cette commande.' });
            return;
        }

        const action = args[0]?.toLowerCase();
        const mentioned = messages.message?.extendedTextMessage?.contextInfo?.mentionedJid || [];
        const quotedParticipant = messages.message?.extendedTextMessage?.contextInfo?.participant;

        let targets = [];

        if (mentioned.length > 0) {
            for (const jid of mentioned) {
                const targetParticipant = metadata.participants.find(p => p.id === jid || p.lid === jid || p.jid === jid);
                if (targetParticipant) {
                    if (targetParticipant.jid) targets.push(targetParticipant.jid);
                    else if (targetParticipant.id && !targetParticipant.id.endsWith('@lid')) targets.push(targetParticipant.id);
                    else targets.push(jid);
                } else {
                    targets.push(jid);
                }
            }
        } else if (quotedParticipant) {
            const targetParticipant = metadata.participants.find(p => p.id === quotedParticipant || p.lid === quotedParticipant || p.jid === quotedParticipant);
            if (targetParticipant) {
                if (targetParticipant.jid) targets.push(targetParticipant.jid);
                else if (targetParticipant.id && !targetParticipant.id.endsWith('@lid')) targets.push(targetParticipant.id);
                else targets.push(quotedParticipant);
            } else {
                targets.push(quotedParticipant);
            }
        }

        if (!action || !['add', 'kick', 'promote', 'demote'].includes(action)) {
            await sock.sendMessage(from, {
                text: '❌ Utilisation:\n.group add @user\n.group kick @user\n.group promote @user\n.group demote @user'
            });
            return;
        }

        if (targets.length === 0) {
            await sock.sendMessage(from, { text: '❌ Mentionnez un utilisateur avec @ ou répondez à son message.' });
            return;
        }

        const actionMap = {
            add: 'add',
            kick: 'remove',
            promote: 'promote',
            demote: 'demote'
        };

        await sock.groupParticipantsUpdate(from, targets, actionMap[action]);
        
        const actionText = {
            add: 'ajouté(s)',
            kick: 'exclu(s)',
            promote: 'promu(s) administrateur(s)',
            demote: 'rétrogradé(s)'
        };

        await sock.sendMessage(from, { 
            text: `✅ Action effectuée : ${targets.length} membre(s) ${actionText[action]}.`,
            mentions: targets
        });

    } catch (error) {
        console.error('Erreur group:', error);
        await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
    }
}