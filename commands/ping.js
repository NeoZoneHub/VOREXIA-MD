export const meta = {
    name: 'ping',
    description: 'Vérifie la latence du bot',
    usage: '.ping',
    category: 'Général'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        const start = Date.now();
        await sock.sendMessage(from, { text: '🏓 Pong...' });
        const latency = Date.now() - start;
        await sock.sendMessage(from, { text: `🏓 *Pong !*\n⏱️ Latence: ${latency}ms` });
    } catch (error) {
        console.error('Erreur ping:', error);
    }
}