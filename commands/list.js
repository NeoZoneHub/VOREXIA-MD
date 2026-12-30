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

export const meta = {
    name: 'list',
    description: 'Affiche la liste des projets et publications programmées',
    usage: '.list',
    category: 'Publication'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        const data = loadProjects();

        if (data.projects.length === 0) {
            await sock.sendMessage(from, { text: '📭 Aucun projet configuré. Utilisez .config.' });
            return;
        }

        let response = '╔══════════════════════════════════╗\n';
        response += '   📋 *LISTE DES PROJETS*\n';
        response += '╚══════════════════════════════════╝\n\n';

        for (const project of data.projects) {
            const total = project.posts.length;
            const pending = project.posts.filter(p => p.status === 'pending').length;
            const sent = project.posts.filter(p => p.status === 'sent').length;

            response += `📌 *${project.name}*\n`;
            response += `   🆔 ${project.newsletter}\n`;
            response += `   📊 Total: ${total} | ⏳ En attente: ${pending} | ✅ Envoyés: ${sent}\n\n`;

            const recent = project.posts.slice(-3);
            for (const post of recent) {
                const status = post.status === 'pending' ? '⏳' : '✅';
                const date = post.scheduledAt || post.sentAt;
                const dateStr = date ? new Date(date).toLocaleString('fr-FR') : 'N/A';
                const mediaInfo = post.media ? ` [${post.media.type}]` : '';
                response += `   ${status} ${post.content.substring(0, 30)}${post.content.length > 30 ? '...' : ''}${mediaInfo}\n`;
                response += `   📅 ${dateStr}\n\n`;
            }

            if (project.posts.length > 3) {
                response += `   ... et ${project.posts.length - 3} autres publications\n\n`;
            }
        }

        response += '╔══════════════════════════════════╗\n';
        response += '💡 *.delete* pour supprimer\n';
        response += '╚══════════════════════════════════╝';

        await sock.sendMessage(from, { text: response });
    } catch (error) {
        console.error('Erreur list:', error);
        await sock.sendMessage(from, { text: '❌ Erreur lors de la récupération' });
    }
}