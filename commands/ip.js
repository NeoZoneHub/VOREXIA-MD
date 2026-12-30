import axios from 'axios';

export const meta = {
    name: 'ip',
    description: 'Géolocalise une adresse IP (pays, ville, FAI, coordonnées)',
    usage: '.ip <adresse_ip>',
    category: 'Général'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        const ip = args[0];

        if (!ip) {
            await sock.sendMessage(from, {
                text: '❌ Utilisation: *.ip <adresse_ip>*\n\n💡 Exemple: .ip 8.8.8.8'
            });
            return;
        }

        const ipRegex = /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
        if (!ipRegex.test(ip)) {
            await sock.sendMessage(from, { text: '❌ Format d\'adresse IP invalide.' });
            return;
        }

        await sock.sendMessage(from, { text: `🌐 Analyse de l'IP *${ip}* en cours...` });

        const url = `http://ip-api.com/json/${ip}?fields=status,message,country,countryCode,regionName,city,zip,lat,lon,timezone,isp,org,as,query&lang=fr`;
        const response = await axios.get(url, { timeout: 15000 });
        const data = response.data;

        if (data.status === 'fail') {
            await sock.sendMessage(from, { text: `❌ Impossible de géolocaliser cette IP: ${data.message || 'IP invalide ou privée'}` });
            return;
        }

        const geoUrl = `https://www.google.com/maps?q=${data.lat},${data.lon}`;

        const resultText = `
╔═════════════════════════════╗
   🌐 *TRACAGE D'ADRESSE IP*
╚═════════════════════════════╝

🆔 *IP:* ${data.query}
🌍 *Pays:* ${data.country} (${data.countryCode})
📍 *Région:* ${data.regionName || 'N/A'}
🏙️ *Ville:* ${data.city || 'N/A'}
📮 *Code postal:* ${data.zip || 'N/A'}
🕐 *Fuseau horaire:* ${data.timezone || 'N/A'}

📡 *FAI:* ${data.isp || 'N/A'}
🏢 *Organisation:* ${data.org || 'N/A'}
🔗 *AS:* ${data.as || 'N/A'}

📌 *Coordonnées:*
Latitude: ${data.lat}
Longitude: ${data.lon}

🗺️ *Voir sur Google Maps:*
${geoUrl}

💡 *Note:* Les résultats sont approximatifs et dépendent du FAI.
`;

        await sock.sendMessage(from, { text: resultText });

    } catch (error) {
        console.error('Erreur ip:', error);
        await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
    }
}