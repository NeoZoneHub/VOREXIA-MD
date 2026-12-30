export const meta = {
    name: 'grouplink',
    description: 'Récupère le lien d\'invitation du groupe',
    usage: '.grouplink',
    category: 'Groupe'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        if (!isGroup) {
            await sock.sendMessage(from, { text: '❌ Commande réservée aux groupes.' });
            return;
        }
        const code = await sock.groupInviteCode(from);
        const link = `https://chat.whatsapp.com/${code}`;
        await sock.sendMessage(from, { text: `🔗 *Lien du groupe:*\n${link}` });
    } catch (error) {
        console.error('Erreur grouplink:', error);
        await sock.sendMessage(from, { text: '❌ Impossible de récupérer le lien.' });
    }
}