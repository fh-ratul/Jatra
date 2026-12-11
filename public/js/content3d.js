/* Jatra — texts and their places on the timeline.
   Everything a non-developer may want to edit lives in this file.

   `at(id, sec)` is a moment: `sec` seconds into the part called `id`. The parts are
   hero · in (the glide down the salon and into the picture) · ch1 · ch2 · out (back into the salon, at night) · finale · return.
   Inside the two chapters, seconds are seconds of film counted from the chapter's first frame of the film (24 frames
   each): chapter I counts from the film's frame 0 (it is entered on frame 36, 1.5 s), chapter II from frame 242.
   So a text that starts at at('ch2', 4.3) appears on the frame 4.3 s into chapter II.

   The film (made from the photos in src/assets/photos, see CREDITS.md there):
     chapter I   0.0– 5.3 s  the tea gardens of Sylhet
                 4.7– 8.7 s  the railway through the forest at Srimangal
                 8.0–10.1 s  the water lilies of Jaintapur, on into chapter II
     chapter II  0.6– 6.9 s  a boat on the beach at Cox's Bazar
                 6.3– 8.3 s  mist over Sajek Valley
                 7.5–10.8 s  Sajek at sunset, where the film comes to rest */
export function buildContent(at, end) {
  /* ---- Chapters (card, rail, overlay) ---- */
  const CHAPTERS = [
    {
      start: at('ch1', 1.5), end: at('ch2'),
      cardCaption: 'I/II, The plan · Sylhet',
      thumb: 'assets/paintings/sylhet-thumb.webp',
      overlay: {
        year: 'Chapter I',
        title: 'The plan',
        label: ['Tea gardens, Sreemangal', 'The railway at Srimangal', 'Water lilies, Jaintapur'],
        image: 'assets/paintings/sylhet.webp',
        alt: 'A tea garden in Sylhet: rows of bright green tea bushes under tall shade trees on a misty morning.',
        text: [
          'Every trip in Jatra has one itinerary the whole group shares: the stops, the times, the places to stay. Owners and editors change it; everyone else sees each change as it happens.',
          'When weather, transport, a closure or a strike gets in the way, Jatra flags the stops it hits and suggests a new time. The group votes, and when more than half agree the plan moves.',
        ],
      },
    },
    {
      start: at('ch2'), end: at('out'),
      cardCaption: 'II/II, The trip · Cox’s Bazar to Sajek',
      thumb: 'assets/paintings/sajek-thumb.webp',
      overlay: {
        year: 'Chapter II',
        title: 'The trip',
        label: ['The beach at Cox’s Bazar', 'Sajek Valley, Rangamati'],
        image: 'assets/paintings/sajek.webp',
        alt: 'Sajek Valley at sunset: green roofs of hill cottages in the foreground, a bare tree and layers of blue hills under a pink sky.',
        text: [
          'Log who paid for the boat, the CNG and the dinner, in whole taka. Split it equally or by amount, and settle up in as few payments as possible.',
          'Before you bargain, check the fair price: what travellers really paid for rooms, rides and meals, place by place.',
        ],
      },
    },
  ];

  /* Card is hidden while the camera is between the two chapters' places. */
  const CARD_RANGES = [
    [at('ch1', 1.9), at('ch1', 4.4)],
    [at('ch2', 6.6), at('ch2', 10.6)],
  ];

  /* Rail is visible from the picture to the way out. */
  const RAIL_RANGE = [at('ch1', 1.6), at('out', 0.4)];

  /* ---- Scenes (texts over the film) ----
     type 'title'  : small label + big title bottom left, paragraph on the right
     type 'center' : one line in the middle of the screen
     width         : paragraph width in design pixels (1440 grid): 244, the width of the card it stands under
     phoneWidth    : its width on a phone (390 grid), where every paragraph sits in the middle of the screen
     scrim         : over the film every text sits on a soft dark scrim, 0.55 dark in its middle; a scene over bright
                     frames (the tea, the sky over the beach) sets a darker one, so the paragraph keeps a contrast of 4.5:1
     <br class="wide"> in a title breaks the line on a computer only */
  const SCENES = [
    {
      id: 'hero', type: 'title', ranges: [[0, at('in', 1.6)], [at('return', 4.84), end + 1]],   // also on at the very end, so the wrap to the top changes nothing
      label: 'Group trips across Bangladesh', title: 'Every trip starts<br>in the group chat',
      body: 'Six friends, one weekend, three hundred messages. Jatra turns them into one plan the whole group can see.', width: 244, phoneWidth: 240,
    },
    {
      id: 'plan', type: 'title', range: [at('ch1', 1.9), at('ch1', 4.3)],
      label: 'Sreemangal, Sylhet', title: 'One plan,<br>everyone on it',
      body: 'The stops, the train times, the guesthouse. One itinerary for the whole group, and every change in it, seen by all.', width: 244, phoneWidth: 308, scrim: 0.85,
    },
    {
      id: 'route', type: 'title', range: [at('ch1', 5.4), at('ch1', 7.8)],
      label: 'The Srimangal line', title: 'When the route<br>changes',
      body: 'A cancelled train, a road shut by rain, a strike. Jatra flags the stops it hits and suggests a new time for each.', width: 244, phoneWidth: 308, scrim: 0.75,
    },
    { id: 'vote', type: 'center', range: [at('ch1', 8.2), at('ch1', 9.6)], text: 'Then the group votes. More than half agree, and the plan moves.', phoneWidth: 280, scrim: 0.75 },
    { id: 'go', type: 'center', range: [at('ch1', 9.9), at('ch2', 1.2)], text: 'Now go on the trip.', phoneWidth: 260 },
    { id: 'coast', type: 'center', range: [at('ch2', 1.7), at('ch2', 3.9)], text: 'Cox’s Bazar, on the Bay of Bengal.', phoneWidth: 280, scrim: 0.7 },
    {
      id: 'split', type: 'title', range: [at('ch2', 4.3), at('ch2', 6.4)],
      label: 'Cox’s Bazar', title: 'Split it<br>in taka',
      body: 'The boat, the CNG, the dinner on the beach. Log who paid, and Jatra settles the group up in as few payments as possible.', width: 244, phoneWidth: 308, scrim: 0.75,
    },
    {
      id: 'fair', type: 'title', range: [at('ch2', 7.0), at('ch2', 10.4)],
      label: 'Sajek Valley, Rangamati', title: 'Know the fair<br>price first',
      body: 'What travellers really paid for rooms, rides and meals, place by place. You know the number before you bargain.', width: 244, phoneWidth: 320, scrim: 0.8,
    },
    {
      id: 'finale', type: 'title', range: [at('out', 3.9), at('return', 0.55)],
      label: 'Sylhet · Cox’s Bazar · Sajek', title: 'Your next trip <br class="wide">starts here.',
      body: 'Make a trip, share the invite, plan it together. When it rains, re-plan; when it ends, settle up.', width: 244, phoneWidth: 320,
      bodyRange: [at('out', 3.9), at('finale', 3.1)],   // paragraph gives way to the buttons
    },
  ];

  /* "Watch again" (and "Start a trip" under it) is offered in the salon at night. Scrolling on does the same as the button. */
  const AGAIN_RANGE = [at('finale', 3.1), at('return', 0.55)];

  /* How long the button takes to play the return to the salon by day, in milliseconds. */
  const AGAIN_MS = 5200;

  /* The scroll hint reads "watch again" from the way out of the last picture until the salon by day is back. */
  const HINT_AGAIN_RANGE = [at('out', 3.9), at('return', 4.84)];

  /* The pictures may not be touched: where the cursor says so (the salon at rest, by day and at night). */
  const TOUCH_RANGES = [[0, at('in', 1.2)], [at('out', 4.2), at('return', 0.9)], [at('return', 4.84), end + 1]];

  return { CHAPTERS, CARD_RANGES, RAIL_RANGE, SCENES, AGAIN_RANGE, AGAIN_MS, HINT_AGAIN_RANGE, TOUCH_RANGES };
}
