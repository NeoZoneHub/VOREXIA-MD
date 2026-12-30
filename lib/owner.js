import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const sudoFile = path.join(__dirname, '..', 'data', 'sudo.json');
const OWNER_NUMBER = '243833389567';

export function getOwnerNumber() {
    return OWNER_NUMBER;
}

export function loadSudo() {
    try {
        return JSON.parse(fs.readFileSync(sudoFile, 'utf8'));
    } catch {
        return { sudoers: {} };
    }
}

export function saveSudo(data) {
    fs.writeFileSync(sudoFile, JSON.stringify(data, null, 2));
}

export function extractNumber(jid) {
    if (!jid) return '';
    return jid.split('@')[0].split(':')[0];
}

export async function resolveRealJid(sock, jid, from, isGroup) {
    if (!jid) return null;

    const direct = extractNumber(jid);
    if (direct === OWNER_NUMBER) return jid;

    let target = jid;

    if (isGroup) {
        try {
            const metadata = await sock.groupMetadata(from);
            const participant = metadata.participants.find(p =>
                p.id === target || p.lid === target || p.jid === target
            );
            if (participant) {
                if (participant.jid) target = participant.jid;
                else if (participant.id && !participant.id.endsWith('@lid')) target = participant.id;
            }
        } catch {}
    }

    if (target.endsWith('@lid')) {
        try {
            const onWa = await sock.onWhatsApp(target);
            if (onWa && onWa.length > 0 && onWa[0].jid) {
                target = onWa[0].jid;
            }
        } catch {}
    }

    if (extractNumber(target) === OWNER_NUMBER) return target;

    return target;
}

export async function resolveRealNumber(sock, jid, from, isGroup) {
    const realJid = await resolveRealJid(sock, jid, from, isGroup);
    return extractNumber(realJid);
}

export async function checkSender(sock, sender, from, isGroup) {
    const directNumber = extractNumber(sender);
    if (directNumber === OWNER_NUMBER) {
        return { senderNumber: directNumber, isOwner: true, isSudoer: false };
    }

    const senderNumber = await resolveRealNumber(sock, sender, from, isGroup);
    const isOwner = senderNumber === OWNER_NUMBER;
    const sudoData = loadSudo();
    const isSudoer = !!sudoData.sudoers[senderNumber];
    return { senderNumber, isOwner, isSudoer };
}

export async function isOwner(sock, sender, from, isGroup) {
    const { isOwner: owner } = await checkSender(sock, sender, from, isGroup);
    return owner;
}

export async function isOwnerOrSudo(sock, sender, from, isGroup) {
    const { isOwner: owner, isSudoer } = await checkSender(sock, sender, from, isGroup);
    return owner || isSudoer;
}

export async function getSudoerEntry(sock, sender, from, isGroup) {
    const senderNumber = await resolveRealNumber(sock, sender, from, isGroup);
    const sudoData = loadSudo();
    return { senderNumber, entry: sudoData.sudoers[senderNumber] || null };
}

export async function getGroupAdminStatus(sock, groupJid, jid) {
    try {
        const metadata = await sock.groupMetadata(groupJid);
        const participant = metadata.participants.find(p =>
            p.id === jid || p.jid === jid || p.lid === jid
        );
        if (!participant) return false;
        return participant.admin === 'admin' || participant.admin === 'superadmin';
    } catch {
        return false;
    }
}