const GAMES = {
    valorant: { name: 'Valorant', maxPlayers: 5 },
    league: { name: 'League of Legends', maxPlayers: 5 },
    apex: { name: 'Apex Legends', maxPlayers: 3 },
    cs2: { name: 'CS2', maxPlayers: 5 },
    custom: { name: 'Custom', maxPlayers: null }
};

let currentLfg = null;
let lfgTimeout = null;
let onExpireCallback = null;
let onCompleteCallback = null;

const LFG_EMOJI = '🇬';

function createLfg(game, creatorId, creatorTag, durationHours, customGameName = null, customPlayers = null, channelId = null, messageId = null) {
    const gameConfig = GAMES[game.toLowerCase()];
    if (!gameConfig) return null;

    const isCustom = game.toLowerCase() === 'custom';
    const gameName = isCustom ? customGameName : gameConfig.name;
    const maxPlayers = isCustom ? customPlayers : gameConfig.maxPlayers;

    currentLfg = {
        game: gameName,
        maxPlayers: maxPlayers,
        players: [{ id: creatorId, tag: creatorTag }],
        creatorId,
        channelId,
        messageId,
        createdAt: Date.now(),
        expiresAt: Date.now() + (durationHours * 60 * 60 * 1000)
    };

    if (lfgTimeout) clearTimeout(lfgTimeout);
    lfgTimeout = setTimeout(() => {
        const expiredLfg = currentLfg;
        currentLfg = null;
        lfgTimeout = null;
        if (onExpireCallback && expiredLfg) {
            onExpireCallback(expiredLfg);
        }
    }, durationHours * 60 * 60 * 1000);

    return currentLfg;
}

function setOnExpireCallback(callback) {
    onExpireCallback = callback;
}

function setOnCompleteCallback(callback) {
    onCompleteCallback = callback;
}

function setMessageId(messageId) {
    if (currentLfg) {
        currentLfg.messageId = messageId;
    }
}

function getLfg() {
    return currentLfg;
}

function joinLfg(userId, userTag) {
    if (!currentLfg) return { success: false, reason: 'no_lfg' };
    if (currentLfg.players.some(p => p.id === userId)) {
        return { success: false, reason: 'already_joined' };
    }
    if (currentLfg.players.length >= currentLfg.maxPlayers) {
        return { success: false, reason: 'full' };
    }

    currentLfg.players.push({ id: userId, tag: userTag });

    if (currentLfg.players.length >= currentLfg.maxPlayers) {
        const completedLfg = { ...currentLfg, players: [...currentLfg.players] };
        cancelLfg();
        if (onCompleteCallback) {
            onCompleteCallback(completedLfg);
        }
        return { success: true, complete: true, players: completedLfg.players };
    }

    return { success: true, complete: false };
}

function leaveLfg(userId) {
    if (!currentLfg) return { success: false, reason: 'no_lfg' };
    
    const playerIndex = currentLfg.players.findIndex(p => p.id === userId);
    if (playerIndex === -1) {
        return { success: false, reason: 'not_in_group' };
    }

    currentLfg.players.splice(playerIndex, 1);
    return { success: true };
}

function cancelLfg() {
    if (lfgTimeout) clearTimeout(lfgTimeout);
    lfgTimeout = null;
    currentLfg = null;
}

function isCreator(userId) {
    return currentLfg && currentLfg.creatorId === userId;
}

function getGameConfig(game) {
    return GAMES[game.toLowerCase()] || null;
}

function getSupportedGames() {
    return Object.keys(GAMES);
}

module.exports = {
    GAMES,
    LFG_EMOJI,
    createLfg,
    getLfg,
    joinLfg,
    leaveLfg,
    cancelLfg,
    isCreator,
    getGameConfig,
    getSupportedGames,
    setOnExpireCallback,
    setOnCompleteCallback,
    setMessageId
};
