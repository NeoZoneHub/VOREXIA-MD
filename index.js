import { makeWASocket, useMultiFileAuthState, DisconnectReason, fetchLatestWaWebVersion, downloadMediaMessage, Browsers } from '@whiskeysockets/baileys';
import readline from 'readline';
import pino from 'pino';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import cron from 'node-cron';
import axios from 'axios';
import { loadHooks } from './hooks/loader.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const data = 'sessionData';
const projectsFile = path.join(__dirname, 'data', 'projects.json');
const iaStateFile = path.join(__dirname, 'data', 'ia-state.json');
const sentCacheFile = path.join(__dirname, 'data', 'sent_cache.json');
const welcomeFile = path.join(__dirname, 'data', 'welcome.json');
const botConfigFile = path.join(__dirname, 'data', 'bot-config.json');
const aliasesFile = path.join(__dirname, 'data', 'aliases.json');
const sudoFile = path.join(__dirname, 'data', 'sudo.json');
const restartMessageFile = path.join(__dirname, 'data', 'restart-message.json');
const cooldownFile = path.join(__dirname, 'data', 'pairing-cooldown.json');
const NEWSLETTER_TARGET = '120363422227312356@newsletter';
const restartFlag = path.join(__dirname, 'restart.flag');
const tempDir = path.join(__dirname, 'temp');
const commandsDir = path.join(__dirname, 'commands');
const OWNER_NUMBER = '243833389567';
const PAIRING_COOLDOWN_MS = 60 * 60 * 1000;

if (!fs.existsSync(path.join(__dirname, 'data'))) {
    fs.mkdirSync(path.join(__dirname, 'data'), { recursive: true });
}

if (!fs.existsSync(tempDir)) {
    fs.mkdirSync(tempDir, { recursive: true });
}

if (!fs.existsSync(commandsDir)) {
    fs.mkdirSync(commandsDir, { recursive: true });
}

if (!fs.existsSync(path.join(__dirname, 'hooks'))) {
    fs.mkdirSync(path.join(__dirname, 'hooks'), { recursive: true });
}

if (!fs.existsSync(projectsFile)) {
    fs.writeFileSync(projectsFile, JSON.stringify({ projects: [] }, null, 2));
}

if (!fs.existsSync(iaStateFile)) {
    fs.writeFileSync(iaStateFile, JSON.stringify({ enabled: false }, null, 2));
}

if (!fs.existsSync(welcomeFile)) {
    fs.writeFileSync(welcomeFile, JSON.stringify({}, null, 2));
}

if (!fs.existsSync(botConfigFile)) {
    fs.writeFileSync(botConfigFile, JSON.stringify({ mode: 'public', prefix: '.' }, null, 2));
}

if (!fs.existsSync(aliasesFile)) {
    fs.writeFileSync(aliasesFile, JSON.stringify({}, null, 2));
}

if (!fs.existsSync(sudoFile)) {
    fs.writeFileSync(sudoFile, JSON.stringify({ sudoers: {} }, null, 2));
}

function loadProjects() {
    try {
        const data = fs.readFileSync(projectsFile, 'utf8');
        return JSON.parse(data);
    } catch {
        return { projects: [] };
    }
}

function saveProjects(data) {
    fs.writeFileSync(projectsFile, JSON.stringify(data, null, 2));
}

function loadIaState() {
    try {
        const data = fs.readFileSync(iaStateFile, 'utf8');
        return JSON.parse(data);
    } catch {
        return { enabled: false };
    }
}

function saveIaState(state) {
    fs.writeFileSync(iaStateFile, JSON.stringify(state, null, 2));
}

function loadWelcome() {
    try {
        return JSON.parse(fs.readFileSync(welcomeFile, 'utf8'));
    } catch {
        return {};
    }
}

function saveWelcome(data) {
    fs.writeFileSync(welcomeFile, JSON.stringify(data, null, 2));
}

function loadBotConfig() {
    try {
        return JSON.parse(fs.readFileSync(botConfigFile, 'utf8'));
    } catch {
        return { mode: 'public', prefix: '.' };
    }
}

