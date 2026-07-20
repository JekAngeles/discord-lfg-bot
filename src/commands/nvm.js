const { SlashCommandBuilder } = require('discord.js');
const { getLfg, leaveLfg, cancelLfg, isCreator } = require('../lfgState');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('nvm')
        .setDescription('Leave the current LFG group'),
    async execute(interaction) {
        const lfg = getLfg();

        if (!lfg) {
            return interaction.reply({
                content: '❌ No active LFG to leave.',
                ephemeral: true
            });
        }

        const userId = interaction.user.id;
        const isInGroup = lfg.players.some(p => p.id === userId);

        if (!isInGroup) {
            return interaction.reply({
                content: '❌ You are not part of this group.',
                ephemeral: true
            });
        }

        if (isCreator(userId)) {
            const gameName = lfg.game;
            cancelLfg();
            return interaction.reply(`🚫 <@${userId}> (owner) left. LFG for **${gameName}** has been cancelled.`);
        }

        const result = leaveLfg(userId);

        if (!result.success) {
            return interaction.reply({
                content: '❌ Could not leave the group.',
                ephemeral: true
            });
        }

        const currentLfg = getLfg();
        const spotsLeft = currentLfg.maxPlayers - currentLfg.players.length;
        const playerList = currentLfg.players.map(p => `<@${p.id}>`).join(', ');

        await interaction.reply(
            `👋 <@${userId}> left the group.\n` +
            `**Players (${currentLfg.players.length}/${currentLfg.maxPlayers}):** ${playerList}\n` +
            `**Spots left:** ${spotsLeft}`
        );
    },
};
