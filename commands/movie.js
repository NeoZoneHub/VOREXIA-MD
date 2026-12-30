import { search } from 'sinhalasub-scraper';

export const meta = {
    name: 'movie',
    description: 'Recherche des films sur Sinhalasub',
    usage: '.movie <nom_du_film>',
    category: 'Download'
};

const sessions = {};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        const input = args.join(' ').trim();

        if (sessions[from] && sessions[from].step === 'select') {
            const choice = parseInt(input);
            if (isNaN(choice) || choice < 1 || choice > sessions[from].movies.length) {
                await sock.sendMessage(from, { text: '❌ Numéro invalide. Répondez avec un numéro de la liste.' });
                return;
            }

            const selected = sessions[from].movies[choice - 1];
            delete sessions[from];

            await sock.sendMessage(from, { 
                text: `🎬 *Film sélectionné:* ${selected.title}\n\n🔗 *Lien vers les détails:* ${selected.link}` 
            });
            return;
        }

        if (!input) {
            await sock.sendMessage(from, { 
                text: '❌ Utilisation: *.movie <nom_du_film>*\n\n💡 Exemple: .movie avatar' 
            });
            return;
        }

        await sock.sendMessage(from, { text: `🔍 Recherche de films pour *${input}*...\nVeuillez patienter.` });

        const result = await search(input);

        if (!result || !result.results || result.results.length === 0) {
            await sock.sendMessage(from, { text: `❌ Aucun film trouvé pour *${input}*. Essayez un autre mot-clé.` });
            return;
        }

        const movies = result.results.slice(0, 10);
        sessions[from] = { step: 'select', movies };

        let movieList = `╔═════════════════════════╗\n   🎥 *RÉSULTATS DE RECHERCHE*\n╚═════════════════════════╝\n\n🔍 Requête: *${input}*\n\n`;

        movies.forEach((movie, index) => {
            movieList += `*${index + 1}.* ${movie.title}\n`;
            if (movie.type) movieList += `   🎞️ Type: ${movie.type}\n`;
            if (movie.year) movieList += `   📅 Année: ${movie.year}\n`;
            movieList += `   🔗 [Détails](${movie.link})\n\n`;
        });

        movieList += `💡 *Répondez à ce message avec le numéro du film pour l'obtenir.*`;

        await sock.sendMessage(from, { text: movieList });

    } catch (error) {
        console.error('Erreur movie:', error.message);
        await sock.sendMessage(from, { text: `❌ Erreur lors de la recherche: ${error.message}` });
        delete sessions[from];
    }
}