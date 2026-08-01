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
        const messageId = lfg.messageId;
        const channelId = lfg.channelId;
        cancelLfg();

        try {
            const channel = await interaction.client.channels.fetch(channelId);
            const message = await channel.messages.fetch(messageId);
            await message.edit(`🚫 LFG for **${gameName}** has been cancelled.`);
            await message.reactions.removeAll();
        } catch (error) {
            console.error('Failed to update cancelled LFG message:', error);
        }

        await interaction.reply({
            content: `✅ LFG cancelled.`,
            ephemeral: true
        });
    },
};
