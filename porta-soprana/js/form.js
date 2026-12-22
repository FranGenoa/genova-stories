'use strict';

// Shared geometry contract for Porta Soprana and Casa di Colombo.
// The frame follows the Comune CTC grid, not the gate axis.
// Frame: x east, y up, z south. Origin: OSM gate node 187068136.
// Origin EPSG:7791: E 494782.11, N 4916922.01.
// Bearing 0 is grid north. x/z offsets below are provisional city-survey geometry.
const PortaSoprana = {};

(function (S) {
  const form = {
    namespace: 'PortaSoprana',
    frame: {
      origin: { lat: 44.4055674, lon: 8.9344700, epsg7791: [494782.11, 4916922.01] },
      axes: 'X east, Y up, Z south',
      bearing: 0,
      y0: 24.764,
      verticalOrigin: 'measured CTC top/base field, no external datum conversion'
    },
    dimensions: {
      northTower: {
        source: 'ctc_UN_VOL_1003',
        confidence: 'measured',
        base: 27.894,
        top: 59.194,
        height: 31.300,
        footprintArea: 38.1,
        footprintRectangle: [6.52, 6.78]
      },
      southTower: {
        source: 'ctc_UN_VOL_956',
        confidence: 'measured',
        base: 29.568,
        top: 59.226,
        height: 29.658,
        footprintArea: 37.8,
        footprintRectangle: [6.40, 6.77]
      },
      house: {
        source: 'ctc_UN_VOL_1019',
        confidence: 'measured',
        base: 24.764,
        top: 33.569,
        height: 8.805,
        footprintArea: 51.9,
        footprintRectangle: [10.93, 4.75],
        yaw: Math.atan2(2.28, 10.69),
        position: { x: 51.64, z: -6.49 }
      },
      cloister: {
        source: 'ctc_UN_VOL_1063',
        base: 26.301,
        // From the eastern corner, in the same x/z frame as the site plan.
        corners: [[43.94, -10.53], [36.63, -21.74], [30.77, -17.41], [38.01, -6.04]],
        pairs: [11, 5, 11, 5], // UniGe FOSCA, excluding the corner clusters
        estimated: { plinth: .48, spring: 2.46, crown: 3.97, thickness: .58 }
      },
      passage: {
        source: 'ctc_UN_VOL_980',
        confidence: 'measured_volume',
        clearWidth: null,
        clearHeight: null,
        mappedCeiling: 32.643,
        mappedArea: 12.8
      },
      routeWidth: {
        source: 'ctc_AC_PED_2677',
        confidence: 'measured',
        values: [6.49, 4.81, 4.37, 3.97]
      }
    },
    parts: [
      { id: 'approach', n: 1, kind: 'walk' },
      { id: 'north_tower', n: 2, kind: 'restored_tower' },
      { id: 'south_tower', n: 3, kind: 'restored_tower' },
      { id: 'gate_passage', n: 4, kind: 'medieval_gate' },
      { id: 'house', n: 5, kind: 'probable_reconstruction' },
      { id: 'house_shop', n: 6, kind: 'museum_interpretation' },
      { id: 'house_upper', n: 7, kind: 'conjectural_domestic_level' },
      { id: 'cloister', n: 8, kind: 'relocated_20th_century' },
      { id: 'painted_shrine', n: 9, kind: 'present_day_feature' },
      { id: 'battlements', n: 10, kind: '1882_1935_restoration' }
    ],
    rooms: [
      { id: 'house_shop', level: 'ground', confidence: 'museum_interpretation' },
      { id: 'house_rear_room', level: 'ground', confidence: 'museum_interpretation' },
      { id: 'house_dining_upper', level: 'upper', confidence: 'conjectural' },
      { id: 'house_sleeping_upper', level: 'upper', confidence: 'conjectural' }
    ],
    stops: [
      { id: 'approach', act: 'I', title: { en: 'The eastern approach', it: 'L’approccio orientale' }, camera: [75, .2, 6], target: [1, 16, -10] },
      { id: 'walls', act: 'I', title: { en: 'The mid-12th-century walls', it: 'Le mura del XII secolo' }, camera: [-18, 18, 28], target: [0, 10, 0] },
      { id: 'inscriptions', act: 'I', title: { en: 'The 1155 inscriptions', it: 'Le iscrizioni del 1155' }, camera: [-4.9, 7.15, 0], target: [.74, 7.35, 1.47] },
      { id: 'restoration', act: 'I', title: { en: 'Restored, not unchanged', it: 'Restaurata, non immutata' }, camera: [20, 23, 18], target: [0, 15, 0] },
      { id: 'house', act: 'II', title: { en: 'The Colombo family home', it: 'La casa della famiglia Colombo' }, camera: [56, 6, 12], target: [51.6, 4, -3] },
      { id: 'house_interior', act: 'II', title: { en: 'Shop, hearth and water', it: 'Bottega, focolare e acqua' }, camera: [62, 4.7, -4], target: [52, 1.95, -3.3] },
      { id: 'house_memory', act: 'II', title: { en: 'From family house to memory', it: 'Dalla casa alla memoria' }, camera: [60, 8, 4], target: [51.64, 5, -6.49] },
      { id: 'cloister', act: 'III', title: { en: 'The relocated cloister', it: 'Il chiostro ricollocato' }, camera: [34, 6.55, 6.4], target: [37.6, 3.35, -12.1] }
    ],
    palette: {
      source: 'photo_medians',
      confidence: 'measured_photo_pixels',
      southTower: '#c5b194',
      northTower: '#d6c6ac',
      houseMasonry: '#9f9081',
      houseBrick: '#905e39',
      darkDoors: '#151315'
    }
  };
  S.form = form;

  S.palette = function (T) {
    const theme = getComputedStyle(document.documentElement);
    const color = key => new T.Color(theme.getPropertyValue('--cp-' + key).trim());
    const mix = (a, b, f) => a.clone().lerp(b, f);
    const dark = document.documentElement.dataset.theme === 'dark';
    const paper = color(dark ? 'text' : 'surface');
    const ink = color(dark ? 'surface' : 'text');
    return {
      mix, paper, ink,
      southTower: mix(new T.Color(form.palette.southTower), ink, .12),
      northTower: mix(new T.Color(form.palette.northTower), ink, .12),
      houseMasonry: mix(new T.Color(form.palette.houseMasonry), ink, .10),
      houseBrick: new T.Color(form.palette.houseBrick),
      darkDoors: new T.Color(form.palette.darkDoors),
      stone: mix(new T.Color('#b4a98f'), ink, .12),
      roof: mix(paper, ink, .42),
      metal: mix(paper, ink, .48),
      paving: mix(paper, ink, .18),
      accent: color('accent'),
      warning: color('warning')
    };
  };
})(PortaSoprana);
