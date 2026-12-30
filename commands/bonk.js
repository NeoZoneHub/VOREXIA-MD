import axios from 'axios';

export const meta = {
    name: 'bonk',
    description: 'Génère une image "Bonk" avec des photos de profil ou des liens',
    usage: '.bonk @user | .bonk (en répondant) | .bonk <lien1> <lien2> | .bonk <lien1>',
    category: 'Fun'
};

async function getProfilePic(sock, jid) {
    try {
        return await sock.profilePictureUrl(jid, 'image');
    } catch (e) {
        return null;
    }
}

function isImageUrl(url) {
    return url && typeof url === 'string' && (url.startsWith('http://') || url.startsWith('https://'));
}

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        const ctx = messages.message?.extendedTextMessage?.contextInfo;
        const mentioned = ctx?.mentionedJid || [];
        const quotedParticipant = ctx?.participant;

        let avatar1 = null;
        let avatar2 = null;

        if (args.length >= 2 && isImageUrl(args[0]) && isImageUrl(args[1])) {
            avatar1 = args[0];
            avatar2 = args[1];
        } else if (args.length === 1 && isImageUrl(args[0])) {
            avatar1 = args[0];
            avatar2 = await getProfilePic(sock, sender);
        } else {
            let targetJid = null;

            if (mentioned.length > 0) {
                targetJid = mentioned[0];
            } else if (quotedParticipant) {
                targetJid = quotedParticipant;
            }

            if (!targetJid) {
                await sock.sendMessage(from, { 
                    text: '❌ Utilisation:\n\n• *.bonk @user* (mentionner)\n• *.bonk* (en répondant à un message)\n• *.bonk <lien1> <lien2>* (deux URLs)\n• *.bonk <lien1>* (une URL + ta photo)' 
                });
                return;
            }

            avatar1 = await getProfilePic(sock, sender);
            avatar2 = await getProfilePic(sock, targetJid);

            if (!avatar2) {
                await sock.sendMessage(from, { text: '❌ Impossible de récupérer la photo de profil de la personne ciblée (elle est peut-être privée).' });
                return;
            }
        }

        if (!avatar1) {
            await sock.sendMessage(from, { text: '❌ Impossible de récupérer la première photo.' });
            return;
        }

        if (!avatar2) {
            await sock.sendMessage(from, { text: '❌ Impossible de récupérer la deuxième photo.' });
            return;
        }

        await sock.sendMessage(from, { text: '🎨 Génération de l\'image...' });

        const apiUrl = `https://digix-core.vercel.app/canvas/bonk?avatar1=${encodeURIComponent(avatar1)}&avatar2=${encodeURIComponent(avatar2)}`;

        const response = await axios.get(apiUrl, {
            timeout: 30000,
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                'Accept': 'application/json'
            }
        });

        const data = response.data;

        if (!data || !data.image) {
            await sock.sendMessage(from, { text: '❌ L\'API n\'a pas renvoyé d\'image.' });
            return;
        }

        const base64Data = data.image.split(',')[1];

        if (!base64Data) {
            await sock.sendMessage(from, { text: '❌ Format Base64 invalide.' });
            return;
        }

        const imageBuffer = Buffer.from(base64Data, 'base64');

        if (!imageBuffer || imageBuffer.length === 0) {
            await sock.sendMessage(from, { text: '❌ L\'image est vide.' });
            return;
        }

        await sock.sendMessage(from, {
            image: imageBuffer,
            caption: `🔨 *Bonk!*`
        });

    } catch (error) {
        console.error('Erreur bonk:', error.message);
        
        if (error.response && error.response.status === 400) {
            await sock.sendMessage(from, { text: '❌ Les photos fournies ne sont pas valides ou sont introuvables.' });
        } else if (error.code === 'ECONNABORTED' || error.message.includes('timeout')) {
            await sock.sendMessage(from, { text: '❌ Délai d\'attente dépassé. Réessayez.' });
        } else {
            await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
        }
    }
}