export const meta = {
    name: 'groupadmins',
    description: 'Liste les administrateurs du groupe',
    usage: '.groupadmins',
    category: 'Groupe'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        if (!isGroup) {
            await sock.sendMessage(from, { text: '❌ Commande réservée aux groupes.' });
            return;
        }
        const metadata = await sock.groupMetadata(from);
        const admins = metadata.participants.filter(p => p.admin);
        let list = '👑 *ADMINISTRATEURS*\n\n';
        admins.forEach((a, i) => {
            list += `${i + 1}. @${a.id.split('@')[0]}\n`;
        });
        await sock.sendMessage(from, { text: list, mentions: admins.map(a => a.id) });
    } catch (error) {
        console.error('Erreur groupadmins:', error);
        await sock.sendMessage(from, { text: '❌ Erreur' });
    }
}