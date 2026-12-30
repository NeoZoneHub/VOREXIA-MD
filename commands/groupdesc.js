export const meta = {
    name: 'groupdesc',
    description: 'Change la description du groupe',
    usage: '.groupdesc <nouvelle description>',
    category: 'Groupe'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        if (!isGroup) {
            await sock.sendMessage(from, { text: '❌ Commande réservée aux groupes.' });
            return;
        }
        const desc = args.join(' ');
        if (!desc) {
            await sock.sendMessage(from, { text: '❌ Utilisation: .groupdesc <description>' });
            return;
        }
        await sock.groupUpdateDescription(from, desc);
        await sock.sendMessage(from, { text: '✅ Description mise à jour.' });
    } catch (error) {
        console.error('Erreur groupdesc:', error);
        await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
    }
}