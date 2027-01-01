# WILDMC Store Delivery

A Paper plugin that checks the WILDMC Supabase delivery queue and runs configured console commands only when the purchased player's Minecraft account is online.

## Server routing
- `lifesteal`: ranks and hearts (Paper 26.3)
- `practice`: Practice Coins (Paper 1.21.11)

Install the same JAR on both servers. Set `server-id` and the matching token separately in each server's `plugins/WildMCStoreDelivery/config.yml`.

## Build
The GitHub Actions workflow builds the JAR. Download the `WildMCStoreDelivery` artifact from the workflow run. The Maven project targets Java 21 and Paper API 1.21.11; test the resulting JAR on the Paper 26.3 Lifesteal server before production use.

## Configure commands
The plugin intentionally ships with empty command lists because the exact heart and Practice economy command syntax depends on the plugins installed on each server. Add the exact product names and console commands in `delivery-commands`. Placeholders:
- `{player}` — Minecraft username
- `{product}` — product name
- `{quantity}` — first numeric amount in the product name

Example only (use only if your installed plugin uses this command):
```yaml
delivery-commands:
  rank:
    "Elite":
      - "lp user {player} parent set elite"
```

Do not put a server token in this repository. The plugin config file containing the token must remain private.

## Delivery behavior
- Staff verifies payment in the WILDMC staff portal.
- A database trigger creates one queue row per verified order and routes it to the correct server.
- The server plugin polls the queue. Offline players remain pending.
- For an online player, configured commands run from console and the API is told to mark the order delivered.
- A processing claim older than three minutes is made available again after a crash. As with most command-based integrations, a crash between a command executing and the acknowledgement reaching the API can cause a repeated command after recovery. Use idempotent reward commands where possible and test carefully.
