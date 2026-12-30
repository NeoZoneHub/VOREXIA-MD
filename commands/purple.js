import mumaker from 'mumaker';

export const meta = {
    name: 'purple',
    description: 'Crée un effet de texte "Purple" (violet)',
    usage: '.purple <texte>',
    category: 'Textmaker'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        const text = args.join(' ');

        if (!text) {
            await sock.sendMessage(from, { 
                text: '❌ Veuillez fournir un texte.\n\n💡 Exemple: *.purple NEXORA*' 
            });
            return;
        }

        await sock.sendMessage(from, { text: '🟣 Génération de l\'image...' });

        const result = await mumaker.ephoto('https://en.ephoto360.com/purple-text-effect-online-100.html', text);

        if (!result || !result.image) {
            await sock.sendMessage(from, { text: '❌ Impossible de générer l\'image.' });
            return;
        }

        await sock.sendMessage(from, {
            image: { url: result.image },
            caption: `🟣 *Effet Purple* généré par NEXORA MD`
        });

    } catch (error) {
        console.error('Erreur purple:', error);
        await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
    }
}