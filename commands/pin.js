import axios from 'axios';

export const meta = {
    name: 'pin',
    description: 'Recherche et envoie des images depuis Pinterest',
    usage: '.pin <recherche>',
    category: 'Download'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        const query = args.join(' ').trim();

        if (!query) {
            await sock.sendMessage(from, { 
                text: '❌ Utilisation: *.pin <mots-clés>*\n\n💡 Exemple: .pin hacker setup' 
            });
            return;
        }

        await sock.sendMessage(from, { 
            text: `🔍 Recherche d'images pour *${query}*...` 
        });

        const apiUrl = `https://christus-api.vercel.app/image/Pinterest?query=${encodeURIComponent(query)}&limit=10`;

        const response = await axios.get(apiUrl, { timeout: 15000 });

        if (
            !response.data ||
            !response.data.status ||
            !Array.isArray(response.data.results) ||
            response.data.results.length === 0
        ) {
            await sock.sendMessage(from, { text: '❌ Aucune image trouvée.' });
            return;
        }

        const images = response.data.results
            .filter(item =>
                item.imageUrl &&
                /\.(jpg|jpeg|png|webp)$/i.test(item.imageUrl)
            )
            .slice(0, 5);

        if (images.length === 0) {
            await sock.sendMessage(from, { text: '❌ Aucune image valide trouvée.' });
            return;
        }

        let sent = 0;

        for (const image of images) {
            try {
                const title = image.title && image.title !== 'No title' ? `📝 ${image.title}\n` : '';
                const caption = `📌 *Pinterest*\n\n🔍 ${query}\n${title}© Digital Crew 243`;

                await sock.sendMessage(from, {
                    image: { url: image.imageUrl },
                    caption: caption
                });

                sent++;
                await new Promise(r => setTimeout(r, 1000));
            } catch (err) {
                console.error('Erreur envoi image:', err.message);
                continue;
            }
        }

        if (sent === 0) {
            await sock.sendMessage(from, { text: '❌ Impossible d\'envoyer les images.' });
        } else {
            await sock.sendMessage(from, { text: `✅ ${sent} image(s) envoyée(s) !` });
        }

    } catch (error) {
        console.error('Erreur pin:', error.message);
        await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
    }
}