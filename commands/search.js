import axios from 'axios';

export const meta = {
    name: 'search',
    description: 'Recherche des informations sur le web',
    usage: '.search <recherche>',
    category: 'Réseaux'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        const query = args.join(' ').trim();
        
        if (!query) {
            await sock.sendMessage(from, {
                text: '❌ Utilisation: *.search <termes de recherche>*\n\n💡 Exemple: .search intelligence artificielle'
            });
            return;
        }

        await sock.sendMessage(from, { text: `🔎 Recherche de *${query}* en cours...` });

        let results = [];

        try {
            const wikiUrl = `https://fr.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&utf8=&format=json&srlimit=3`;
            const wikiRes = await axios.get(wikiUrl, { timeout: 10000 });
            const wikiData = wikiRes.data;

            if (wikiData.query && wikiData.query.search) {
                for (const item of wikiData.query.search) {
                    const cleanSnippet = item.snippet.replace(/<[^>]*>?/gm, '');
                    results.push({
                        title: item.title,
                        snippet: cleanSnippet,
                        url: `https://fr.wikipedia.org/wiki/${encodeURIComponent(item.title)}`,
                        source: 'Wikipédia'
                    });
                }
            }
        } catch (e) {
            console.error('Erreur Wikipedia:', e.message);
        }

        try {
            const ddgUrl = `https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_html=1`;
            const ddgRes = await axios.get(ddgUrl, { timeout: 10000 });
            const ddgData = ddgRes.data;

            if (ddgData.AbstractText && results.length < 5) {
                results.push({
                    title: ddgData.Heading || query,
                    snippet: ddgData.AbstractText.substring(0, 200) + '...',
                    url: ddgData.AbstractURL,
                    source: 'DuckDuckGo'
                });
            }

            if (ddgData.RelatedTopics && results.length < 5) {
                for (const topic of ddgData.RelatedTopics) {
                    if (topic.Text && topic.FirstURL && results.length < 5) {
                        results.push({
                            title: topic.Text.split(' - ')[0],
                            snippet: topic.Text,
                            url: topic.FirstURL,
                            source: 'DuckDuckGo'
                        });
                    }
                }
            }
        } catch (e) {
            console.error('Erreur DDG:', e.message);
        }

        if (results.length === 0) {
            await sock.sendMessage(from, { 
                text: `📭 Aucun résultat trouvé pour *${query}*.\n\n🌐 Essayez sur le web:\nhttps://www.google.com/search?q=${encodeURIComponent(query)}` 
            });
            return;
        }

        const uniqueResults = [];
        const seen = new Set();
        for (const r of results) {
            if (!seen.has(r.url)) {
                seen.add(r.url);
                uniqueResults.push(r);
                if (uniqueResults.length === 5) break;
            }
        }

        let resultText = `╔═════════════════════════════╗\n   🔎 *RÉSULTATS WEB*\n╚═════════════════════════════╝\n\n📝 *Requête:* ${query}\n\n`;

        uniqueResults.forEach((r, i) => {
            resultText += `┌─「 *${i + 1}. ${r.title.substring(0, 50)}* 」\n`;
            resultText += `│ 📝 ${r.snippet.trim()}\n`;
            resultText += `│ 🔗 ${r.url}\n`;
            resultText += `│ 🌐 Source: ${r.source}\n`;
            resultText += `└─────────────────\n\n`;
        });

        resultText += `💡 _Utilisez .getsrc <url> pour récupérer le code source d'un site._`;

        await sock.sendMessage(from, { text: resultText });

    } catch (error) {
        console.error('Erreur search:', error);
        await sock.sendMessage(from, { text: `❌ Erreur lors de la recherche: ${error.message}` });
    }
}