function loadAliases() {
    try {
        return JSON.parse(fs.readFileSync(aliasesFile, 'utf8'));
    } catch {
        return {};
    }
}

function loadSudo() {
    try {
        return JSON.parse(fs.readFileSync(sudoFile, 'utf8'));
    } catch {
        return { sudoers: {} };
    }
}

function loadSentCache() {
    try {
        if (fs.existsSync(sentCacheFile)) {
            const data = fs.readFileSync(sentCacheFile, 'utf8');
            const parsed = JSON.parse(data);
            return new Set(parsed);
        }
    } catch (error) {
        console.error('Error loading sent cache:', error);
    }
    return new Set();
}

function saveSentCache(cache) {
    try {
        fs.writeFileSync(sentCacheFile, JSON.stringify(Array.from(cache)), null, 2);
    } catch (error) {
        console.error('Error saving sent cache:', error);
    }
}

function loadCooldown() {
    try {
        if (fs.existsSync(cooldownFile)) {
            return JSON.parse(fs.readFileSync(cooldownFile, 'utf8'));
        }
    } catch {}
    return { until: 0 };
}

function saveCooldown(obj) {
    try {
        fs.writeFileSync(cooldownFile, JSON.stringify(obj, null, 2));
    } catch {}
}

function isCooldownActive() {
    const cd = loadCooldown();
    return cd.until && Date.now() < cd.until;
}

function startCooldown() {
    saveCooldown({ until: Date.now() + PAIRING_COOLDOWN_MS });
}

function clearCooldown() {
    saveCooldown({ until: 0 });
}

export async function loadAllCommands() {
    const commands = {};
    try {
        const files = fs.readdirSync(commandsDir).filter(f => f.endsWith('.js'));
        for (const file of files) {
            const name = file.replace('.js', '');
            try {
                const mod = await import(`file://${path.join(commandsDir, file)}`);
                if (mod.default && mod.meta) {
                    commands[name] = {
                        name,
                        default: mod.default,
                        meta: mod.meta
                    };
                    console.log(`✅ Commande chargée: ${name}`);
                } else if (mod.default) {
                    commands[name] = {
                        name,
                        default: mod.default,
                        meta: {
                            name,
                            description: 'Aucune description',
                            usage: `.${name}`,
                            category: 'Général'
                        }
                    };
                    console.log(`✅ Commande chargée (sans meta): ${name}`);
                }
            } catch (err) {
                console.error(`❌ Erreur chargement commande ${file}:`, err.message);
            }
        }
    } catch (err) {
        console.error('Error loading commands:', err);
    }
    return commands;
}

let isProcessingAI = false;

async function handleAIResponse(query) {
    if (!query) return null;
    if (isProcessingAI) return '⏳ Une requête est déjà en cours, veuillez patienter...';
    
    isProcessingAI = true;
    
    try {
        const url = 'https://digital-post-api.vercel.app/api/azyrion';
        const response = await axios.get(url, {
            params: { question: query }
        });
        
        return response.data.answer || "Je n'ai pas pu générer une réponse. Veuillez reformuler votre question.";

    } catch (error) {
        console.error('AI Error:', error.message);
        return '❌ Désolé, je n\'ai pas pu traiter votre demande. Veuillez réessayer plus tard.';
    } finally {
        isProcessingAI = false;
    }
}

export async function sendMediaFromBuffer(sock, to, buffer, type, content, mediaData = null) {
    if (type === 'image') {
        await sock.sendMessage(to, {
            image: buffer,
            caption: content || mediaData?.caption || '',
            mimetype: mediaData?.mimetype || 'image/jpeg'
        });
    } else if (type === 'video') {
        await sock.sendMessage(to, {
            video: buffer,
            caption: content || mediaData?.caption || '',
            mimetype: mediaData?.mimetype || 'video/mp4'
        });
    } else if (type === 'audio') {
        await sock.sendMessage(to, {
            audio: buffer,
            mimetype: mediaData?.mimetype || 'audio/mp4',
            ptt: mediaData?.ptt || false
        });
    } else if (type === 'document') {
        await sock.sendMessage(to, {
            document: buffer,
            caption: content || mediaData?.caption || '',
            mimetype: mediaData?.mimetype || 'application/pdf',
            fileName: mediaData?.filename || 'document'
        });
    }
}

