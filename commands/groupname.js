export const meta = {
    name: 'groupname',
    description: 'Change le nom du groupe',
    usage: '.groupname <nouveau nom>',
    category: 'Groupe'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        if (!isGroup) {
            await sock.sendMessage(from, { text: '❌ Commande réservée aux groupes.' });
            return;
        }
        const name = args.join(' ');
        if (!name) {
            await sock.sendMessage(from, { text: '❌ Utilisation: .groupname <nouveau nom>' });
            return;
        }
        await sock.groupUpdateSubject(from, name);
        await sock.sendMessage(from, { text: `✅ Nom du groupe changé en "${name}"` });
    } catch (error) {
        console.error('Erreur groupname:', error);
        await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
    }
}