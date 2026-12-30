import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectsFile = path.join(__dirname, '..', 'data', 'projects.json');

function loadProjects() {
    try {
        return JSON.parse(fs.readFileSync(projectsFile, 'utf8'));
    } catch { return { projects: [] }; }
}

function saveProjects(data) {
    fs.writeFileSync(projectsFile, JSON.stringify(data, null, 2));
}

const userStates = {};

export const meta = {
    name: 'config',
    description: 'Configure un nouveau projet pour une chaîne',
    usage: '.config',
    category: 'Publication'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        if (!userStates[from]) {
            userStates[from] = { step: 'waiting_name' };
            await sock.sendMessage(from, { text: '📝 *Configuration*\n\nEntrez le *nom du projet* :' });
            return;
        }
        const state = userStates[from];
        if (state.step === 'waiting_name') {
            const name = args.join(' ');
            if (!name) { await sock.sendMessage(from, { text: '❌ Nom invalide' }); return; }
            state.name = name;
            state.step = 'waiting_newsletter';
            await sock.sendMessage(from, { text: `✅ Projet "${name}"\n\nMaintenant entrez le *JID de la chaîne* :` });
            return;
        }
        if (state.step === 'waiting_newsletter') {
            const newsletter = args[0];
            if (!newsletter || !newsletter.endsWith('@newsletter')) {
                await sock.sendMessage(from, { text: '❌ JID invalide (doit finir par @newsletter)' });
                return;
            }
            const data = loadProjects();
            if (data.projects.find(p => p.newsletter === newsletter)) {
                await sock.sendMessage(from, { text: '❌ Cette chaîne est déjà configurée' });
                delete userStates[from];
                return;
            }
            data.projects.push({
                id: Date.now().toString(),
                name: state.name,
                newsletter,
                posts: [],
                createdAt: new Date().toISOString()
            });
            saveProjects(data);
            await sock.sendMessage(from, { text: `✅ Projet "${state.name}" configuré avec succès !` });
            delete userStates[from];
        }
    } catch (error) {
        console.error('Error in config:', error);
        delete userStates[from];
    }
}