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
let channelRef = null;
let nextSwitch = Date.now() + 24 * 60 * 60 * 1000;

// ===== REGISTER COMMAND =====
const commands = [
  new SlashCommandBuilder()
    .setName("setup")
    .setDescription("Set up the automated transfer window status")
].map(c => c.toJSON());

const rest = new REST({ version: "10" }).setToken(TOKEN);
(async () => {
  await rest.put(
    Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID),
    { body: commands }
  );
})();

// ===== TIME FORMAT =====
function formatTime(ms) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const h = String(Math.floor(totalSeconds / 3600)).padStart(2, "0");
  const m = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, "0");
  const s = String(totalSeconds % 60).padStart(2, "0");
  return `${h}:${m}:${s}`;
}

// ===== BUILD EMBED =====
function buildEmbed() {
  const status = STATUSES[currentIndex];
  const remaining = formatTime(nextSwitch - Date.now());

  return new EmbedBuilder()
    .setTitle(`${status.emoji} ${status.name}`)
    .setDescription(status.description)
    .setColor(status.color)
    .addFields(
      { name: "Current Status", value: `${status.emoji} **${status.name}**`, inline: true },
      { name: "Next Change In", value: `⏳ **${remaining}**`, inline: true }
    )
    .setFooter({ text: "Football Transfer Status • Auto Updating" })
    .setTimestamp();
}

// ===== UPDATE MESSAGE =====
async function updateMessage() {
  if (!channelRef || !statusMessageId) return;
  try {
    const msg = await channelRef.messages.fetch(statusMessageId);
    await msg.edit({ embeds: [buildEmbed()] });
  } catch (e) {
    console.error("Update failed:", e);
  }
}

// ===== STATUS SWITCH LOOP (24H) =====
setInterval(() => {
  currentIndex = (currentIndex + 1) % STATUSES.length;
  nextSwitch = Date.now() + 24 * 60 * 60 * 1000;
}, 24 * 60 * 60 * 1000);

// ===== TIMER UPDATE LOOP (1 MIN) =====
setInterval(updateMessage, 60 * 1000);

// ===== INTERACTIONS =====
client.on("interactionCreate", async interaction => {
  if (!interaction.isChatInputCommand()) return;

  if (interaction.commandName === "setup") {
    channelRef = interaction.channel;
    nextSwitch = Date.now() + 24 * 60 * 60 * 1000;

    const msg = await channelRef.send({ embeds: [buildEmbed()] });
    statusMessageId = msg.id;

    await interaction.reply({
      content: "✅ Transfer window status successfully set up!",
      ephemeral: true
    });
  }
});

client.login(TOKEN);
