import mumaker from 'mumaker';

export const meta = {
    name: 'glitch',
    description: 'Crée un effet de texte "Glitch"',
    usage: '.glitch <texte>',
    category: 'Textmaker'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        const text = args.join(' ');

        if (!text) {
            await sock.sendMessage(from, { 
                text: '❌ Veuillez fournir un texte.\n\n💡 Exemple: *.glitch NEXORA*' 
            });
            return;
        }

        await sock.sendMessage(from, { text: '👾 Génération de l\'image...' });

        const result = await mumaker.ephoto('https://en.ephoto360.com/create-digital-glitch-text-effects-online-767.html', text);

        if (!result || !result.image) {
            await sock.sendMessage(from, { text: '❌ Impossible de générer l\'image.' });
            return;
        }

        await sock.sendMessage(from, {
            image: { url: result.image },
            caption: `👾 *Effet Glitch* généré par NEXORA MD`
        });

    } catch (error) {
        console.error('Erreur glitch:', error);
        await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
    }
}