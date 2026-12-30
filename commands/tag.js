export const meta = {
    name: 'tag',
    description: 'Liste les membres du groupe',
    usage: '.tag',
    category: 'Groupe'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        if (!isGroup) {
            await sock.sendMessage(from, { text: '❌ Commande réservée aux groupes.' });
            return;
        }
        const metadata = await sock.groupMetadata(from);
        let list = '👥 *MEMBRES DU GROUPE*\n\n';
        metadata.participants.forEach((p, i) => {
            list += `${i + 1}. @${p.id.split('@')[0]}${p.admin ? ' 👑' : ''}\n`;
        });
        await sock.sendMessage(from, {
            text: list,
            mentions: metadata.participants.map(p => p.id)
        });
    } catch (error) {
        console.error('Erreur groupmembers:', error);
        await sock.sendMessage(from, { text: '❌ Erreur' });
    }
}