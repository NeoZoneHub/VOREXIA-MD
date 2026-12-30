import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { downloadMediaMessage } from '@whiskeysockets/baileys';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectsFile = path.join(__dirname, '..', 'data', 'projects.json');
const tempDir = path.join(__dirname, '..', 'temp');

if (!fs.existsSync(tempDir)) {
    fs.mkdirSync(tempDir, { recursive: true });
}

function loadProjects() {
    try {
        return JSON.parse(fs.readFileSync(projectsFile, 'utf8'));
    } catch {
        return { projects: [] };
    }
}

function saveProjects(data) {
    fs.writeFileSync(projectsFile, JSON.stringify(data, null, 2));
}

async function downloadQuotedMedia(sock, quotedMsg) {
    const mediaTypes = ['imageMessage', 'videoMessage', 'audioMessage', 'documentMessage'];
    const type = Object.keys(quotedMsg).find(k => mediaTypes.includes(k));
    if (!type) return null;
    try {
        const buffer = await downloadMediaMessage(
            { message: quotedMsg },
            'buffer',
            { logger: console },
            { logger: console, reuploadRequest: sock.updateMediaMessage }
        );
        const m = quotedMsg[type];
        const result = {
            type: type.replace('Message', ''),
            buffer,
            caption: m.caption || '',
            mimetype: m.mimetype || 'application/octet-stream',
            filename: m.fileName || 'file',
            ptt: m.ptt || false
        };
        if (result.type === 'document' && !result.filename) {
            result.filename = 'document';
        }
        return result;
    } catch (err) {
        console.error('Erreur téléchargement média cité:', err);
        return null;
    }
}

const userStates = {};

