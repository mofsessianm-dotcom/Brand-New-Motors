// Every audio slot, matching docs/ASSETS.md. A slot with no file is silent.
// dir is the folder under assets/audio/. phase is when the slot is first needed.
const s = (dir, phase, names) => names.map((name) => ({ name, dir, phase }));

export const AUDIO_SLOTS = [
  ...s('music', 1, ['music_home', 'music_garage', 'music_garage_2', 'music_studio']),
  ...s('music', 2, ['music_track']),
  ...s('music', 3, ['music_factory', 'music_factory_2']),
  ...s('music', 4, ['music_global', 'music_global_2', 'music_race', 'music_awards']),
  ...s('music', 5, ['music_legend']),
  ...s('sfx', 1, ['ui_tap', 'ui_confirm', 'ui_tab', 'ui_open', 'ui_close', 'ui_denied', 'ui_slider',
    'ui_toggle', 'ui_reroll', 'ui_speed', 'ui_unlock',
    'cash_in', 'cash_out', 'part_fit', 'tool_ratchet', 'tool_impact', 'paint_spray', 'car_done',
    'garage_door', 'goal_done', 'event_alert', 'overdraft_warning', 'year_end', 'ad_launch',
    'celebrate_small', 'celebrate_big', 'confetti_pop', 'crowd_cheer_small']),
  ...s('sfx', 2, ['cash_big', 'event_good', 'event_bad', 'factory_loop', 'line_stop', 'station_upgrade',
    'robot_move', 'research_done', 'contract_sign', 'delivery', 'review_drumroll', 'review_stamp',
    'track_squeal', 'track_passby', 'crash_test', 'dyno_start']),
  ...s('sfx', 3, ['camera_shutter', 'dealer_open', 'crowd_applause']),
  ...s('sfx', 4, ['race_start', 'recall_notice', 'crowd_roar', 'awards_fanfare']),
  ...s('engine', 1, ['engine_i4']),
  ...s('engine', 2, ['engine_i3', 'engine_six', 'engine_v8', 'engine_v12', 'engine_diesel']),
  ...s('engine', 4, ['engine_electric']),
];

export const LOOPING_SLOTS = ['factory_loop'];
