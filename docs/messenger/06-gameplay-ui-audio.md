# Gameplay, UI and audio

## Quests

Five quests, 13 steps, all plain data (source:57493). Dialogue lives in the same object.

| Quest | Route | Carrying |
| --- | --- | --- |
| Falling off the corporate ladder | Office Worker → Boss → Office Worker | Note |
| A man who's hiding from something | Cave Man → Flower Lady → Cave Man | Postcard, then clothes |
| Scientists and mixed-up deliveries | Factory Worker → Dr Frieb → Dr Frebi | Sample box |
| An offering to the mountain temple | Old Woman → Mountain Guy | Offering |
| A note lost at sea | Captain Steve → Dave the Musician | Wet letter |

A step has an NPC id, `ordered` and `optional` flags, texts, and `extraData` for the pop-up and the received item. The quest class only listens for events and checks which step is next, so adding a quest needs no new code. After the last step of all five, the end screen shows.

## NPCs

20 characters are configured in `createNPCS` (source:62873); three have no dialogue (Getave, the fox and the owl). Each entry gives a model, skeleton, four animation slots, position, voice, colour and talk distance. Two walk along a path.

An NPC with an active quest step opens the full dialogue box and moves the camera. Otherwise it shows a small speech bubble when you come close.

## Zones

Nine named spheres trigger a title when entered (source:64579): Main Square, Capital Corp., Smelly Falls, Red Cliff House, The Forest, Lucero Graveyard, Man's Cave, Mountain Temple and Scully's Beach. It is a plain distance check on every position update.

## Event bus

Modules talk through one global emitter instead of importing each other. Useful names to search for:

| Prefix | Examples |
| --- | --- |
| `quest_` | `quest_step_check`, `quest_step_completed`, `quest_receive_model` |
| `npc_` | `npc_dialog_open`, `npc_talk_update`, `npc_bubble_show` |
| `character_` | `character_broadcast_position`, `character_physics_land`, `character_network_event` |
| `ui_` | `ui_zone_title_show`, `ui_emojis_toggle`, `ui_quest_log_toggle` |
| `webgl_` | `webgl_play_audio`, `webgl_play_positional`, `webgl_set_audio_volume` |
| `microrealm_` | `microrealm_connected`, `microrealm_join_room` |

## Audio

Source: `audioController`, source:42577.

- Six ambience loops (forest, city, beach, factory, waterfalls, temple) play constantly at volume 0. A distance check raises the one you are in. A base layer is always on.
- Footsteps are also a constant loop whose volume follows the walk animation. Below 22 units from the planet's centre, it switches to a splashing version. The same height drives the wet look on your clothes, which dries slowly.
- Voices are eight looping babble clips. Each line starts at a random point, so they rarely sound repeated.
- Dave's music is positional and silent beyond 12 units. It stops while he talks.

## Saved data

One `localStorage` key, `App3D_data`, wrapped in a `Proxy` that saves on every write:

```json
{ "questProgress": { "quest-temple": [true, false] }, "modelFiles": ["base", "hair6", "top1", "bottom4", "shoes1"] }
```

If the saved shape doesn't match the current quests, or all quests are done, progress resets. An invalid outfit is replaced by a random one.
