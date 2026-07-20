const { SlashCommandBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('ruok')
        .setDescription('Health check - replies if the bot is running'),
    async execute(interaction) {
        const uptime = process.uptime();
        const hours = Math.floor(uptime / 3600);
        const minutes = Math.floor((uptime % 3600) / 60);
        const seconds = Math.floor(uptime % 60);
        
        await interaction.reply(`✅ I'm alive! Uptime: ${hours}h ${minutes}m ${seconds}s`);
    },
};
