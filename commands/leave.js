export const meta = {
    name: 'leave',
    description: 'Fait quitter le bot du groupe',
    usage: '.leave',
    category: 'Groupe'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        if (!isGroup) {
            await sock.sendMessage(from, { text: '❌ Commande réservée aux groupes.' });
            return;
        }
        await sock.sendMessage(from, { text: '👋 Je quitte le groupe...' });
        setTimeout(async () => {
            await sock.groupLeave(from);
        }, 1500);
    } catch (error) {
        console.error('Erreur leave:', error);
        await sock.sendMessage(from, { text: '❌ Erreur' });
    }
}