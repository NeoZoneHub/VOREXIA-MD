import axios from 'axios';

export const meta = {
    name: 'btc',
    description: 'Affiche les statistiques complètes du Bitcoin',
    usage: '.btc',
    category: 'Général'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        await sock.sendMessage(from, { text: '📊 Récupération des données Bitcoin...' });

        const [tickerRes, depthRes] = await Promise.all([
            axios.get('https://api.binance.com/api/v3/ticker/24hr?symbol=BTCUSDT', { timeout: 15000 }),
            axios.get('https://api.binance.com/api/v3/depth?symbol=BTCUSDT&limit=5', { timeout: 15000 })
        ]);

        const data = tickerRes.data;
        const depth = depthRes.data;

        if (!data || !data.lastPrice) {
            await sock.sendMessage(from, { text: '❌ Impossible de récupérer les données.' });
            return;
        }

        const formatUsd = (val) => parseFloat(val).toLocaleString('fr-FR', { style: 'currency', currency: 'USD' });
        const formatNum = (val) => parseFloat(val).toLocaleString('fr-FR');

        const price = formatUsd(data.lastPrice);
        const openPrice = formatUsd(data.openPrice);
        const high = formatUsd(data.highPrice);
        const low = formatUsd(data.lowPrice);
        
        const change = parseFloat(data.priceChange);
        const changePercent = parseFloat(data.priceChangePercent);
        const trend = changePercent >= 0 ? '📈' : '📉';
        const sign = change >= 0 ? '+' : '';
        
        const volumeBtc = formatNum(data.volume);
        const volumeUsdt = formatUsd(data.quoteVolume);
        const trades = formatNum(data.count);
        
        const vwap = formatUsd(data.weightedAvgPrice);

        const bestBid = depth.bids.length > 0 ? formatUsd(depth.bids[0][0]) : 'N/A';
        const bestAsk = depth.asks.length > 0 ? formatUsd(depth.asks[0][0]) : 'N/A';

        const message = `₿ *BITCOIN (BTC/USDT) - 24H*

💰 *Prix actuel:* ${price}
🟢 *Prix d'ouverture:* ${openPrice}
🎯 *Prix moyen pondéré (VWAP):* ${vwap}
${trend} *Variation:* ${sign}${change.toFixed(2)} $ (${sign}${changePercent.toFixed(2)}%)

📊 *Trafic & Volume:*
• Volume BTC: ${volumeBtc} BTC
• Volume USDT: ${volumeUsdt}
• Nombre de trades: ${trades}

📈 *Extrêmes 24h:*
• Plus haut: ${high}
• Plus bas: ${low}

📖 *Carnet d'ordres (Top 1):*
• Meilleur Achat (Bid): ${bestBid}
• Meilleure Vente (Ask): ${bestAsk}

⏱️ *Données Binance*`;

        await sock.sendMessage(from, { text: message });

    } catch (error) {
        console.error('Erreur btc:', error.message);
        await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
    }
}