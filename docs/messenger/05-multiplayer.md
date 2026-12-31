# Multiplayer

Source: `MicroRealmConnection`, source:55767. Checked against live frames.

- **Server:** `wss://multiplayer-server-76608060529.us-central1.run.app` (Google Cloud Run)
- **Room prefix:** `planet-present`. The server picks the actual room.
- The connection opens after the intro dialogue, or straight away for a returning player.

## Handshake

Control messages are JSON text:

```
server  {"id":"JfgL"}                          your ID
client  {"r":["planet-present",""]}            join any room with this prefix
server  {"r":"planet-present-<room id>"}       the room you got
client  {"ping":1798691200594}                 repeated every 20 s
server  {"PONG":1798691200594,"t":...}         echo plus server time
server  {"leave":"<id>"}                       someone left
```

## State messages

State is binary protobuf. The schema is **generated at runtime** from the first data object, so there is no `.proto` file. Rebuilt from the field order, it is:

```proto
syntax = "proto3";
message RealmData {
  uint32 medium = 1;                  // 0 ground, 1 air, 2 water
  uint32 animation = 2;               // 0, or an idle clip index
  string bonesFile = 3;
  repeated string modelFiles = 4;     // outfit
  repeated string animationFiles = 5;
  string tag = 6;
  string networkEvent = 7;            // e.g. "emoji:3"
  repeated float p = 8;               // position, 2 decimals
  repeated float r = 9;               // Euler rotation, 2 decimals
}
```

- **Client to server:** the message alone.
- **Server to client:** the sender's ID as raw characters, then the message.

Every **35 ms** the client compares its state with what it last sent and transmits only the changed fields. If nothing changed, it sends nothing.

A full message measured 337 bytes, mostly file paths. Partial messages with just `p` and `r` were received from others.

## Joining a busy room

A client that receives data from an unknown player sends its own full state. In return the unknown player does the same, so newcomers are filled in without the server storing anything. A new player is only shown once every field has arrived.

This has a visible cost: all of the first 58 state messages recorded in the test were full 337-byte ones, sent while standing still. The likely cause is this rule firing for each partial update from players not yet known.

## Smoothing

Received positions are interpolated between the last two updates and eased twice more. A jump of over 10 units snaps instead. Speed, and so the run animation, is derived from position changes and never sent.

## Emotes

One-off events use `networkEvent`, sent alone. Receivers put them in a queue, limit each player to one emote per 0.35 seconds, and ignore any beyond 20 units.

## Limits

- **No authority was seen.** Clients report their own position, which is fine for a social toy but would allow cheating in a competitive game.
- Each client shows at most 14 others.
- Names exist in the schema, but the tag display is switched off and everyone is sent as "Unnamed".
- Hiding the browser tab closes the connection; it reopens when you return.
