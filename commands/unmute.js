export const meta = {
    name: 'unmute',
    description: 'Ouvre le groupe (tout le monde peut parler)',
    usage: '.unmute',
    category: 'Groupe'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        if (!isGroup) {
            await sock.sendMessage(from, { text: '❌ Commande réservée aux groupes.' });
            return;
        }

        const metadata = await sock.groupMetadata(from);
        const senderParticipant = metadata.participants.find(p =>
            p.id === sender || p.jid === sender || p.lid === sender
        );
        
        const isAdmin = senderParticipant?.admin === 'admin' || senderParticipant?.admin === 'superadmin';

        if (!isAdmin) {
            await sock.sendMessage(from, { text: '❌ Seuls les administrateurs peuvent utiliser cette commande.' });
            return;
        }

        await sock.groupSettingUpdate(from, 'not_announcement');
        await sock.sendMessage(from, { 
            text: '🔓 *Groupe ouvert*\n\nTous les membres peuvent maintenant envoyer des messages.' 
        });

    } catch (error) {
        console.error('Erreur unmute:', error);
        await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
    }
}