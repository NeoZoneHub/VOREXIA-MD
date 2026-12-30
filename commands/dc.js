import { downloadMediaMessage } from '@whiskeysockets/baileys';

export const meta = {
    name: 'dc',
    description: 'Envoie un média en vue unique vers ton propre numéro en vue normale',
    usage: '.dc (en répondant à un média en vue unique)',
    category: 'Général'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        const ctx = messages.message?.extendedTextMessage?.contextInfo;
        const quotedMsg = ctx?.quotedMessage;

        if (!quotedMsg) {
            await sock.sendMessage(from, {
                text: '❌ Répondez à un média en vue unique avec *.dc*.'
            });
            return;
        }

        let innerMsg = quotedMsg;
        let isViewOnce = false;

        if (quotedMsg.viewOnceMessage?.message) {
            innerMsg = quotedMsg.viewOnceMessage.message;
            isViewOnce = true;
        } else if (quotedMsg.viewOnceMessageV2?.message) {
            innerMsg = quotedMsg.viewOnceMessageV2.message;
            isViewOnce = true;
        } else if (quotedMsg.viewOnceMessageV2Extension?.message) {
            innerMsg = quotedMsg.viewOnceMessageV2Extension.message;
            isViewOnce = true;
        }

        if (!isViewOnce) {
            const types = ['imageMessage', 'videoMessage', 'audioMessage'];
            const found = Object.keys(quotedMsg).find(k => types.includes(k));
            if (found) {
                if (quotedMsg[found].viewOnce) isViewOnce = true;
            }
        }

        if (!isViewOnce) {
            await sock.sendMessage(from, {
                text: '❌ Ce média n\'est pas en vue unique.'
            });
            return;
        }

        const types = ['imageMessage', 'videoMessage', 'audioMessage'];
        const mediaType = Object.keys(innerMsg).find(k => types.includes(k));

        if (!mediaType) {
            await sock.sendMessage(from, {
                text: '❌ Type de média non supporté.'
            });
            return;
        }

        const mediaContent = innerMsg[mediaType];

        if (!mediaContent.url && !mediaContent.directPath) {
            await sock.sendMessage(from, {
                text: '❌ Le média n\'est pas encore accessible (réessayez dans quelques secondes après l\'avoir ouvert).'
            });
            return;
        }

        let buffer;
        try {
            buffer = await downloadMediaMessage(
                {
                    key: {
                        remoteJid: from,
                        id: ctx.stanzaId,
                        participant: ctx.participant,
                        fromMe: false
                    },
                    message: innerMsg
                },
                'buffer',
                { logger: console },
                { logger: console, reuploadRequest: sock.updateMediaMessage }
            );
        } catch (dlErr) {
            console.error('Erreur téléchargement:', dlErr.message);
            await sock.sendMessage(from, {
                text: `❌ Impossible de télécharger le média : ${dlErr.message}`
            });
            return;
        }

        if (!buffer || buffer.length === 0) {
            await sock.sendMessage(from, {
                text: '❌ Le buffer du média est vide. Réessayez.'
            });
            return;
        }

        console.log(`📦 Buffer téléchargé: ${buffer.length} bytes (${mediaType})`);

        const m = innerMsg[mediaType];
        const caption = m.caption || '';

        let myJid = sock.user.id;
        if (myJid.includes(':')) {
            myJid = myJid.split(':')[0] + '@s.whatsapp.net';
        }
        if (!myJid.includes('@')) {
            myJid = myJid + '@s.whatsapp.net';
        }

        console.log('📤 Envoi du média à:', myJid);

        if (mediaType === 'imageMessage') {
            await sock.sendMessage(myJid, {
                image: buffer,
                caption: caption || '👁️ *Image révélée*',
                mimetype: m.mimetype || 'image/jpeg'
            });
        } else if (mediaType === 'videoMessage') {
            await sock.sendMessage(myJid, {
                video: buffer,
                caption: caption || '👁️ *Vidéo révélée*',
                mimetype: m.mimetype || 'video/mp4'
            });
        } else if (mediaType === 'audioMessage') {
            await sock.sendMessage(myJid, {
                audio: buffer,
                mimetype: m.mimetype || 'audio/mp4',
                ptt: m.ptt || false
            });
        }

        console.log('✅ Média envoyé avec succès');

    } catch (error) {
        console.error('Erreur dc:', error);
        await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
    }
}