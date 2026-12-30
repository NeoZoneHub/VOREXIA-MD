import axios from 'axios';

export const meta = {
    name: 'gitclone',
    description: 'Télécharge un dépôt GitHub complet au format ZIP',
    usage: '.gitclone <lien_du_repo>',
    category: 'Download'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        if (args.length === 0) {
            await sock.sendMessage(from, { 
                text: '❌ Utilisation: *.gitclone <lien_github>*\n\n💡 Exemple: .gitclone https://github.com/user/repo' 
            });
            return;
        }

        let repoUrl = args[0];
        let branch = 'main';

        if (args[1]) {
            branch = args[1];
        }

        const match = repoUrl.match(/github\.com\/([^\/]+)\/([^\/]+)/);
        if (!match) {
            await sock.sendMessage(from, { text: '❌ Lien GitHub invalide.' });
            return;
        }

        const owner = match[1];
        let repo = match[2].replace('.git', '');
        repo = repo.split('?')[0].split('/')[0];

        await sock.sendMessage(from, { text: `📥 Téléchargement de *${owner}/${repo}* (branche: ${branch})...` });

        const zipUrl = `https://github.com/${owner}/${repo}/archive/refs/heads/${branch}.zip`;

        const response = await axios.get(zipUrl, {
            responseType: 'arraybuffer',
            timeout: 120000,
            maxContentLength: 100 * 1024 * 1024,
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
            },
            validateStatus: (status) => status >= 200 && status < 400
        });

        const zipBuffer = Buffer.from(response.data);

        if (!zipBuffer || zipBuffer.length === 0) {
            await sock.sendMessage(from, { text: '❌ Le fichier ZIP reçu est vide.' });
            return;
        }

        const sizeMb = (zipBuffer.length / (1024 * 1024)).toFixed(2);
        const fileName = `${repo}-${branch}.zip`;

        await sock.sendMessage(from, {
            document: zipBuffer,
            fileName: fileName,
            mimetype: 'application/zip',
            caption: `📦 *Dépôt GitHub téléchargé*\n\n📁 ${owner}/${repo}\n🌿 Branche: ${branch}\n📦 Taille: ${sizeMb} MB\n✅ Fichier ZIP prêt !`
        });

    } catch (error) {
        console.error('Erreur gitclone:', error.message);
        
        if (error.response && error.response.status === 404) {
            await sock.sendMessage(from, { text: '❌ Dépôt ou branche introuvable. Vérifiez le lien et le nom de la branche (main ou master).' });
        } else {
            await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
        }
    }
}