require("dotenv").config();
const {
  Client,
  GatewayIntentBits,
  SlashCommandBuilder,
  REST,
  Routes,
  EmbedBuilder
} = require("discord.js");

const TOKEN = process.env.TOKEN;
const CLIENT_ID = process.env.CLIENT_ID;
const GUILD_ID = process.env.GUILD_ID;

const client = new Client({
  intents: [GatewayIntentBits.Guilds]
});

// ===== STATUS CONFIG =====
const STATUSES = [
  {
    name: "Transfer Window Open",
    emoji: "🟢",
    color: 0x2ecc71,
    description: "The transfer market is **OPEN**.\nClubs can sign, sell, and loan players freely."
  },
  {
    name: "Deadline Day",
    emoji: "🟡",
    color: 0xf1c40f,
    description: "⏰ **DEADLINE DAY!**\nFinal hours to complete transfers. Chaos guaranteed."
  },
  {
    name: "Transfer Window Closed",
    emoji: "🔴",
    color: 0xe74c3c,
    description: "The transfer market is **CLOSED**.\nNo new signings until the next window."
  }
];

let currentIndex = 0;
let statusMessageId = null;

// ===== REGISTER COMMAND =====
const commands = [
  new SlashCommandBuilder()
    .setName("setup")
    .setDescription("Set up the transfer window status message")
].map(cmd => cmd.toJSON());

const rest = new REST({ version: "10" }).setToken(TOKEN);
(async () => {
  await rest.put(
    Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID),
    { body: commands }
  );
  console.log("✅ Slash command registered");
})();

// ===== BUILD EMBED =====
function buildEmbed() {
  const status = STATUSES[currentIndex];

  return new EmbedBuilder()
    .setTitle(`${status.emoji} ${status.name}`)
    .setDescription(status.description)
    .setColor(status.color)
    .addFields(
      { name: "Status", value: `${status.emoji} **${status.name}**`, inline: true },
      { name: "Auto Update", value: "Every 24 hours", inline: true }
    )
    .setFooter({ text: "Football Transfer Status • Automated" })
    .setTimestamp();
}

// ===== STATUS LOOP =====
async function startLoop(channel) {
  setInterval(async () => {
    try {
      currentIndex = (currentIndex + 1) % STATUSES.length;
      const embed = buildEmbed();
      const msg = await channel.messages.fetch(statusMessageId);
      await msg.edit({ embeds: [embed] });
    } catch (err) {
      console.error("Failed to update status:", err);
    }
  }, 24 * 60 * 60 * 1000); // 24 hours
}

// ===== INTERACTIONS =====
client.on("interactionCreate", async interaction => {
  if (!interaction.isChatInputCommand()) return;

  if (interaction.commandName === "setup") {
    const channel = interaction.channel;

    const embed = buildEmbed();
    const message = await channel.send({ embeds: [embed] });
    statusMessageId = message.id;

    startLoop(channel);

    await interaction.reply({
      content: "✅ Transfer window status set up successfully!",
      ephemeral: true
    });
  }
});

client.login(TOKEN);
