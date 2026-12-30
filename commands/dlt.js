export const meta = {
    name: 'dlt',
    description: 'Supprime un message (le vôtre, celui du bot, ou celui d\'un autre si admin)',
    usage: '.dlt (en répondant au message à supprimer)',
    category: 'Général'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        const ctx = messages.message?.extendedTextMessage?.contextInfo;
        const quotedMsg = ctx?.quotedMessage;

        if (!quotedMsg) {
            await sock.sendMessage(from, { text: '❌ Répondez au message que vous voulez supprimer avec *.dlt*.' });
            return;
        }

        const botJid = sock.user.id.split(':')[0] + '@s.whatsapp.net';
        const senderNumber = sender.split('@')[0].split(':')[0];

        if (isGroup) {
            let isAdmin = false;
            try {
                const metadata = await sock.groupMetadata(from);
                const participant = metadata.participants.find(p =>
                    p.id === sender || p.jid === sender || p.lid === sender
                );
                isAdmin = participant?.admin === 'admin' || participant?.admin === 'superadmin';
            } catch (e) {
                console.error('Erreur metadata dlt:', e.message);
            }

            const quotedAuthor = ctx.participant || ctx.remoteJid;
            const isQuotedFromBot = quotedAuthor === botJid || quotedAuthor?.split(':')[0] === botJid.split('@')[0];
            const isQuotedFromMe = quotedAuthor === sender;

            if (!isAdmin && !isQuotedFromMe && !isQuotedFromBot) {
                await sock.sendMessage(from, {
                    text: '❌ Vous ne pouvez supprimer que vos propres messages ou ceux du bot. Pour les autres, il faut être administrateur.'
                });
                return;
            }

            await sock.sendMessage(from, {
                delete: {
                    remoteJid: from,
                    fromMe: isQuotedFromBot,
                    id: ctx.stanzaId,
                    participant: quotedAuthor
                }
            });
        } else {
            const isQuotedFromBot = ctx.fromMe === true;
            const isQuotedFromMe = ctx.fromMe === false;

            if (!isQuotedFromMe && !isQuotedFromBot) {
                await sock.sendMessage(from, { text: '❌ Impossible de supprimer ce message.' });
                return;
            }

            await sock.sendMessage(from, {
                delete: {
                    remoteJid: from,
                    fromMe: isQuotedFromBot,
                    id: ctx.stanzaId
                }
            });
        }

    } catch (error) {
        console.error('Erreur dlt:', error);
        await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
    }
}