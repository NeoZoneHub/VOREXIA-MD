import axios from 'axios';

export const meta = {
    name: 'github',
    description: 'Recherche des dépôts ou des profils GitHub',
    usage: '.github <recherche> | .github user <pseudo>',
    category: 'Général'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        if (args.length === 0) {
            await sock.sendMessage(from, {
                text: `╔═════════════════════════════╗
   🐙 *RECHERCHE GITHUB*
╚═════════════════════════════╝

📌 *Utilisation:*

*.github <mot-clé>*
→ Recherche des dépôts

*.github user <pseudo>*
→ Affiche les infos d'un profil GitHub

💡 Exemples:
.github whatsapp bot
.github user torvalds`
            });
            return;
        }

        const headers = {
            'Accept': 'application/vnd.github+json',
            'User-Agent': 'NEXORA-MD'
        };

        if (args[0].toLowerCase() === 'user') {
            const username = args[1];
            if (!username) {
                await sock.sendMessage(from, { text: '❌ Utilisation: *.github user <pseudo>*' });
                return;
            }

            let userData;
            try {
                const res = await axios.get(`https://api.github.com/users/${username}`, { headers });
                userData = res.data;
            } catch (err) {
                if (err.response?.status === 404) {
                    await sock.sendMessage(from, { text: `❌ Utilisateur GitHub *${username}* introuvable.` });
                    return;
                }
                if (err.response?.status === 403) {
                    await sock.sendMessage(from, { text: '⚠️ Limite de requêtes GitHub atteinte. Réessayez dans une heure.' });
                    return;
                }
                throw err;
            }

            let reposData = [];
            try {
                const res = await axios.get(`https://api.github.com/users/${username}/repos?per_page=5&sort=updated`, { headers });
                reposData = res.data;
            } catch (e) {
                console.error('Erreur repos:', e.message);
            }

            let reposList = '';
            if (reposData.length > 0) {
                reposList = '\n\n📂 *Dépôts récents:*\n';
                reposData.forEach((r, i) => {
                    reposList += `${i + 1}. *${r.name}* ⭐ ${r.stargazers_count} 🍴 ${r.forks_count}\n`;
                    if (r.description) reposList += `   _${r.description.substring(0, 60)}${r.description.length > 60 ? '...' : ''}_\n`;
                });
            }

            const created = new Date(userData.created_at).toLocaleDateString('fr-FR');
            const profileText = `
╔═════════════════════════════╗
       🐙 *PROFIL GITHUB*
╚═════════════════════════════╝

👤 *Nom:* ${userData.name || userData.login}
🔗 *Pseudo:* @${userData.login}
🆔 *ID:* ${userData.id}
📝 *Bio:* ${userData.bio || 'Aucune bio'}
📍 *Localisation:* ${userData.location || 'Non renseignée'}
🏢 *Entreprise:* ${userData.company || 'Non renseignée'}
🌐 *Blog:* ${userData.blog || 'Aucun'}
📅 *Inscrit le:* ${created}

📊 *Statistiques:*
👥 Followers: ${userData.followers}
👣 Following: ${userData.following}
📦 Dépôts publics: ${userData.public_repos}
📝 Gists publics: ${userData.public_gists}

🔗 *Profil:* ${userData.html_url}${reposList}
`;

            await sock.sendMessage(from, { text: profileText });
            return;
        }

        const query = args.join(' ');
        let searchData;
        try {
            const res = await axios.get('https://api.github.com/search/repositories', {
                headers,
                params: {
                    q: query,
                    sort: 'stars',
                    order: 'desc',
                    per_page: 5
                }
            });
            searchData = res.data;
        } catch (err) {
            if (err.response?.status === 403) {
                await sock.sendMessage(from, { text: '⚠️ Limite de requêtes GitHub atteinte. Réessayez dans une heure.' });
                return;
            }
            if (err.response?.status === 422) {
                await sock.sendMessage(from, { text: '❌ Requête invalide. Essayez avec d\'autres mots-clés.' });
                return;
            }
            throw err;
        }

        if (!searchData.items || searchData.items.length === 0) {
            await sock.sendMessage(from, { text: `❌ Aucun dépôt trouvé pour *${query}*.` });
            return;
        }

        let list = `╔═════════════════════════════╗
   🐙 *RÉSULTATS GITHUB*
╚═════════════════════════════╝

🔍 Recherche: *${query}*
📊 Total trouvé: ${searchData.total_count}

`;

        searchData.items.forEach((repo, i) => {
            const desc = repo.description
                ? `\n   _${repo.description.substring(0, 70)}${repo.description.length > 70 ? '...' : ''}_`
                : '';
            const lang = repo.language ? ` • ${repo.language}` : '';

            list += `┌─「 *${i + 1}. ${repo.full_name}* 」
│ ⭐ ${repo.stargazers_count}  🍴 ${repo.forks_count}  👁️ ${repo.watchers_count}${lang}
│ 📅 MàJ: ${new Date(repo.updated_at).toLocaleDateString('fr-FR')}${desc}
│ 🔗 ${repo.html_url}
└─────────────────

`;
        });

        list += `💡 *.github user <pseudo>* pour un profil`;

        await sock.sendMessage(from, { text: list });

    } catch (error) {
        console.error('Erreur github:', error);
        await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
    }
}