import mumaker from 'mumaker';

export const meta = {
    name: 'arena',
    description: 'Crée un effet de texte "Arena of Valor"',
    usage: '.arena <texte>',
    category: 'Textmaker'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        const text = args.join(' ');

        if (!text) {
            await sock.sendMessage(from, { 
                text: '❌ Veuillez fournir un texte.\n\n💡 Exemple: *.arena NEXORA*' 
            });
            return;
        }

        await sock.sendMessage(from, { text: '⚔️ Génération de l\'image...' });

        const result = await mumaker.ephoto('https://en.ephoto360.com/create-cover-arena-of-valor-by-mastering-360.html', text);

        if (!result || !result.image) {
            await sock.sendMessage(from, { text: '❌ Impossible de générer l\'image.' });
            return;
        }

        await sock.sendMessage(from, {
            image: { url: result.image },
            caption: `⚔️ *Effet Arena* généré par NEXORA MD`
        });

    } catch (error) {
        console.error('Erreur arena:', error);
        await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
    }
}