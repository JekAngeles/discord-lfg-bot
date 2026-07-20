const { SlashCommandBuilder } = require('discord.js');
const { getLfg, joinLfg } = require('../lfgState');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('join')
        .setDescription('Join the current LFG group'),
    async execute(interaction) {
        const lfg = getLfg();

        if (!lfg) {
            return interaction.reply({
                content: '❌ No active LFG to join. Start one with `/lfg`!',
                ephemeral: true
            });
        }

        const result = joinLfg(interaction.user.id, interaction.user.tag);

        if (!result.success) {
            if (result.reason === 'already_joined') {
                return interaction.reply({
                    content: '❌ You are already part of this group!',
                    ephemeral: true
                });
            }
            if (result.reason === 'full') {
                return interaction.reply({
                    content: '❌ This group is already full!',
                    ephemeral: true
                });
            }
        }

        if (result.complete) {
            const mentions = result.players.map(p => `<@${p.id}>`).join(' ');
            return interaction.reply(
                `🎉 **Group is ready!**\n` +
                `${mentions}\n\n` +
                `Your group for **${lfg.game}** is complete! Join the call now!`
            );
        }

        const currentLfg = getLfg();
        const spotsLeft = currentLfg.maxPlayers - currentLfg.players.length;
        const playerList = currentLfg.players.map(p => `<@${p.id}>`).join(', ');

        await interaction.reply(
            `✅ <@${interaction.user.id}> joined the group!\n` +
            `**Players (${currentLfg.players.length}/${currentLfg.maxPlayers}):** ${playerList}\n` +
            `**Spots left:** ${spotsLeft}`
        );
    },
};
