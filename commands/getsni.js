import axios from 'axios';

export const meta = {
    name: 'getsni',
    description: 'Récupère une liste de SNI publics vérifiés',
    usage: '.getsni',
    category: 'Réseaux'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        await sock.sendMessage(from, { text: '🌐 Récupération de la liste des SNI publics...' });

        const url = 'https://raw.githubusercontent.com/igareck/vpn-configs-for-russia/refs/heads/main/WHITE-SNI-RU-all.txt';
        const response = await axios.get(url, { timeout: 30000 });
        const content = response.data;

        if (!content || typeof content !== 'string') {
            await sock.sendMessage(from, { text: '❌ Impossible de récupérer la liste.' });
            return;
        }

        const lines = content.split('\n')
            .map(line => line.trim())
            .filter(line => line && !line.startsWith('#') && line.includes('.'));

        const snis = lines.slice(0, 20);

        if (snis.length === 0) {
            await sock.sendMessage(from, { text: '❌ La liste est vide ou au format inattendu.' });
            return;
        }

        let listText = '📋 *SNI PUBLICS VÉRIFIÉS*\n\n';
        snis.forEach((sni, i) => {
            listText += `${i + 1}. \`${sni}\`\n`;
        });

        listText += '\n💡 *Utilisez .sni <domaine> pour vérifier s\'il fonctionne.*';

        await sock.sendMessage(from, { text: listText });

    } catch (error) {
        console.error('Erreur getsni:', error);
        await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
    }
}