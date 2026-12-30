import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const configFile = path.join(__dirname, '..', 'data', 'antilink-config.json');
const allowFile = path.join(__dirname, '..', 'data', 'antilink-allow.json');

function loadConfig() {
    try {
        return JSON.parse(fs.readFileSync(configFile, 'utf8'));
    } catch {
        return {};
    }
}

function saveConfig(data) {
    fs.writeFileSync(configFile, JSON.stringify(data, null, 2));
}

function loadAllow() {
    try {
        return JSON.parse(fs.readFileSync(allowFile, 'utf8'));
    } catch {
        return {};
    }
}

function saveAllow(data) {
    fs.writeFileSync(allowFile, JSON.stringify(data, null, 2));
}

async function resolveRealJid(sock, jid, from, isGroup) {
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
            if (onWa && onWa.length > 0 && onWa[0].jid) target = onWa[0].jid;
        } catch {}
    }
    return target;
}

export const meta = {
    name: 'antilink',
    description: 'Gère la suppression des liens et les autorisations par membre',
    usage: '.antilink on | .antilink off | .antilink allow @user <nombre> <minutes> | .antilink revoke @user',
    category: 'Groupe'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        if (!isGroup) {
            await sock.sendMessage(from, { text: '❌ Commande réservée aux groupes.' });
            return;
        }

        const metadata = await sock.groupMetadata(from);
        const senderParticipant = metadata.participants.find(p =>
            p.id === sender || p.jid === sender || p.lid === sender
        );
        const isAdmin = senderParticipant?.admin === 'admin' || senderParticipant?.admin === 'superadmin';

        if (!isAdmin) {
            await sock.sendMessage(from, { text: '❌ Seuls les administrateurs peuvent utiliser cette commande.' });
            return;
        }

        const action = args[0]?.toLowerCase();
        const config = loadConfig();
        if (!config[from]) config[from] = { enabled: false };

        if (action === 'on') {
            config[from].enabled = true;
            saveConfig(config);
            await sock.sendMessage(from, { 
                text: '✅ *Anti-lien activé*\n\nTous les liens envoyés par les membres non autorisés seront supprimés.' 
            });
            return;
        }

        if (action === 'off') {
            config[from].enabled = false;
            saveConfig(config);
            await sock.sendMessage(from, { 
                text: '❌ *Anti-lien désactivé*' 
            });
            return;
        }

        if (action === 'allow') {
            const ctx = messages.message?.extendedTextMessage?.contextInfo;
            const mentioned = ctx?.mentionedJid || [];
            const quotedParticipant = ctx?.participant;

            let targetJid = null;
            if (mentioned.length > 0) targetJid = mentioned[0];
            else if (quotedParticipant) targetJid = quotedParticipant;

            if (!targetJid) {
                await sock.sendMessage(from, { 
                    text: '❌ Mentionnez un utilisateur (@user) ou répondez à son message.\n\n💡 Exemple: *.antilink allow @user 3 10* (3 liens max pendant 10 minutes)' 
                });
                return;
            }

            const maxLinks = parseInt(args[1]);
            const minutes = parseInt(args[2]);

            if (isNaN(maxLinks) || maxLinks < 1 || maxLinks > 50) {
                await sock.sendMessage(from, { text: '❌ Le nombre de liens doit être entre 1 et 50.\n\n💡 Exemple: *.antilink allow @user 3 10*' });
                return;
            }

            if (isNaN(minutes) || minutes < 1 || minutes > 1440) {
                await sock.sendMessage(from, { text: '❌ La durée en minutes doit être entre 1 et 1440 (24h).\n\n💡 Exemple: *.antilink allow @user 3 10*' });
                return;
            }

            const realTarget = await resolveRealJid(sock, targetJid, from, isGroup);
            const allowData = loadAllow();
            if (!allowData[from]) allowData[from] = {};

            allowData[from][realTarget] = {
                maxLinks,
                usedLinks: 0,
                expiresAt: Date.now() + minutes * 60000
            };
            saveAllow(allowData);

            await sock.sendMessage(from, { 
                text: `✅ *Autorisation accordée*\n\n👤 Membre: @${realTarget.split('@')[0]}\n🔗 Liens autorisés: ${maxLinks}\n⏱️ Durée: ${minutes} minute(s)\n📅 Expire: ${new Date(Date.now() + minutes * 60000).toLocaleString('fr-FR')}`,
                mentions: [realTarget]
            });
            return;
        }

        if (action === 'revoke') {
            const ctx = messages.message?.extendedTextMessage?.contextInfo;
            const mentioned = ctx?.mentionedJid || [];
            const quotedParticipant = ctx?.participant;

            let targetJid = null;
            if (mentioned.length > 0) targetJid = mentioned[0];
            else if (quotedParticipant) targetJid = quotedParticipant;

            if (!targetJid) {
                await sock.sendMessage(from, { text: '❌ Mentionnez un utilisateur ou répondez à son message.' });
                return;
            }

            const realTarget = await resolveRealJid(sock, targetJid, from, isGroup);
            const allowData = loadAllow();
            if (allowData[from] && allowData[from][realTarget]) {
                delete allowData[from][realTarget];
                saveAllow(allowData);
                await sock.sendMessage(from, { 
                    text: `✅ Autorisation révoquée pour @${realTarget.split('@')[0]}`,
                    mentions: [realTarget]
                });
            } else {
                await sock.sendMessage(from, { 
                    text: `⚠️ Aucune autorisation active pour @${realTarget.split('@')[0]}`,
                    mentions: [realTarget]
                });
            }
            return;
        }

        if (action === 'list') {
            const allowData = loadAllow();
            const groupAllows = allowData[from] || {};
            const entries = Object.entries(groupAllows).filter(([, v]) => v.expiresAt > Date.now());
            
            if (entries.length === 0) {
                await sock.sendMessage(from, { text: '📭 Aucune autorisation active dans ce groupe.' });
                return;
            }

            let list = '╔═════════════════════════════╗\n   🔗 *AUTORISATIONS LIENS*\n╚═════════════════════════════╝\n\n';
            entries.forEach(([jid, data]) => {
                const remaining = Math.ceil((data.expiresAt - Date.now()) / 60000);
                list += `👤 @${jid.split('@')[0]}\n`;
                list += `   🔗 ${data.usedLinks}/${data.maxLinks} liens utilisés\n`;
                list += `   ⏱️ Expire dans ${remaining} minute(s)\n\n`;
            });

            await sock.sendMessage(from, { text: list, mentions: entries.map(([jid]) => jid) });
            return;
        }

        const status = config[from].enabled ? '✅ Activé' : '❌ Désactivé';
        await sock.sendMessage(from, { 
            text: `🔗 *Anti-lien:* ${status}\n\n📌 *Commandes:*\n*.antilink on* → Activer\n*.antilink off* → Désactiver\n*.antilink allow @user <liens> <minutes>* → Autoriser un membre\n*.antilink revoke @user* → Révoquer l'autorisation\n*.antilink list* → Voir les autorisations actives` 
        });

    } catch (error) {
        console.error('Erreur antilink:', error);
        await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
    }
}