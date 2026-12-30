import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectsFile = path.join(__dirname, '..', 'data', 'projects.json');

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

const userStates = {};

export const meta = {
    name: 'delete',
    description: 'Supprime un projet ou une publication en attente',
    usage: '.delete ou .delete post',
    category: 'Publication'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        const data = loadProjects();

        if (data.projects.length === 0) {
            await sock.sendMessage(from, { text: '📭 Aucun projet configuré.' });
            return;
        }

        if (!userStates[from]) {
            if (args[0] === 'post') {
                const userProjects = data.projects.filter(p => p.newsletter === from);
                if (userProjects.length === 0) {
                    await sock.sendMessage(from, { text: '❌ Aucun projet pour cette chaîne. Utilisez .delete pour supprimer un projet.' });
                    return;
                }
                const project = userProjects[0];
                const pending = project.posts.filter(p => p.status === 'pending');
                if (pending.length === 0) {
                    await sock.sendMessage(from, { text: '📭 Aucune publication en attente.' });
                    return;
                }
                let list = '📋 *Publications en attente*\n\n';
                pending.forEach((p, i) => {
                    list += `${i + 1}. ${p.content.substring(0, 30)}...\n📅 ${new Date(p.scheduledAt).toLocaleString('fr-FR')}\n\n`;
                });
                list += 'Répondez avec le numéro:';
                userStates[from] = { step: 'select_post', projectId: project.id };
                await sock.sendMessage(from, { text: list });
                return;
            }

            let list = '📋 *Projets disponibles*\n\n';
            data.projects.forEach((p, i) => {
                list += `${i + 1}. ${p.name} (${p.posts.length} publications)\n`;
            });
            list += '\nRépondez avec le numéro du projet à supprimer:';
            userStates[from] = { step: 'select_project' };
            await sock.sendMessage(from, { text: list });
            return;
        }

        const state = userStates[from];

        if (state.step === 'select_project') {
            const idx = parseInt(args[0]) - 1;
            if (isNaN(idx) || idx < 0 || idx >= data.projects.length) {
                await sock.sendMessage(from, { text: '❌ Numéro invalide' });
                return;
            }
            const project = data.projects[idx];
            state.projectId = project.id;
            state.step = 'confirm_delete';
            await sock.sendMessage(from, {
                text: `⚠️ *Confirmation*\n\nProjet: ${project.name}\nPublications: ${project.posts.length}\n\nTapez *.delete confirm* pour confirmer`
            });
            return;
        }

        if (state.step === 'confirm_delete' && args[0] === 'confirm') {
            const data2 = loadProjects();
            const idx = data2.projects.findIndex(p => p.id === state.projectId);
            if (idx !== -1) {
                const name = data2.projects[idx].name;
                data2.projects.splice(idx, 1);
                saveProjects(data2);
                await sock.sendMessage(from, { text: `✅ Projet "${name}" supprimé.` });
            }
            delete userStates[from];
            return;
        }

        if (state.step === 'select_post') {
            const idx = parseInt(args[0]) - 1;
            const data2 = loadProjects();
            const proj = data2.projects.find(p => p.id === state.projectId);
            if (!proj) {
                await sock.sendMessage(from, { text: '❌ Projet introuvable' });
                delete userStates[from];
                return;
            }
            const pending = proj.posts.filter(p => p.status === 'pending');
            if (isNaN(idx) || idx < 0 || idx >= pending.length) {
                await sock.sendMessage(from, { text: '❌ Numéro invalide' });
                return;
            }
            const toDelete = pending[idx];
            const realIdx = proj.posts.indexOf(toDelete);
            proj.posts.splice(realIdx, 1);
            saveProjects(data2);
            await sock.sendMessage(from, { text: '✅ Publication supprimée.' });
            delete userStates[from];
        }
    } catch (error) {
        console.error('Erreur delete:', error);
        await sock.sendMessage(from, { text: '❌ Erreur' });
        delete userStates[from];
    }
}