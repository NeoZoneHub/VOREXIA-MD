export const meta = {
    name: 'groupinfo',
    description: 'Affiche les informations du groupe',
    usage: '.groupinfo',
    category: 'Groupe'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        if (!isGroup) {
            await sock.sendMessage(from, { text: '❌ Commande réservée aux groupes.' });
            return;
        }
        const metadata = await sock.groupMetadata(from);
        const admins = metadata.participants.filter(p => p.admin).length;
        const info = `
╔═════════════════════════════╗
   👥 *INFORMATIONS DU GROUPE*
╚═════════════════════════════╝

📌 *Nom:* ${metadata.subject}
🆔 *JID:* ${from}
👤 *Membres:* ${metadata.participants.length}
👑 *Admins:* ${admins}
📅 *Créé le:* ${new Date(metadata.creation * 1000).toLocaleString('fr-FR')}

📝 *Description:*
${metadata.desc || 'Aucune description'}
`;
        await sock.sendMessage(from, { text: info });
    } catch (error) {
        console.error('Erreur groupinfo:', error);
        await sock.sendMessage(from, { text: '❌ Erreur' });
    }
}