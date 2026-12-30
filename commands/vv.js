import { getCachedViewOnce, unwrapViewOnce, hasMediaKey } from '../hooks/viewonce.js';

export const meta = {
    name: 'vv',
    description: 'Révèle un média en vue unique en vue normale',
    usage: '.vv (en répondant à un média en vue unique)',
    category: 'Général'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        const m = messages.message;
        const ctx = m?.extendedTextMessage?.contextInfo
                  || m?.imageMessage?.contextInfo
                  || m?.videoMessage?.contextInfo
                  || m?.audioMessage?.contextInfo;

        if (!ctx?.quotedMessage || !ctx?.stanzaId) {
            await sock.sendMessage(from, { 
                text: '❌ Répondez à un média en vue unique avec *.vv*.' 
            });
            return;
        }

        const quoted = ctx.quotedMessage;
        const isViewOnce = !!(quoted.viewOnceMessageV2 || quoted.viewOnceMessageV2Extension || quoted.viewOnceMessage
            || quoted.imageMessage?.viewOnce || quoted.videoMessage?.viewOnce || quoted.audioMessage?.viewOnce);

        if (!isViewOnce) {
            await sock.sendMessage(from, { text: '❌ Ce média n\'est pas en vue unique.' });
            return;
        }

        const cached = getCachedViewOnce(ctx.stanzaId);

        if (cached) {
            const payload = toPayload(cached);
            await sock.sendMessage(from, payload);
            return;
        }

        const { actualMsg, mtype } = unwrapViewOnce(quoted);
        const media = actualMsg?.[mtype];

        if (!mtype || !hasMediaKey(media)) {
            await sock.sendMessage(from, { 
                text: '❌ WhatsApp n\'a pas fourni la clé du média.\n\n💡 Le média a probablement été envoyé par une version de WhatsApp qui ne partage pas la clé. Demandée à l\'expéditeur de renvoyer le média.' 
            });
            return;
        }

        await sock.sendMessage(from, { 
            text: '❌ Le média n\'a pas été mis en cache à temps. Réessayez dans quelques secondes.' 
        });

    } catch (error) {
        console.error('Erreur vv:', error.message);
        await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
    }
}

function toPayload({ buffer, mtype, caption }) {
    if (/video/.test(mtype)) return { video: buffer, caption, mimetype: 'video/mp4' };
    if (/image/.test(mtype)) return { image: buffer, caption, mimetype: 'image/jpeg' };
    return { audio: buffer, ptt: true, mimetype: 'audio/ogg; codecs=opus' };
}