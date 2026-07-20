const { SlashCommandBuilder } = require('discord.js');
const { getLfg, cancelLfg, isCreator } = require('../lfgState');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('cancel')
        .setDescription('Cancel the current LFG request'),
    async execute(interaction) {
        const lfg = getLfg();

        if (!lfg) {
            return interaction.reply({
                content: '❌ No active LFG to cancel.',
                ephemeral: true
            });
        }

        if (!isCreator(interaction.user.id)) {
            return interaction.reply({
                content: '❌ Only the LFG creator can cancel the group.',
                ephemeral: true
            });
        }

        const gameName = lfg.game;
        cancelLfg();

        await interaction.reply(`🚫 LFG for **${gameName}** has been cancelled.`);
    },
};
