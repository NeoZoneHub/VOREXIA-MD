import mumaker from 'mumaker';

export const meta = {
    name: 'sand',
    description: 'Crée un effet de texte "Sand" (écrit sur le sable)',
    usage: '.sand <texte>',
    category: 'Textmaker'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        const text = args.join(' ');

        if (!text) {
            await sock.sendMessage(from, { 
                text: '❌ Veuillez fournir un texte.\n\n💡 Exemple: *.sand NEXORA*' 
            });
            return;
        }

        await sock.sendMessage(from, { text: '🏖️ Génération de l\'image...' });

        const result = await mumaker.ephoto('https://en.ephoto360.com/write-names-and-messages-on-the-sand-online-582.html', text);

        if (!result || !result.image) {
            await sock.sendMessage(from, { text: '❌ Impossible de générer l\'image.' });
            return;
        }

        await sock.sendMessage(from, {
            image: { url: result.image },
            caption: `🏖️ *Effet Sand* généré par NEXORA MD`
        });

    } catch (error) {
        console.error('Erreur sand:', error);
        await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
    }
}