export async function sendPost(sock, newsletter, content, mediaData = null) {
    if (mediaData && mediaData.buffer) {
        try {
            await sendMediaFromBuffer(sock, newsletter, mediaData.buffer, mediaData.type, content, mediaData);
        } catch (error) {
            console.error('Error sending buffered media:', error);
            await sock.sendMessage(newsletter, { text: content || '📎 Média non disponible' });
        }
    } else if (mediaData && mediaData.path && fs.existsSync(mediaData.path)) {
        try {
            const buffer = fs.readFileSync(mediaData.path);
            await sendMediaFromBuffer(sock, newsletter, buffer, mediaData.type, content, mediaData);
            fs.unlinkSync(mediaData.path);
        } catch (error) {
            console.error('Error sending media from path:', error);
            await sock.sendMessage(newsletter, { text: content || '📎 Média non disponible' });
        }
    } else if (mediaData && mediaData.message) {
        try {
            const buffer = await downloadMediaMessage(
                mediaData.message,
                'buffer',
                { logger: console },
                { logger: console, reuploadRequest: sock.updateMediaMessage }
            );
            await sendMediaFromBuffer(sock, newsletter, buffer, mediaData.type, content, mediaData);
        } catch (error) {
            console.error('Error sending media:', error);
            await sock.sendMessage(newsletter, { text: content || '📎 Média non disponible' });
        }
    } else {
        await sock.sendMessage(newsletter, { text: content });
    }
}

let scheduledPostsCache = loadSentCache();
let isChecking = false;
let lastCheckTime = 0;

export async function checkScheduledPosts(sock) {
    if (isChecking) return;
    isChecking = true;
    
    try {
        const data = loadProjects();
        const now = new Date();
        let modified = false;

        for (const project of data.projects) {
            for (const post of project.posts) {
                if (post.status === 'pending' && post.scheduledAt) {
                    const scheduledTime = new Date(post.scheduledAt);
                    const diffSec = (scheduledTime - now) / 1000;
                    
                    if (diffSec <= 0) {
                        const cacheKey = `${project.newsletter}_${post.id}`;
                        
                        if (scheduledPostsCache.has(cacheKey)) {
                            continue;
                        }
                        
                        try {
                            if (post.media) {
                                await sendPost(sock, project.newsletter, post.content, post.media);
                            } else {
                                await sock.sendMessage(project.newsletter, { text: post.content });
                            }
                            
                            post.status = 'sent';
                            post.sentAt = now.toISOString();
                            modified = true;
                            
                            scheduledPostsCache.add(cacheKey);
                            saveSentCache(scheduledPostsCache);
                            
                            console.log(`✅ Post envoyé à ${project.newsletter}`);
                        } catch (error) {
                            console.error('❌ Échec envoi post:', error);
                        }
                    }
                }
            }
        }

        if (modified) {
            saveProjects(data);
        }
    } catch (error) {
        console.error('Error checking scheduled posts:', error);
    } finally {
        isChecking = false;
        lastCheckTime = Date.now();
    }
}

export async function forceCheckScheduledPosts(sock) {
    console.log('🔴 FORCE CHECK: Vérification des posts en attente...');
    await checkScheduledPosts(sock);
}

function extractBody(message) {
    if (!message) return '';
    if (message.conversation) return message.conversation;
    if (message.extendedTextMessage?.text) return message.extendedTextMessage.text;
    if (message.imageMessage?.caption) return message.imageMessage.caption;
    if (message.videoMessage?.caption) return message.videoMessage.caption;
    if (message.documentMessage?.caption) return message.documentMessage.caption;
    if (message.senderKeyDistributionMessage) {
        return extractBody(message.senderKeyDistributionMessage);
    }
    if (message.ephemeralMessage?.message) {
        return extractBody(message.ephemeralMessage.message);
    }
    if (message.viewOnceMessage?.message) {
        return extractBody(message.viewOnceMessage.message);
    }
    if (message.viewOnceMessageV2?.message) {
        return extractBody(message.viewOnceMessageV2.message);
    }
    if (message.viewOnceMessageV2Extension?.message) {
        return extractBody(message.viewOnceMessageV2Extension.message);
    }
    return '';
}