export const meta = {
    name: 'post',
    description: 'Crée et publie un post (texte, image, vidéo, audio, document)',
    usage: '.post ou répondre à un média avec .post',
    category: 'Publication'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        const data = loadProjects();

        if (data.projects.length === 0) {
            await sock.sendMessage(from, { text: '❌ Aucun projet configuré. Utilisez .config d\'abord.' });
            return;
        }

        const ctx = messages.message?.extendedTextMessage?.contextInfo
                  || messages.message?.imageMessage?.contextInfo
                  || messages.message?.videoMessage?.contextInfo
                  || messages.message?.audioMessage?.contextInfo
                  || messages.message?.documentMessage?.contextInfo;
        const quotedMsg = ctx?.quotedMessage;

        if (!userStates[from]) {
            let mediaData = null;
            let content = '';

            if (quotedMsg) {
                if (quotedMsg.conversation || quotedMsg.extendedTextMessage) {
                    content = quotedMsg.conversation || quotedMsg.extendedTextMessage.text || '';
                } else {
                    await sock.sendMessage(from, { text: '📥 Téléchargement du média en cours...' });
                    mediaData = await downloadQuotedMedia(sock, quotedMsg);
                    if (!mediaData) {
                        await sock.sendMessage(from, { text: '❌ Impossible de télécharger le média. Réessayez.' });
                        return;
                    }
                    content = mediaData.caption || '';
                }
            }

            if (data.projects.length === 1) {
                userStates[from] = {
                    step: mediaData ? 'waiting_schedule' : 'waiting_content',
                    projectId: data.projects[0].id,
                    content,
                    mediaData
                };

                if (mediaData) {
                    await sock.sendMessage(from, {
                        text: `📝 *Publication avec média*\nProjet: ${data.projects[0].name}\n📎 Type: ${mediaData.type}\n${content ? `📝 Légende: ${content.substring(0, 50)}${content.length > 50 ? '...' : ''}\n` : ''}\nVoulez-vous publier :\n1️⃣ Maintenant\n2️⃣ Plus tard\n\nRépondez 1 ou 2 :`
                    });
                } else {
                    await sock.sendMessage(from, {
                        text: `📝 *Nouvelle publication*\nProjet: ${data.projects[0].name}\n\nEntrez le *contenu* du message :\n💡 Vous pouvez aussi répondre à une image/vidéo/audio pour l'inclure.`
                    });
                }
                return;
            }

            let list = '📋 *Choisissez un projet*\n\n';
            data.projects.forEach((p, i) => {
                const count = p.posts.filter(x => x.status === 'pending').length;
                list += `${i + 1}. ${p.name} (${count}/5 en attente)\n`;
            });
            list += '\nRépondez avec le numéro du projet :';

            userStates[from] = { step: 'select_project', mediaData, content };
            await sock.sendMessage(from, { text: list });
            return;
        }

        const state = userStates[from];

        if (state.step === 'select_project') {
            const idx = parseInt(args[0]) - 1;
            if (isNaN(idx) || idx < 0 || idx >= data.projects.length) {
                await sock.sendMessage(from, { text: '❌ Numéro invalide. Répondez avec le numéro du projet.' });
                return;
            }

            const project = data.projects[idx];
            if (project.posts.filter(p => p.status === 'pending').length >= 5) {
                await sock.sendMessage(from, { text: `❌ Le projet "${project.name}" a déjà 5 publications en attente.` });
                delete userStates[from];
                return;
            }

            state.projectId = project.id;
            state.step = state.mediaData ? 'waiting_schedule' : 'waiting_content';

            if (state.mediaData) {
                await sock.sendMessage(from, {
                    text: `📝 *Publication avec média*\nProjet: ${project.name}\n📎 Type: ${state.mediaData.type}\n${state.content ? `📝 Légende: ${state.content.substring(0, 50)}${state.content.length > 50 ? '...' : ''}\n` : ''}\nVoulez-vous publier :\n1️⃣ Maintenant\n2️⃣ Plus tard\n\nRépondez 1 ou 2 :`
                });
            } else {
                await sock.sendMessage(from, {
                    text: `📝 *Nouvelle publication*\nProjet: ${project.name}\n\nEntrez le *contenu* du message :`
                });
            }
            return;
        }

        if (state.step === 'waiting_content') {
            const content = args.join(' ');
            if (!content && !state.mediaData) {
                await sock.sendMessage(from, { text: '❌ Veuillez entrer un contenu valide.' });
                return;
            }

            state.content = content || state.mediaData?.caption || '';
            state.step = 'waiting_schedule';

            await sock.sendMessage(from, {
                text: `📝 Contenu: ${state.content.substring(0, 50)}${state.content.length > 50 ? '...' : ''}${state.mediaData ? `\n📎 Média: ${state.mediaData.type}` : ''}\n\nVoulez-vous publier :\n1️⃣ Maintenant\n2️⃣ Plus tard\n\nRépondez 1 ou 2 :`
            });
            return;
        }

        if (state.step === 'waiting_schedule') {
            const choice = args[0];

            if (choice === '1') {
                try {
                    const data2 = loadProjects();
                    const proj = data2.projects.find(p => p.id === state.projectId);
                    if (proj) {
                        const { sendPost } = await import('../index.js');
                        await sendPost(sock, proj.newsletter, state.content, state.mediaData);
                        proj.posts.push({
                            id: Date.now().toString(),
                            content: state.content,
                            media: state.mediaData ? {
                                type: state.mediaData.type,
                                caption: state.mediaData.caption,
                                mimetype: state.mediaData.mimetype,
                                filename: state.mediaData.filename,
                                ptt: state.mediaData.ptt
                            } : null,
                            status: 'sent',
                            sentAt: new Date().toISOString()
                        });
                        saveProjects(data2);
                    }
                    await sock.sendMessage(from, { text: '✅ Publication envoyée avec succès !' });
                    delete userStates[from];
                } catch (error) {
                    console.error('Erreur envoi post:', error);
                    await sock.sendMessage(from, { text: '❌ Erreur lors de l\'envoi de la publication.' });
                }
                return;
            }

            if (choice === '2') {
                state.step = 'waiting_datetime';
                await sock.sendMessage(from, {
                    text: '📅 Entrez la *date et l\'heure* de publication (format: YYYY-MM-DD HH:MM)\n\nExemple: 2026-08-30 15:30'
                });
                return;
            }

            await sock.sendMessage(from, { text: '❌ Choix invalide. Répondez avec 1 ou 2.' });
            return;
        }

        if (state.step === 'waiting_datetime') {
            const datetime = args.join(' ');
            const [datePart, timePart] = datetime.split(' ');

            if (!datePart || !timePart) {
                await sock.sendMessage(from, {
                    text: '❌ Format invalide. Utilisez: YYYY-MM-DD HH:MM\nExemple: 2026-08-30 15:30'
                });
                return;
            }

            const [year, month, day] = datePart.split('-').map(Number);
            const [hours, minutes] = timePart.split(':').map(Number);

            if ([year, month, day, hours, minutes].some(n => isNaN(n))) {
                await sock.sendMessage(from, {
                    text: '❌ Format invalide. Utilisez: YYYY-MM-DD HH:MM\nExemple: 2026-08-30 15:30'
                });
                return;
            }

            const scheduledTime = new Date(Date.UTC(year, month - 1, day, hours, minutes));

            if (isNaN(scheduledTime.getTime())) {
                await sock.sendMessage(from, { text: '❌ Date invalide.' });
                return;
            }

            if (scheduledTime <= new Date()) {
                await sock.sendMessage(from, { text: '❌ La date doit être dans le futur.' });
                return;
            }

            const data2 = loadProjects();
            const proj = data2.projects.find(p => p.id === state.projectId);
            if (proj) {
                proj.posts.push({
                    id: Date.now().toString(),
                    content: state.content,
                    media: state.mediaData ? {
                        type: state.mediaData.type,
                        buffer: state.mediaData.buffer,
                        caption: state.mediaData.caption,
                        mimetype: state.mediaData.mimetype,
                        filename: state.mediaData.filename,
                        ptt: state.mediaData.ptt
                    } : null,
                    status: 'pending',
                    scheduledAt: scheduledTime.toISOString()
                });
                saveProjects(data2);
            }

            const formattedDate = scheduledTime.toLocaleString('fr-FR', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });

            await sock.sendMessage(from, {
                text: `✅ Publication programmée avec succès !\n\n📝 Contenu: ${state.content.substring(0, 50)}${state.content.length > 50 ? '...' : ''}${state.mediaData ? `\n📎 Média: ${state.mediaData.type}` : ''}\n📅 Prévue le: ${formattedDate}\n\nLe bot publiera automatiquement à l'heure prévue.`
            });

            delete userStates[from];
        }

    } catch (error) {
        console.error('Erreur dans la commande post:', error);
        await sock.sendMessage(from, { text: '❌ Erreur lors de la création de la publication.' });
        delete userStates[from];
    }
}