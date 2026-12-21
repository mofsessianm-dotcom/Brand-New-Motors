# Licences and sources

One line per supplied file: where it came from, its licence, and whether the owner has reviewed or refined it.

## Third-party code

| File | Source | Licence |
| --- | --- | --- |
| `playgama-bridge.js` (beside index.html) | npm package `@playgama/bridge`, unmodified | LGPL-3.0-or-later. Full text in `tools/bridge-licence.txt` |

## Audio

The music was found and chosen by Claude in session 8 (0.16.0), with the owner's approval to use free-licence music instead of supplying it. Every track is from FreePD (freepd.com), whose music is dedicated to the public domain under CC0 1.0: no permission or credit is needed, and the composers are credited here anyway. The files came from the FreePD folder of the public CC0 music collection `SoundSafari/CC0-1.0-Music` on GitHub; each original file's own tags name the composer and FreePD, and most say "Dedicated to the Public Domain" or "CC0 license". Changes: trimmed to at most 2.5 minutes with a fade at the end, levelled to about -16 LUFS, and encoded as 96 kbps stereo MP3. The owner has not listened to them yet.

| File | Track | Composer | Licence | Reviewed by the owner |
| --- | --- | --- | --- | --- |
| `audio/music/music_home.mp3` | Funshine | Kevin MacLeod | CC0 1.0 (FreePD; tagged "CC0 license") | No |
| `audio/music/music_garage.mp3` | Groovin | Brian Boyko | CC0 1.0 (FreePD) | No |
| `audio/music/music_garage_2.mp3` | Be Jammin | Alexander Nakarada | CC0 1.0 (FreePD) | No |
| `audio/music/music_studio.mp3` | Meditating Beat | Kevin MacLeod | CC0 1.0 (FreePD) | No |
| `audio/music/music_track.mp3` | Driving Concern | Kevin MacLeod | CC0 1.0 (FreePD) | No |
| `audio/music/music_factory.mp3` | Funkeriffic | Kevin MacLeod | CC0 1.0 (FreePD; tagged "Dedicated to the Public Domain December 2016") | No |
| `audio/music/music_factory_2.mp3` | Gotta Keep On Movin' | Bryan Teoh | CC0 1.0 (FreePD; tagged "dedicated to the Public Domain in 2020") | No |
| `audio/music/music_global.mp3` | Take the Ride | Bryan Teoh | CC0 1.0 (FreePD) | No |
| `audio/music/music_global_2.mp3` | Finally See The Light | Bryan Teoh | CC0 1.0 (FreePD; tagged "dedicated to the Public Domain in 2020") | No |
| `audio/music/music_race.mp3` | Uberpunch | Alexander Nakarada | CC0 1.0 (FreePD) | No |
| `audio/music/music_awards.mp3` | Lucky Break | Bryan Teoh (Nicklas Waroff on saxophone) | CC0 1.0 (FreePD; tagged "dedicated to the Public Domain 2020") | No |
| `audio/music/music_legend.mp3` | Emotional Blockbuster 2 | Rafael Krux | CC0 1.0 (FreePD) | No |

### Sound effects and engine loops

Added by Claude in session 8 (0.17.0), with the owner's approval to use free-licence sounds. Every one is built from recordings dedicated to the public domain under CC0 1.0: no permission or credit is needed, and the authors are credited here anyway. Most come from OpenGameArt entries licensed CC0, through the `zuujis-cc0` mirror on GitHub, which lists each file's original OpenGameArt address and checksum; every download matched its checksum. The drum roll is a Freesound recording tagged CC0, through the CC0 collection `SoundSafari/CC0-1.0-Music`. Kenney's packs are CC0 too.

How they were made: cut to length, faded, and in some slots two recordings layered or placed one after the other, as `docs/ASSETS.md` describes the slot (an engine start then a horn tap, a pen then a stamp, a bell with coins). Nothing was generated or synthesised. Levelled by peak (quiet interface ticks, louder celebrations), turned to mono, and saved as 96 kbps MP3 and as OGG. The engine loops and the factory hum loop with a short crossfade, and the engines are levelled to the same average loudness. The owner has not listened to them yet.

