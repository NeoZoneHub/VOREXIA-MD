export const meta = {
    name: 'pp',
    description: 'Récupère la photo de profil d\'un utilisateur',
    usage: '.pp @user ou .pp (en répondant à un message)',
    category: 'Général'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        const ctx = messages.message?.extendedTextMessage?.contextInfo;
        const mentioned = ctx?.mentionedJid || [];
        const quotedParticipant = ctx?.participant;

        let target = null;

        if (mentioned.length > 0) {
            target = mentioned[0];
        } else if (quotedParticipant) {
            target = quotedParticipant;
        } else {
            target = sender;
        }

        if (target.endsWith('@lid')) {
            if (isGroup) {
                try {
                    const metadata = await sock.groupMetadata(from);
                    const participant = metadata.participants.find(p =>
                        p.id === target || p.lid === target || p.jid === target
                    );
                    if (participant) {
                        if (participant.jid) target = participant.jid;
                        else if (participant.id && !participant.id.endsWith('@lid')) target = participant.id;
                    }
                } catch (e) {
                    console.error('Erreur résolution LID:', e.message);
                }
            }
        }

        let ppUrl;
        try {
            ppUrl = await sock.profilePictureUrl(target, 'image');
        } catch {
            ppUrl = null;
        }

        if (!ppUrl) {
            await sock.sendMessage(from, {
                text: '❌ Impossible de récupérer la photo de profil (privée ou inexistante).'
            });
            return;
        }

        await sock.sendMessage(from, {
            image: { url: ppUrl },
            caption: `📸 *Photo de profil*\n\n👤 @${target.split('@')[0]}`,
            mentions: [target]
        });

    } catch (error) {
        console.error('Erreur pp:', error);
        await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
    }
}