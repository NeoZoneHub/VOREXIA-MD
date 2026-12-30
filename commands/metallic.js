import mumaker from 'mumaker';

export const meta = {
    name: 'metallic',
    description: 'Crée un effet de texte "Metallic" (métallique 3D)',
    usage: '.metallic <texte>',
    category: 'Textmaker'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        const text = args.join(' ');

        if (!text) {
            await sock.sendMessage(from, { 
                text: '❌ Veuillez fournir un texte.\n\n💡 Exemple: *.metallic NEXORA*' 
            });
            return;
        }

        await sock.sendMessage(from, { text: '⚙️ Génération de l\'image...' });

        const result = await mumaker.ephoto('https://en.ephoto360.com/impressive-decorative-3d-metal-text-effect-798.html', text);

        if (!result || !result.image) {
            await sock.sendMessage(from, { text: '❌ Impossible de générer l\'image.' });
            return;
        }

        await sock.sendMessage(from, {
            image: { url: result.image },
            caption: `⚙️ *Effet Metallic* généré par NEXORA MD`
        });

    } catch (error) {
        console.error('Erreur metallic:', error);
        await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
    }
}