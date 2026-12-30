import axios from 'axios';

export const meta = {
    name: 'weather',
    description: 'Affiche la météo actuelle d\'une ville',
    usage: '.weather <ville>',
    category: 'Général'
};

const API_KEY = '4902c0f2550f58298ad4146a92b65e10';

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        if (args.length === 0) {
            await sock.sendMessage(from, { 
                text: '❌ Utilisation: *.weather <ville>*\n\n💡 Exemple: .weather Kinshasa' 
            });
            return;
        }

        const city = args.join(' ');
        
        await sock.sendMessage(from, { text: `🌤️ Recherche de la météo pour *${city}*...` });

        const url = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=metric&lang=fr`;
        const response = await axios.get(url, { timeout: 15000 });
        const weather = response.data;

        if (!weather || !weather.main) {
            await sock.sendMessage(from, { text: '❌ Impossible de récupérer la météo pour cette ville.' });
            return;
        }

        const temp = Math.round(weather.main.temp);
        const feelsLike = Math.round(weather.main.feels_like);
        const humidity = weather.main.humidity;
        const windSpeed = weather.wind.speed;
        const description = weather.weather[0].description;
        const icon = weather.weather[0].icon;
        const country = weather.sys.country;
        const cityName = weather.name;

        const weatherText = `🌤️ *MÉTÉO - ${cityName}, ${country}*

📝 *Condition:* ${description.charAt(0).toUpperCase() + description.slice(1)}
🌡️ *Température:* ${temp}°C
🤔 *Ressenti:* ${feelsLike}°C
💧 *Humidité:* ${humidity}%
💨 *Vent:* ${windSpeed} m/s

🖼️ https://openweathermap.org/img/wn/${icon}@2x.png`;

        await sock.sendMessage(from, { text: weatherText });

    } catch (error) {
        console.error('Erreur weather:', error.message);
        if (error.response && error.response.status === 404) {
            await sock.sendMessage(from, { text: '❌ Ville introuvable. Vérifiez l\'orthographe.' });
        } else if (error.response && error.response.status === 401) {
            await sock.sendMessage(from, { text: '❌ Clé API invalide ou expirée.' });
        } else {
            await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
        }
    }
}