import axios from 'axios';

export const meta = {
    name: 'horny',
    description: 'Génère une image "Horny" avec une photo de profil ou un lien',
    usage: '.horny @user | .horny (en répondant) | .horny <lien>',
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

        let avatar = null;

        if (args.length === 1 && isImageUrl(args[0])) {
            avatar = args[0];
        } else {
            let targetJid = null;

            if (mentioned.length > 0) {
                targetJid = mentioned[0];
            } else if (quotedParticipant) {
                targetJid = quotedParticipant;
            } else {
                targetJid = sender;
            }

            avatar = await getProfilePic(sock, targetJid);
        }

        if (!avatar) {
            await sock.sendMessage(from, { 
                text: '❌ Impossible de récupérer la photo de profil.\n\n💡 Utilisez *.horny <lien>* avec un lien direct vers une image.' 
            });
            return;
        }

        await sock.sendMessage(from, { text: '🎨 Génération de l\'image...' });

        const apiUrl = `https://digix-core.vercel.app/canvas/horny?avatar=${encodeURIComponent(avatar)}`;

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
            caption: `🥵 *Horny*`
        });

    } catch (error) {
        console.error('Erreur horny:', error.message);
        
        if (error.code === 'ECONNABORTED' || error.message.includes('timeout')) {
            await sock.sendMessage(from, { text: '❌ Délai d\'attente dépassé. Réessayez.' });
        } else {
            await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
        }
    }
}