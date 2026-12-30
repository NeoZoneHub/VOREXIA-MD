export const meta = {
    name: 'mute',
    description: 'Ferme le groupe (seuls les admins peuvent parler)',
    usage: '.mute',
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

        await sock.groupSettingUpdate(from, 'announcement');
        await sock.sendMessage(from, { 
            text: '🔒 *Groupe fermé*\n\nSeuls les administrateurs peuvent envoyer des messages.\n\n💡 *.unmute* pour rouvrir.' 
        });

    } catch (error) {
        console.error('Erreur mute:', error);
        await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
    }
}