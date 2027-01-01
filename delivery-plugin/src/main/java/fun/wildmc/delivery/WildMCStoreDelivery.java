package fun.wildmc.delivery;

import com.google.gson.*;
import org.bukkit.Bukkit;
import org.bukkit.configuration.ConfigurationSection;
import org.bukkit.entity.Player;
import org.bukkit.plugin.java.JavaPlugin;

import java.net.URI;
import java.net.http.*;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.*;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public final class WildMCStoreDelivery extends JavaPlugin {
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(8)).build();
    private final Gson gson = new Gson();
    private final AtomicBoolean polling = new AtomicBoolean(false);
    private String serverId;
    private String token;
    private String apiUrl;

    @Override public void onEnable() {
        saveDefaultConfig();
        serverId = getConfig().getString("server-id", "lifesteal").trim().toLowerCase(Locale.ROOT);
        token = getConfig().getString("server-token", "").trim();
        apiUrl = getConfig().getString("api-url", "").trim();
        if (!serverId.equals("lifesteal") && !serverId.equals("practice")) {
            getLogger().severe("server-id must be lifesteal or practice. Delivery polling disabled.");
            return;
        }
        if (token.length() < 32 || token.startsWith("PASTE_") || apiUrl.isBlank()) {
            getLogger().warning("Set api-url and a private server-token in config.yml. Delivery polling disabled.");
            return;
        }
        long seconds = Math.max(10, getConfig().getLong("poll-interval-seconds", 15));
        Bukkit.getScheduler().runTaskTimerAsynchronously(this, this::pollQueue, 40L, seconds * 20L);
        getLogger().info("WILDMC delivery connected as " + serverId + ".");
    }

    private void pollQueue() {
        if (!polling.compareAndSet(false, true)) return;
        try {
            JsonObject body = new JsonObject();
            body.addProperty("action", "poll");
            body.addProperty("server_id", serverId);
            JsonObject response = request(body);
            JsonArray deliveries = response.getAsJsonArray("deliveries");
            if (deliveries == null) return;
            for (JsonElement element : deliveries) {
                JsonObject delivery = element.getAsJsonObject();
                Bukkit.getScheduler().runTask(this, () -> handleDelivery(delivery));
            }
        } catch (Exception ex) {
            getLogger().warning("Delivery poll failed: " + ex.getMessage());
        } finally {
            polling.set(false);
        }
    }

    private void handleDelivery(JsonObject delivery) {
        String id = string(delivery, "id");
        String playerName = string(delivery, "minecraft_username");
        String product = string(delivery, "product_name");
        String category = string(delivery, "product_category");
        Player player = Bukkit.getPlayerExact(playerName);
        if (player == null || !player.isOnline()) {
            sendStatus("release", id, null);
            return;
        }

        List<String> commands = getCommands(category, product);
        if (commands.isEmpty()) {
            getLogger().severe("No delivery commands configured for " + category + " / " + product + ". Delivery " + id + " set to failed.");
            sendStatus("fail", id, "No commands configured for " + category + " / " + product);
            return;
        }

        int quantity = extractQuantity(product);
        for (String template : commands) {
            String command = template.replace("{player}", playerName)
                    .replace("{product}", product)
                    .replace("{quantity}", String.valueOf(quantity))
                    .trim();
            if (command.isEmpty() || !Bukkit.dispatchCommand(Bukkit.getConsoleSender(), command)) {
                sendStatus("fail", id, "Command was empty or not found: " + command);
                return;
            }
        }
        sendStatus("complete", id, null);
        getLogger().info("Dispatched configured delivery for " + playerName + " (" + product + ").");
    }

    private List<String> getCommands(String category, String product) {
        ConfigurationSection section = getConfig().getConfigurationSection("delivery-commands." + category);
        if (section == null) return Collections.emptyList();
        List<String> values = section.getStringList(product);
        if (values.isEmpty()) return Collections.emptyList();
        return values;
    }

    private int extractQuantity(String product) {
        Matcher matcher = Pattern.compile("(\\d[\\d,]*)").matcher(product);
        if (!matcher.find()) return 1;
        try { return Integer.parseInt(matcher.group(1).replace(",", "")); }
        catch (NumberFormatException ignored) { return 1; }
    }

    private void sendStatus(String action, String id, String error) {
        Bukkit.getScheduler().runTaskAsynchronously(this, () -> {
            try {
                JsonObject body = new JsonObject();
                body.addProperty("action", action);
                body.addProperty("server_id", serverId);
                body.addProperty("delivery_id", id);
                if (error != null) body.addProperty("error", error);
                request(body);
            } catch (Exception ex) {
                getLogger().warning("Could not report delivery status for " + id + ": " + ex.getMessage());
            }
        });
    }

    private JsonObject request(JsonObject body) throws Exception {
        HttpRequest request = HttpRequest.newBuilder(URI.create(apiUrl))
                .timeout(Duration.ofSeconds(15))
                .header("Content-Type", "application/json")
                .header("x-wildmc-server-token", token)
                .POST(HttpRequest.BodyPublishers.ofString(gson.toJson(body), StandardCharsets.UTF_8))
                .build();
        HttpResponse<String> response = http.send(request, HttpResponse.BodyHandlers.ofString());
        if (response.statusCode() < 200 || response.statusCode() >= 300)
            throw new IllegalStateException("API returned HTTP " + response.statusCode());
        return JsonParser.parseString(response.body()).getAsJsonObject();
    }

    private String string(JsonObject object, String key) {
        JsonElement value = object.get(key);
        return value == null || value.isJsonNull() ? "" : value.getAsString();
    }
}