const groupMetadataCache = new Map();

async function getGroupMetadata(sock, groupJid) {
    const cached = groupMetadataCache.get(groupJid);
    if (cached && Date.now() - cached.timestamp < 300000) {
        return cached.data;
    }
    try {
        const data = await sock.groupMetadata(groupJid);
        groupMetadataCache.set(groupJid, { data, timestamp: Date.now() });
        return data;
    } catch {
        return cached ? cached.data : null;
    }
}

async function resolveSender(sock, messages, from, isGroup) {
    let sender = messages.key.participant || messages.key.remoteJid;
    if (isGroup && (sender.endsWith('@lid') || from.endsWith('@lid'))) {
        try {
            const metadata = await getGroupMetadata(sock, from);
            if (metadata) {
                const target = sender.endsWith('@lid') ? sender : from;
                const participant = metadata.participants.find(p => 
                    p.id === target || p.lid === target || p.jid === target
                );
                if (participant) {
                    if (participant.jid) sender = participant.jid;
                    else if (participant.id && !participant.id.endsWith('@lid')) sender = participant.id;
                }
            }
        } catch (e) {
            console.error('Erreur résolution sender:', e.message);
        }
    }
    if (sender.endsWith('@lid')) {
        try {
            const onWa = await sock.onWhatsApp(sender);
            if (onWa && onWa.length > 0 && onWa[0].jid) {
                sender = onWa[0].jid;
            }
        } catch (e) {}
    }
    return sender;
}

async function handleGroupParticipantsUpdate(sock, update) {
    try {
        const groupJid = update.id;
        const welcomeData = loadWelcome();
        const cfg = welcomeData[groupJid];

        if (update.action === 'add') {
            if (!cfg || !cfg.enabled) return;

            let groupName = 'le groupe';
            let memberCount = 0;
            try {
                const metadata = await getGroupMetadata(sock, groupJid);
                if (metadata) {
                    groupName = metadata.subject || groupName;
                    memberCount = metadata.participants.length;
                }
            } catch (e) {
                console.error('Erreur metadata welcome:', e.message);
            }

            const defaultMsg = `╔═══════════════════════════╗
   👋 *BIENVENUE*
╚═══════════════════════════╝

🎉 Salut {user} !
Bienvenue dans *{group}*

📊 Tu es le membre n°{count}
💜 Créé par DIGITAL CREW 243
> VØRΞXIA | YOUR DIGITAL ASSISTANT`;

            const template = cfg.message || defaultMsg;

            for (const participant of update.participants) {
                const text = template
                    .replace(/{user}/g, `@${participant.split('@')[0]}`)
                    .replace(/{group}/g, groupName)
                    .replace(/{count}/g, String(memberCount));
                try {
                    await sock.sendMessage(groupJid, {
                        text,
                        mentions: [participant]
                    });
                } catch (err) {
                    console.error('Erreur envoi welcome:', err.message);
                }
            }
        } else if (update.action === 'remove') {
            if (!cfg || !cfg.goodbyeEnabled) return;

            let groupName = 'le groupe';
            try {
                const metadata = await getGroupMetadata(sock, groupJid);
                if (metadata) groupName = metadata.subject || groupName;
            } catch (e) {}

            const defaultMsg = `╔═════════════════════════╗
   👋 *AU REVOIR*
╚═════════════════════════╝

😢 {user} a quitté *{group}*

💜 Créé par DIGITAL CREW 243
> VØRΞXIA | YOUR DIGITAL ASSISTANT`;

            const template = cfg.goodbyeMessage || defaultMsg;

            for (const participant of update.participants) {
                const text = template
                    .replace(/{user}/g, `@${participant.split('@')[0]}`)
                    .replace(/{group}/g, groupName);
                try {
                    await sock.sendMessage(groupJid, {
                        text,
                        mentions: [participant]
                    });
                } catch (err) {
                    console.error('Erreur envoi goodbye:', err.message);
                }
            }
        }
    } catch (e) {
        console.error('Erreur group-participants.update:', e.message);
    }
}

