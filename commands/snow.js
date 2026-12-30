import mumaker from 'mumaker';

export const meta = {
    name: 'snow',
    description: 'Crée un effet de texte "Snow" en image',
    usage: '.snow <texte>',
    category: 'Textmaker'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        const text = args.join(' ');

        if (!text) {
            await sock.sendMessage(from, { 
                text: '❌ Veuillez fournir un texte.\n\n💡 Exemple: *.snow NEXORA*' 
            });
            return;
        }

        await sock.sendMessage(from, { text: '🎨 Génération de l\'image...' });

        const result = await mumaker.ephoto('https://en.ephoto360.com/create-a-snow-3d-text-effect-free-online-621.html', text);

        if (!result || !result.image) {
            await sock.sendMessage(from, { text: '❌ Impossible de générer l\'image.' });
            return;
        }

        await sock.sendMessage(from, {
            image: { url: result.image },
            caption: `❄️ *Effet Snow* généré par NEXORA MD`
        });

    } catch (error) {
        console.error('Erreur snow:', error);
        await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
    }
}