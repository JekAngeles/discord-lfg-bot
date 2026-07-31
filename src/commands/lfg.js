const { SlashCommandBuilder } = require('discord.js');
const { createLfg, getLfg, getGameConfig, getSupportedGames, setMessageId, LFG_EMOJI } = require('../lfgState');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('lfg')
        .setDescription('Start a Looking For Group request')
        .addStringOption(option =>
            option.setName('game')
                .setDescription('The game to play')
                .setRequired(true)
                .addChoices(
                    { name: 'Valorant', value: 'valorant' },
                    { name: 'League of Legends', value: 'league' },
                    { name: 'Apex Legends', value: 'apex' },
                    { name: 'CS2', value: 'cs2' },
                    { name: 'Custom', value: 'custom' }
                ))
        .addStringOption(option =>
            option.setName('custom_game')
                .setDescription('Name of the custom game (required if game is Custom)')
                .setRequired(false))
        .addIntegerOption(option =>
            option.setName('players')
                .setDescription('Number of players needed (required if game is Custom)')
                .setRequired(false)
                .setMinValue(2)
                .setMaxValue(100))
        .addNumberOption(option =>
            option.setName('hours')
                .setDescription('Hours until LFG expires (default: 1)')
                .setRequired(false)
                .setMinValue(0.17)
                .setMaxValue(24)),
    async execute(interaction) {
        const existingLfg = getLfg();
        
        if (existingLfg) {
            const spotsLeft = existingLfg.maxPlayers - existingLfg.players.length;
            const playerList = existingLfg.players.map(p => `<@${p.id}>`).join(', ');
            return interaction.reply({
                content: `⚠️ An LFG is already active for **${existingLfg.game}**!\n` +
                    `**Players (${existingLfg.players.length}/${existingLfg.maxPlayers}):** ${playerList}\n` +
                    `**Spots left:** ${spotsLeft}\n` +
                    `Use \`/join\` to join or wait for it to expire.`,
                ephemeral: true
            });
        }

        const game = interaction.options.getString('game');
        const hours = interaction.options.getNumber('hours') || 1;
        const customGame = interaction.options.getString('custom_game');
        const customPlayers = interaction.options.getInteger('players');

        const gameConfig = getGameConfig(game);
        if (!gameConfig) {
            return interaction.reply({
                content: `❌ Unknown game. Supported games: ${getSupportedGames().join(', ')}`,
                ephemeral: true
            });
        }

        if (game === 'custom') {
            if (!customGame || !customPlayers) {
                return interaction.reply({
                    content: '❌ Custom game requires both `custom_game` name and `players` count.',
                    ephemeral: true
                });
            }
            if (customPlayers < 2) {
                return interaction.reply({
                    content: '❌ Minimum 2 players required.',
                    ephemeral: true
                });
            }
        }

        if (gameConfig.maxPlayers !== null && gameConfig.maxPlayers < 2) {
            return interaction.reply({
                content: `❌ This game requires at least 2 players.`,
                ephemeral: true
            });
        }

        const lfg = createLfg(game, interaction.user.id, interaction.user.tag, hours, customGame, customPlayers, interaction.channelId);
        const spotsLeft = lfg.maxPlayers - 1;

        const message = await interaction.reply({
            content: `🎮 **LFG for ${lfg.game}**\n` +
                `**Players (1/${lfg.maxPlayers}):** <@${interaction.user.id}>\n` +
                `**Spots left:** ${spotsLeft}\n\n` +
                `React with ${LFG_EMOJI} to join!`,
            fetchReply: true
        });

        setMessageId(message.id);
        await message.react(LFG_EMOJI);
    },
};
