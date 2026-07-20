const GAMES = {
    valorant: { name: 'Valorant', maxPlayers: 5 }
};

let currentLfg = null;
let lfgTimeout = null;

function createLfg(game, creatorId, creatorTag, durationHours) {
    const gameConfig = GAMES[game.toLowerCase()];
    if (!gameConfig) return null;

    currentLfg = {
        game: gameConfig.name,
        maxPlayers: gameConfig.maxPlayers,
        players: [{ id: creatorId, tag: creatorTag }],
        creatorId,
        createdAt: Date.now(),
        expiresAt: Date.now() + (durationHours * 60 * 60 * 1000)
    };

    if (lfgTimeout) clearTimeout(lfgTimeout);
    lfgTimeout = setTimeout(() => {
        currentLfg = null;
        lfgTimeout = null;
    }, durationHours * 60 * 60 * 1000);

    return currentLfg;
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
        const players = [...currentLfg.players];
        cancelLfg();
        return { success: true, complete: true, players };
    }

    return { success: true, complete: false };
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
    createLfg,
    getLfg,
    joinLfg,
    cancelLfg,
    isCreator,
    getGameConfig,
    getSupportedGames
};
