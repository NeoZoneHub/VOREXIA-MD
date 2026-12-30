export const meta = {
    name: 'forcecheck',
    description: 'Force la vérification immédiate des publications programmées',
    usage: '.forcecheck',
    category: 'Publication'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        await sock.sendMessage(from, { text: '🔍 *Vérification forcée en cours...*' });
        const { forceCheckScheduledPosts } = await import('../index.js');
        await forceCheckScheduledPosts(sock);
        await sock.sendMessage(from, { text: '✅ *Vérification terminée !*' });
    } catch (error) {
        console.error('Erreur forcecheck:', error);
        await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
    }
}