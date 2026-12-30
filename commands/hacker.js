import mumaker from 'mumaker';

export const meta = {
    name: 'hacker',
    description: 'Crée un effet de texte "Hacker" en image',
    usage: '.hacker <texte>',
    category: 'Textmaker'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        const text = args.join(' ');

        if (!text) {
            await sock.sendMessage(from, { 
                text: '❌ Veuillez fournir un texte.\n\n💡 Exemple: *.hacker NEXORA*' 
            });
            return;
        }

        await sock.sendMessage(from, { text: '💻 Génération de l\'image...' });

        const result = await mumaker.ephoto('https://en.ephoto360.com/create-anonymous-hacker-avatars-cyan-neon-677.html', text);

        if (!result || !result.image) {
            await sock.sendMessage(from, { text: '❌ Impossible de générer l\'image.' });
            return;
        }

        await sock.sendMessage(from, {
            image: { url: result.image },
            caption: `💻 *Effet Hacker* généré par NEXORA MD`
        });

    } catch (error) {
        console.error('Erreur hacker:', error);
        await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
    }
}