| Files | Made from | Notes |
| --- | --- | --- |
| `audio/sfx/ui_tap.mp3`, `audio/sfx/ui_tap.ogg` | "51 UI sound effects (buttons, switches and clicks)" by Kenney (opengameart.org/content/51-ui-sound-effects-buttons-switches-and-clicks) |  |
| `audio/sfx/ui_confirm.mp3`, `audio/sfx/ui_confirm.ogg` | "100 CC0 metal and wood SFX" by rubberduck (opengameart.org/content/100-cc0-metal-and-wood-sfx) |  |
| `audio/sfx/ui_tab.mp3`, `audio/sfx/ui_tab.ogg` | "Interface Sounds" by Kenney (opengameart.org/content/interface-sounds) |  |
| `audio/sfx/ui_open.mp3`, `audio/sfx/ui_open.ogg` | "Interface Sounds" by Kenney (opengameart.org/content/interface-sounds) |  |
| `audio/sfx/ui_close.mp3`, `audio/sfx/ui_close.ogg` | "Interface Sounds" by Kenney (opengameart.org/content/interface-sounds) |  |
| `audio/sfx/ui_denied.mp3`, `audio/sfx/ui_denied.ogg` | "100 CC0 metal and wood SFX" by rubberduck (opengameart.org/content/100-cc0-metal-and-wood-sfx) |  |
| `audio/sfx/ui_slider.mp3`, `audio/sfx/ui_slider.ogg` | "Interface Sounds" by Kenney (opengameart.org/content/interface-sounds) |  |
| `audio/sfx/ui_toggle.mp3`, `audio/sfx/ui_toggle.ogg` | "51 UI sound effects (buttons, switches and clicks)" by Kenney (opengameart.org/content/51-ui-sound-effects-buttons-switches-and-clicks) |  |
| `audio/sfx/ui_reroll.mp3`, `audio/sfx/ui_reroll.ogg` | "Interface Sounds" by Kenney (opengameart.org/content/interface-sounds) |  |
| `audio/sfx/ui_speed.mp3`, `audio/sfx/ui_speed.ogg` | "100 CC0 SFX" by rubberduck (opengameart.org/content/100-cc0-sfx) |  |
| `audio/sfx/ui_unlock.mp3`, `audio/sfx/ui_unlock.ogg` | "100 CC0 metal and wood SFX" by rubberduck (opengameart.org/content/100-cc0-metal-and-wood-sfx); "Interface Sounds" by Kenney (opengameart.org/content/interface-sounds) |  |
| `audio/sfx/cash_in.mp3`, `audio/sfx/cash_in.ogg` | "100 CC0 SFX" by rubberduck (opengameart.org/content/100-cc0-sfx); "Coin Drop" by Vinrax (opengameart.org/content/coin-drop) |  |
| `audio/sfx/cash_out.mp3`, `audio/sfx/cash_out.ogg` | "100 CC0 SFX" by rubberduck (opengameart.org/content/100-cc0-sfx); "Various Paper Sound Effects" by Luckius (opengameart.org/content/various-paper-sound-effects) |  |
| `audio/sfx/cash_big.mp3`, `audio/sfx/cash_big.ogg` | "100 CC0 SFX" by rubberduck (opengameart.org/content/100-cc0-sfx); "Coin Drop" by Vinrax (opengameart.org/content/coin-drop) |  |
| `audio/sfx/part_fit.mp3`, `audio/sfx/part_fit.ogg` | "100 CC0 SFX" by rubberduck (opengameart.org/content/100-cc0-sfx) |  |
| `audio/sfx/tool_ratchet.mp3`, `audio/sfx/tool_ratchet.ogg` | "Clock Wind Sounds" by BMacZero (opengameart.org/content/clock-wind-sounds) | A clock being wound, which clicks like a ratchet. |
| `audio/sfx/tool_impact.mp3`, `audio/sfx/tool_impact.ogg` | "Quick Drill Fix" by qubodup (opengameart.org/content/quick-drill-fix) |  |
| `audio/sfx/paint_spray.mp3`, `audio/sfx/paint_spray.ogg` | "Compressed Gas Leak SFX" by 0new4y (opengameart.org/content/compressed-gas-leak-sfx) | A gas-leak hiss, like a spray gun. |
| `audio/sfx/car_done.mp3`, `audio/sfx/car_done.ogg` | "Car engine start 01" by looneybits (opengameart.org/content/car-engine-start-01); "Car signal" by Yaroslav_Novikov (opengameart.org/content/car-signal) |  |
| `audio/sfx/garage_door.mp3`, `audio/sfx/garage_door.ogg` | "Chain winch sounds" by bart (opengameart.org/content/chain-winch-sounds) | A chain winch, standing in for a roller door chain. |
| `audio/sfx/ad_launch.mp3`, `audio/sfx/ad_launch.ogg` | "Air whoosh" by pyranostudios (opengameart.org/content/air-whoosh); "Various Paper Sound Effects" by Luckius (opengameart.org/content/various-paper-sound-effects) |  |
| `audio/sfx/goal_done.mp3`, `audio/sfx/goal_done.ogg` | "85 Short music jingles" by Kenney (opengameart.org/content/85-short-music-jingles); "100 CC0 metal and wood SFX" by rubberduck (opengameart.org/content/100-cc0-metal-and-wood-sfx) |  |
| `audio/sfx/event_alert.mp3`, `audio/sfx/event_alert.ogg` | "Interface Sounds" by Kenney (opengameart.org/content/interface-sounds) |  |
| `audio/sfx/event_good.mp3`, `audio/sfx/event_good.ogg` | "85 Short music jingles" by Kenney (opengameart.org/content/85-short-music-jingles) |  |
| `audio/sfx/event_bad.mp3`, `audio/sfx/event_bad.ogg` | "85 Short music jingles" by Kenney (opengameart.org/content/85-short-music-jingles) |  |
| `audio/sfx/overdraft_warning.mp3`, `audio/sfx/overdraft_warning.ogg` | "100 CC0 SFX" by rubberduck (opengameart.org/content/100-cc0-sfx) |  |
| `audio/sfx/year_end.mp3`, `audio/sfx/year_end.ogg` | "85 Short music jingles" by Kenney (opengameart.org/content/85-short-music-jingles) |  |
| `audio/sfx/celebrate_small.mp3`, `audio/sfx/celebrate_small.ogg` | "Classic fanfare lick" by fvcalderan (opengameart.org/content/classic-fanfare-lick) |  |
| `audio/sfx/celebrate_big.mp3`, `audio/sfx/celebrate_big.ogg` | "Hyper-Ultra-Fanfare" by Zane Little Music (opengameart.org/content/hyper-ultra-fanfare) |  |
| `audio/sfx/confetti_pop.mp3`, `audio/sfx/confetti_pop.ogg` | "3 Pop Sounds" by wubitog (opengameart.org/content/3-pop-sounds); "Various Paper Sound Effects" by Luckius (opengameart.org/content/various-paper-sound-effects) |  |
| `audio/sfx/crowd_cheer_small.mp3`, `audio/sfx/crowd_cheer_small.ogg` | "Cheers" by Nocturnal_Vanguard (opengameart.org/content/cheers-0) |  |
| `audio/sfx/crowd_applause.mp3`, `audio/sfx/crowd_applause.ogg` | "Applause in a large hall or church" by eXpl0it3r (opengameart.org/content/applause-in-a-large-hall-or-church) |  |
| `audio/sfx/crowd_roar.mp3`, `audio/sfx/crowd_roar.ogg` | "Crowd Shouting/Speaking Ambience" by StarNinjas (opengameart.org/content/crowd-shoutingspeaking-ambience); "Applause in a large hall or church" by eXpl0it3r (opengameart.org/content/applause-in-a-large-hall-or-church) |  |
| `audio/sfx/awards_fanfare.mp3`, `audio/sfx/awards_fanfare.ogg` | "Win Jingle" by Fupi (opengameart.org/content/win-jingle) |  |
| `audio/sfx/camera_shutter.mp3`, `audio/sfx/camera_shutter.ogg` | "202 More Sound Effects" by OwlishMedia (opengameart.org/content/202-more-sound-effects) |  |
| `audio/sfx/dealer_open.mp3`, `audio/sfx/dealer_open.ogg` | "58 Random Sound Effects" by TokyoGeisha (opengameart.org/content/58-random-sound-effects); "Applause in a large hall or church" by eXpl0it3r (opengameart.org/content/applause-in-a-large-hall-or-church) |  |
| `audio/sfx/recall_notice.mp3`, `audio/sfx/recall_notice.ogg` | "Various Paper Sound Effects" by Luckius (opengameart.org/content/various-paper-sound-effects); "100 CC0 SFX" by rubberduck (opengameart.org/content/100-cc0-sfx) |  |
| `audio/sfx/line_stop.mp3`, `audio/sfx/line_stop.ogg` | "Machine shutting down" by Cough-E (opengameart.org/content/machine-shutting-down) |  |
| `audio/sfx/station_upgrade.mp3`, `audio/sfx/station_upgrade.ogg` | "Robotic Transformations" by Mekaal (opengameart.org/content/robotic-transformations); "100 CC0 metal and wood SFX" by rubberduck (opengameart.org/content/100-cc0-metal-and-wood-sfx) |  |
| `audio/sfx/robot_move.mp3`, `audio/sfx/robot_move.ogg` | "Robotic Transformations" by Mekaal (opengameart.org/content/robotic-transformations) |  |
| `audio/sfx/research_done.mp3`, `audio/sfx/research_done.ogg` | "100 CC0 SFX" by rubberduck (opengameart.org/content/100-cc0-sfx); "202 More Sound Effects" by OwlishMedia (opengameart.org/content/202-more-sound-effects) |  |
| `audio/sfx/contract_sign.mp3`, `audio/sfx/contract_sign.ogg` | "202 More Sound Effects" by OwlishMedia (opengameart.org/content/202-more-sound-effects); "100 CC0 metal and wood SFX" by rubberduck (opengameart.org/content/100-cc0-metal-and-wood-sfx) |  |
| `audio/sfx/delivery.mp3`, `audio/sfx/delivery.ogg` | "100 CC0 SFX #2" by rubberduck (opengameart.org/content/100-cc0-sfx-2); "100 CC0 SFX" by rubberduck (opengameart.org/content/100-cc0-sfx) |  |
| `audio/sfx/review_drumroll.mp3`, `audio/sfx/review_drumroll.ogg` | "Solemn drum ruffle" by pheiland, Freesound 241249 (freesound.org/s/241249), via the CC0 collection SoundSafari/CC0-1.0-Music | The most sustained 1.8 seconds of the recording, rising in volume. |
| `audio/sfx/review_stamp.mp3`, `audio/sfx/review_stamp.ogg` | "100 CC0 SFX" by rubberduck (opengameart.org/content/100-cc0-sfx) |  |
| `audio/sfx/track_squeal.mp3`, `audio/sfx/track_squeal.ogg` | "Car Sound Effects Pack (Low Quality)" by GGBotNet (opengameart.org/content/car-sound-effects-pack-low-quality) | Stand-in: a car accelerating hard (no CC0 tyre squeal was found). |
| `audio/sfx/track_passby.mp3`, `audio/sfx/track_passby.ogg` | "Car 1" by Yaroslav_Novikov (opengameart.org/content/car-1-1) |  |
| `audio/sfx/crash_test.mp3`, `audio/sfx/crash_test.ogg` | "Crash Collision" by qubodup (opengameart.org/content/crash-collision); "100 CC0 SFX #2" by rubberduck (opengameart.org/content/100-cc0-sfx-2) |  |
| `audio/sfx/dyno_start.mp3`, `audio/sfx/dyno_start.ogg` | "Car engine Start Up 02" by looneybits (opengameart.org/content/car-engine-start-up-02) |  |
| `audio/sfx/race_start.mp3`, `audio/sfx/race_start.ogg` | "Car acceleration" by mikeask (opengameart.org/content/car-acceleration); "Car Sound Effects Pack (Low Quality)" by GGBotNet (opengameart.org/content/car-sound-effects-pack-low-quality) | Three accelerations layered, one pitched up. |
| `audio/sfx/factory_loop.mp3`, `audio/sfx/factory_loop.ogg` | "100 CC0 SFX #2" by rubberduck (opengameart.org/content/100-cc0-sfx-2) |  |
| `audio/engine/engine_i4.mp3`, `audio/engine/engine_i4.ogg` | "Car Sound Effects Pack (Low Quality)" by GGBotNet (opengameart.org/content/car-sound-effects-pack-low-quality) |  |
| `audio/engine/engine_i3.mp3`, `audio/engine/engine_i3.ogg` | "Car Sound Effects Pack (Low Quality)" by GGBotNet (opengameart.org/content/car-sound-effects-pack-low-quality) | Pitched down a little. |
| `audio/engine/engine_six.mp3`, `audio/engine/engine_six.ogg` | "racing car engine sound loops" by domasx2 (opengameart.org/content/racing-car-engine-sound-loops) |  |
| `audio/engine/engine_v8.mp3`, `audio/engine/engine_v8.ogg` | "racing car engine sound loops" by domasx2 (opengameart.org/content/racing-car-engine-sound-loops) | Racing engine loop, pitched down. |
| `audio/engine/engine_v12.mp3`, `audio/engine/engine_v12.ogg` | "racing car engine sound loops" by domasx2 (opengameart.org/content/racing-car-engine-sound-loops) | Racing engine loop, pitched up. |
| `audio/engine/engine_diesel.mp3`, `audio/engine/engine_diesel.ogg` | "Steamboat Engine Sound" by Spring Spring (opengameart.org/content/steamboat-engine-sound) | A steam engine's chug. |
| `audio/engine/engine_electric.mp3`, `audio/engine/engine_electric.ogg` | "Motor Sound Effect" by EZduzziteh (opengameart.org/content/motor-sound-effect) | A small electric motor. |

## Art

None supplied yet.

## Fonts

| File | Source | Licence | Reviewed by the owner |
| --- | --- | --- | --- |
| `fonts/display.woff2` | Archivo, Expanded ExtraBold (width 125, weight 800), Latin subset, from Google Fonts. Chosen by Claude in session 8 | SIL Open Font License 1.1, text in `fonts/ofl.txt` | No |
| `fonts/body.woff2` | Archivo, variable weight 400 to 700, Latin subset, from Google Fonts. Chosen by Claude in session 8 | SIL Open Font License 1.1, text in `fonts/ofl.txt` | No |