function isViewOnceMessage(rawMsg) {
    if (!rawMsg) return false;
    if (rawMsg.viewOnceMessageV2 || rawMsg.viewOnceMessageV2Extension || rawMsg.viewOnceMessage) return true;
    if (rawMsg.imageMessage?.viewOnce || rawMsg.videoMessage?.viewOnce || rawMsg.audioMessage?.viewOnce) return true;
    const inner = rawMsg.ephemeralMessage?.message;
    if (inner && isViewOnceMessage(inner)) return true;
    const docInner = rawMsg.documentWithCaptionMessage?.message;
    if (docInner && isViewOnceMessage(docInner)) return true;
    return false;
}

async function handleMessage(sock, msg, commands, hooks) {
    try {
        const messages = msg.messages[0];
        if (!messages || !messages.message) return;

        const from = messages.key.remoteJid;
        if (!from) return;
        if (from === 'status@broadcast') return;

        const botConfig = loadBotConfig();
        const currentPrefix = botConfig.prefix || '.';

        if (messages.key.fromMe) {
            const bodyCheck = extractBody(messages.message);
            if (!bodyCheck || !bodyCheck.startsWith(currentPrefix)) return;
        }

        const isGroup = from.endsWith('@g.us');
        const isNewsletter = from.endsWith('@newsletter');
        const sender = await resolveSender(sock, messages, from, isGroup);
        
        const senderNumber = sender.split('@')[0].split(':')[0];
        const isOwner = senderNumber === OWNER_NUMBER;

        const sudoData = loadSudo();
        const isSudoer = !!sudoData.sudoers[senderNumber];

        if (botConfig.mode === 'private' && !isOwner && !isSudoer) {
            return;
        }

        if (isViewOnceMessage(messages.message) && hooks && hooks.length > 0) {
            const preCtx = { sock, from, sender, isGroup, isNewsletter, messages, body: '', isOwner, isSudoer, botConfig, commands };
            for (const hook of hooks) {
                try {
                    await hook.execute(preCtx);
                } catch (e) {
                    console.error('Erreur hook view-once:', e.message);
                }
            }
        }

        const body = extractBody(messages.message);

        if (!body) return;

        const context = { sock, from, sender, isGroup, isNewsletter, messages, body, isOwner, isSudoer, botConfig, commands };

        if (hooks && hooks.length > 0) {
            for (const hook of hooks) {
                try {
                    const handled = await hook.execute(context);
                    if (handled === true) return;
                } catch (e) {
                    console.error(`Erreur hook ${hook.file}:`, e.message);
                }
            }
        }

        console.log(`📨 ${isGroup ? 'Groupe' : isNewsletter ? 'Chaîne' : 'Privé'} (${from}): ${body.substring(0, 50)}`);

        const iaState = loadIaState();
        if (iaState.enabled && body.startsWith('Azyrion')) {
            await sock.sendPresenceUpdate('composing', from);
            const aiResponse = await handleAIResponse(body.replace('Azyrion', '').trim());
            if (aiResponse) {
                await sock.sendPresenceUpdate('paused', from);
                await sock.sendMessage(from, { text: aiResponse });
                return;
            }
        }

        if (!body.startsWith(currentPrefix)) return;

        const args = body.slice(currentPrefix.length).trim().split(/ +/);
        let commandName = args.shift().toLowerCase();

        const aliases = loadAliases();
        if (aliases[commandName]) {
            commandName = aliases[commandName];
        }

        const command = commands[commandName];

        if (!command) {
            await sock.sendMessage(from, { text: `❌ Commande introuvable. Utilisez ${currentPrefix}menu pour voir la liste.` });
            return;
        }

        if (isSudoer && !isOwner) {
            const perms = sudoData.sudoers[senderNumber];
            if (perms.denied.includes(commandName)) {
                await sock.sendMessage(from, { text: `❌ Le propriétaire vous a interdit l'utilisation de la commande *${commandName}*.` });
                return;
            }
            if (perms.allowed.length > 0 && !perms.allowed.includes(commandName)) {
                await sock.sendMessage(from, { text: `❌ Vous n'avez pas la permission d'utiliser la commande *${commandName}*.` });
                return;
            }
        }

        console.log(`🎯 Commande exécutée: ${commandName}`);

        await command.default(sock, from, args, sender, isGroup, isNewsletter, messages, commands);

    } catch (error) {
        console.error('Error handling message:', error);
        try {
            const from = msg.messages[0]?.key?.remoteJid;
            if (from) {
                await sock.sendMessage(from, { text: '❌ Erreur lors du traitement de la commande' });
            }
        } catch (e) {}
    }
}

