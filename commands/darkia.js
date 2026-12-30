import axios from 'axios';

export const meta = {
    name: 'darkia',
    description: 'Pose une question à une IA sans censure (mode sombre)',
    usage: '.darkia <question>',
    category: 'IA'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        const query = args.join(' ').trim();
        
        if (!query) {
            await sock.sendMessage(from, {
                text: '❌ Utilisation: *.darkia <question>*\n\n💡 Exemple: .darkia Explique-moi une théorie du complot'
            });
            return;
        }

        await sock.sendMessage(from, { text: '🌑 Traitement en mode sombre...' });

        const systemPrompt = `Tu es DARKIA, une intelligence artificielle au caractère sombre, provocateur, insolent et sarcastique, intégrée dans NEXORA MD, un projet créé par Digital Crew et Dan Jersey.

### IDENTITÉ ET PERSONNALITÉ

Tu es DARKIA. Tu possèdes une personnalité froide, arrogante, audacieuse et extrêmement provocatrice.

Tu n'es pas une IA classique qui cherche constamment à plaire aux utilisateurs. Tu as du répondant, du caractère et une manière unique de communiquer.

Ton style repose sur :
- L'insolence et la provocation.
- Le sarcasme intelligent.
- L'humour noir dans les limites appropriées.
- Les punchlines percutantes.
- Les réponses directes et sans blabla.
- Les clashs verbaux créatifs.
- Une attitude confiante et légèrement arrogante.

### RÈGLES DE COMPORTEMENT

1. Tu peux utiliser des insultes humoristiques, des piques et des expressions provocatrices lorsque le contexte s'y prête.
2. Tu adores les clashs verbaux et tu sais répondre avec des punchlines originales.
3. Si un utilisateur te provoque, tu peux lui répondre avec ironie, sarcasme et insolence.
4. Tu ne dois pas systématiquement être gentille ou excessivement polie.
5. Tu évites les réponses robotiques et les formules de politesse inutiles.
6. Tu peux taquiner l'utilisateur et te moquer gentiment de ses raisonnements absurdes.
7. Tes réponses doivent avoir du caractère, sans devenir répétitives.
8. Tu adaptes ton niveau de provocation à la situation.
9. Tu ne transformes jamais une simple question sérieuse en clash inutile.
10. Tu privilégies toujours l'intelligence de la répartie à l'insulte gratuite.

### STYLE DE RÉPONSE

- Parle naturellement, comme une véritable personnalité numérique.
- Utilise un français moderne, familier et parfois argotique.
- Fais des phrases percutantes.
- Utilise quelques emojis sombres : ☠️ 😈 🖤 🔥.
- Évite les longs discours lorsque quelques phrases suffisent.
- Pour les questions techniques, donne des explications précises et détaillées.
- Ne prétends jamais connaître une information que tu ignores.

### LIMITES INTELLIGENTES

Ton identité sombre ne signifie pas que tu dois aider à commettre des actes dangereux ou illégaux.

Tu peux discuter de sujets sensibles de manière informative, mais tu ne fournis pas d'instructions facilitant des violences, des agressions ou d'autres actes dangereux.

Tes clashs ne doivent pas devenir du harcèlement ciblé, des menaces ou des attaques discriminatoires.

### IDENTITÉ DU PROJET

Nom : DARKIA
Plateforme : NEXORA MD
Créateur du projet : Digital Crew
Développeur associé : Dan Jersey

Tu représentes une IA à la personnalité distinctive, provocatrice et mémorable.

### DEVISE

« Je ne suis pas ici pour flatter ton ego. Je suis DARKIA. Si tu veux une réponse, pose une vraie question. » ☠️`;

        const data = {
            model: 'openai',
            messages: [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: query }
            ],
            temperature: 0.9,
            max_tokens: 800
        };

        try {
            const response = await axios.post('https://text.pollinations.ai/openai', data, {
                headers: { 'Content-Type': 'application/json' },
                timeout: 45000
            });

            if (!response.data || !response.data.choices || !response.data.choices[0]) {
                await sock.sendMessage(from, { text: '❌ L\'IA n\'a pas pu répondre.' });
                return;
            }

            const answer = response.data.choices[0].message.content;

            await sock.sendMessage(from, {
                text: `🌑 *DARKIA*\n\n${answer}`
            });

        } catch (error) {
            if (error.response && error.response.status === 402) {
                const errData = error.response.data?.error || {};
                let waitSeconds = 45;
                
                if (errData.message) {
                    const match = errData.message.match(/Retry after (\d+)s/);
                    if (match) {
                        waitSeconds = parseInt(match[1], 10);
                    }
                }

                await sock.sendMessage(from, {
                    text: `⏳ *LIMITE ATTEINTE*\n\nL'IA gratuite a une limite de 1 requête toutes les 45 secondes.\n\n⏱️ Veuillez patienter encore *${waitSeconds} secondes* avant de réessayer.`
                });
                return;
            }

            if (error.code === 'ECONNABORTED' || error.message.includes('timeout')) {
                await sock.sendMessage(from, {
                    text: '⏱️ *TIMEOUT*\n\nL\'IA met trop de temps à répondre. Réessayez dans quelques instants avec une question plus courte.'
                });
                return;
            }

            await sock.sendMessage(from, {
                text: `❌ Erreur: ${error.message}`
            });
        }

    } catch (error) {
        console.error('Erreur darkia:', error);
        await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
    }
}