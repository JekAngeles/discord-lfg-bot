const { SlashCommandBuilder } = require('discord.js');
const { createLfg, getLfg, getGameConfig, getSupportedGames } = require('../lfgState');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('lfg')
        .setDescription('Start a Looking For Group request')
        .addStringOption(option =>
            option.setName('game')
                .setDescription('The game to play')
                .setRequired(true)
                .addChoices(
                    { name: 'Valorant', value: 'valorant' }
                ))
        .addNumberOption(option =>
            option.setName('hours')
                .setDescription('Hours until LFG expires (default: 1)')
                .setRequired(false)
                .setMinValue(1)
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

        const gameConfig = getGameConfig(game);
        if (!gameConfig) {
            return interaction.reply({
                content: `❌ Unknown game. Supported games: ${getSupportedGames().join(', ')}`,
                ephemeral: true
            });
        }

        if (gameConfig.maxPlayers < 2) {
            return interaction.reply({
                content: `❌ This game requires at least 2 players.`,
                ephemeral: true
            });
        }

        const lfg = createLfg(game, interaction.user.id, interaction.user.tag, hours);
        const spotsLeft = lfg.maxPlayers - 1;

        await interaction.reply(
            `🎮 **LFG Started for ${lfg.game}!**\n` +
            `**Players (1/${lfg.maxPlayers}):** <@${interaction.user.id}>\n` +
            `**Spots left:** ${spotsLeft}\n` +
            `**Expires in:** ${hours} hour(s)\n\n` +
            `Use \`/join\` to join the group!`
        );
    },
};