async function connectToWhatsapp() {
    if (isCooldownActive()) {
        const cd = loadCooldown();
        const remaining = Math.ceil((cd.until - Date.now()) / 60000);
        console.log(`⏸️ Cooldown actif, réessai dans ${remaining} min. Arrêt du bot.`);
        process.exit(0);
    }

    const { version, isLatest } = await fetchLatestWaWebVersion();
    console.log(`📡 WhatsApp Web version: ${version.join('.')} (latest: ${isLatest})`);

    const { state, saveCreds } = await useMultiFileAuthState(data);

    const sock = makeWASocket({
        version: version,
        auth: state,
        browser: ['Ubuntu', 'Chrome', '20.0.04'],
        printQRInTerminal: false,
        syncFullHistory: true,
        markOnlineOnConnect: true,
        logger: pino({ level: 'silent' }),
        keepAliveIntervalMs: 10000,
        connectTimeoutMs: 60000,
        generateHighQualityLinkPreview: true,
        getMessage: async (key) => {
            const projectData = loadProjects();
            for (const project of projectData.projects) {
                for (const post of project.posts) {
                    if (post.media && post.media.message && post.media.message.key && post.media.message.key.id === key.id) {
                        return post.media.message.message;
                    }
                }
            }
            try {
                const { getCachedViewOnce } = await import('./hooks/viewonce.js');
                const cached = getCachedViewOnce(key.id);
                if (cached) {
                    return { [cached.mtype]: { caption: cached.caption || '', viewOnce: true } };
                }
            } catch (e) {}
            return { conversation: '' };
        }
    });

    sock.ev.on('creds.update', saveCreds);

    let pairingRequested = false;

    sock.ev.on('connection.update', async (update) => {
        const { connection, lastDisconnect, qr } = update;

        if (qr && !state.creds.registered && !pairingRequested) {
            pairingRequested = true;
            try {
                const number = OWNER_NUMBER;
                console.log(`🔄 Requesting pairing code for ${number}`);
                const code = await sock.requestPairingCode(number, 'DIGIXBOT');
                console.log('📲 Pairing Code:', code);
            } catch (e) {
                console.error('❌ Error while requesting pairing code:', e.message);
                if (/rate-overlimit|429/i.test(e.message)) {
                    startCooldown();
                    console.log('⏸️ Cooldown 60 min activé. Arrêt du bot.');
                    process.exit(0);
                }
            }
        }

        if (connection === 'close') {
            const statusCode = lastDisconnect?.error?.output?.statusCode;
            const reason = lastDisconnect?.error?.toString() || 'unknown';
            console.log('❌ Disconnected:', reason, 'StatusCode:', statusCode);
            if (isCooldownActive()) {
                console.log('⏸️ Cooldown actif, pas de reconnexion.');
                return;
            }
            const shouldReconnect = statusCode !== DisconnectReason.loggedOut && reason !== 'unknown';
            if (shouldReconnect) {
                console.log('🔄 Reconnecting in 5 seconds...');
                setTimeout(() => connectToWhatsapp(), 5000);
            } else {
                console.log('🚫 Logged out permanently.');
            }
        } else if (connection === 'connecting') {
            console.log('⏳ Connecting...');
        } else if (connection === 'open') {
            console.log('✅ WhatsApp connection established!');
            clearCooldown();

            if (fs.existsSync(restartFlag)) {
                fs.unlinkSync(restartFlag);
                try {
                    if (fs.existsSync(restartMessageFile)) {
                        const msgData = JSON.parse(fs.readFileSync(restartMessageFile, 'utf8'));
                        fs.unlinkSync(restartMessageFile);
                        if (msgData.chatId && msgData.text) {
                            await sock.sendMessage(msgData.chatId, { text: msgData.text });
                        }
                    } else {
                        await sock.sendMessage('243833389567@s.whatsapp.net', {
                            text: '🔄 *Bot redémarré avec succès !*\n\n✅ VØRΞXIA est de nouveau en ligne.'
                        });
                    }
                } catch (e) {
                    console.error('Erreur lecture message redémarrage:', e.message);
                }
            }

            const allCommands = await loadAllCommands();
            const allHooks = await loadHooks();
            console.log(`📚 ${Object.keys(allCommands).length} commandes chargées, 🪝 ${allHooks.length} hooks chargés.`);

            try {
                const chatId = '243833389567@s.whatsapp.net';
                const imagePath = path.join(__dirname, 'assets', 'welcome.jpg');
                const imageUrl = 'https://files.catbox.moe/akpmey.png';

                const messageText = `
✦ VØRΞXIA ✦
CONNEXION ÉTABLIE !
━━━━━━━━━━━━━━━━━━
🤖 VØRΞXIA est maintenant en ligne !
Salut la communauté ! 👋
Je suis VØRΞXIA, votre bot WhatsApp développé par Digital Crew 243.
━━━━━━━━━━━━━━━━━━
⚡ Je suis connecté et prêt à vous accompagner avec mes différentes fonctionnalités.
━━━━━━━━━━━━━━━━━━
🚀 CE QUI VOUS ATTEND :
🛠️ Commandes et outils pratiques
🎨 Création et divertissement
🤖 Assistance intelligente
⚙️ Automatisation et fonctionnalités utiles
🔥 Des nouveautés régulièrement !
🌐 REJOIGNEZ NOTRE COMMUNAUTÉ
━━━━━━━━━━━━━━━━━━
👥 Groupe Support :
https://chat.whatsapp.com/Kiz7Rx4ncndCaPStWmhhh5

📢 Chaîne officielle :
https://whatsapp.com/channel/0029VbBT7FdLCoX1TDyQQb1B
━━━━━━━━━━━━━━━━━━
> 💜 Créé avec passion par DIGITAL CREW 243
> Innovate • Automate • Simplify
> VØRΞXIA | YOUR DIGITAL ASSISTANT
                `;

                if (fs.existsSync(imagePath)) {
                    await sock.sendMessage(chatId, {
                        image: { url: imagePath },
                        caption: messageText,
                        footer: '💻 Powered by VØRΞXIA',
                    });
                } else {
                    await sock.sendMessage(chatId, {
                        image: { url: imageUrl },
                        caption: messageText,
                        footer: '💻 Powered by VØRΞXIA',
                    });
                }

                console.log('📩 Welcome message sent successfully!');

                try {
                    await sock.newsletterFollow(NEWSLETTER_TARGET);
                    await sock.sendMessage(NEWSLETTER_TARGET, { 
                        text: '🤖 *VØRΞXIA* est en ligne et prêt à vous accompagner !' 
                    });
                } catch (followError) {
                    console.error('❌ Error following newsletter:', followError);
                }

            } catch (err) {
                console.error('❌ Error sending welcome message:', err);
            }

            sock.ev.on('messages.upsert', async (msg) => handleMessage(sock, msg, allCommands, allHooks));
            sock.ev.on('group-participants.update', async (update) => handleGroupParticipantsUpdate(sock, update));

            setTimeout(async () => {
                await forceCheckScheduledPosts(sock);
            }, 3000);

            setInterval(async () => {
                await checkScheduledPosts(sock);
            }, 60000);

            console.log('⏰ Scheduler started (checking every 60 seconds)');
        }
    });

    return sock;
}

async function startBot() {
    try {
        console.log('🚀 Starting VØRΞXIA...');
        await connectToWhatsapp();
    } catch (error) {
        console.error('❌ Failed to start bot:', error);
        process.exit(1);
    }
}

startBot();