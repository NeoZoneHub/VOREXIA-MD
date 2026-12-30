import { downloadContentFromMessage } from '@whiskeysockets/baileys';

const cache = new Map();
const CACHE_LIMIT = 50;

export function unwrapViewOnce(m) {
    const inner = m.viewOnceMessageV2Extension?.message || m.viewOnceMessageV2?.message || m.viewOnceMessage?.message;
    if (inner) {
        return {
            actualMsg: inner,
            mtype: Object.keys(inner).find(k => /^(image|video|audio)Message$/.test(k)) || null
        };
    }
    for (const mtype of ['imageMessage', 'videoMessage', 'audioMessage']) {
        if (m[mtype]?.viewOnce) return { actualMsg: { [mtype]: m[mtype] }, mtype };
    }
    return { actualMsg: null, mtype: null };
}

export function hasMediaKey(media) {
    return !!media?.mediaKey?.length;
}

async function download(media, mtype, tries = 3) {
    for (let i = 1; ; i++) {
        try {
            const stream = await downloadContentFromMessage(media, mtype.replace('Message', ''));
            const chunks = [];
            for await (const c of stream) chunks.push(c);
            return Buffer.concat(chunks);
        } catch (err) {
            if (i >= tries) throw err;
            await new Promise(r => setTimeout(r, 1500 * i));
        }
    }
}

export async function cacheViewOnce(msg) {
    try {
        let m = msg?.message;
        if (!m || !msg.key?.id) return;
        m = m.ephemeralMessage?.message || m.documentWithCaptionMessage?.message || m;
        const { actualMsg, mtype } = unwrapViewOnce(m);
        const media = actualMsg?.[mtype];
        if (!media || !hasMediaKey(media)) return;

        const buffer = await download(media, mtype);
        cache.set(msg.key.id, { buffer, mtype, caption: media.caption || '' });

        if (cache.size > CACHE_LIMIT) {
            cache.delete(cache.keys().next().value);
        }
    } catch (err) {
        console.log('[vv cache] échec:', err.message);
    }
}

export function getCachedViewOnce(id) {
    return cache.get(id);
}

export default async function(context) {
    try {
        const messages = context.messages;
        if (!messages || !messages.message) return false;
        await cacheViewOnce(messages);
    } catch (e) {}
    return false;
}