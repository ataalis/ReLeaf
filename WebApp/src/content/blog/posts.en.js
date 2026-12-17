// English versions of the blog posts in posts.js, keyed by slug.
// Only text fields live here; slug, category, date, cover and eventTypes come from posts.js.
// A post without an entry here is shown in its original language.

const POSTS_EN = {
  'etkinlik-sayfalari-artik-herkese-acik': {
    title: 'Event pages are now public',
    author: 'The reLeaf team',
    excerpt:
      "When you share an event with friends, anyone who opens the link can now see the details without logging in. Joining still needs an account.",
    body: [
      {
        type: 'p',
        text: 'Until now, anyone who opened an event link was sent to the login page first. That was an unnecessary hurdle for organizers who wanted to share their event in a WhatsApp group or on social media.',
      },
      {
        type: 'p',
        text: 'Event pages are now public. The date, location, map, description, photos and participant list can all be seen without logging in.',
      },
      { type: 'h2', text: "What hasn't changed?" },
      {
        type: 'ul',
        items: [
          'You still need to log in to join or leave an event and to upload photos.',
          'When someone who isn\'t logged in taps "Log in to join", they return to the same event page after logging in or signing up.',
          'Only the person who created an event can edit it.',
        ],
      },
      {
        type: 'p',
        text: 'If you organize an event, feel free to share its link. The more people see it, the more hands reach out to nature.',
      },
    ],
  },
  'evde-atik-ayristirmaya-baslamak': {
    title: '5 steps to start sorting waste at home',
    author: 'The reLeaf team',
    excerpt:
      'Sorting can look complicated, but a few habits quickly turn it into routine. Here is a simple setup that starts in the kitchen.',
    body: [
      {
        type: 'p',
        text: "Recycling doesn't start when waste goes in the bin, it starts with how it's sorted at home. Clean packaging mixed in with general waste has very little chance of being recovered. The good news: you don't need an elaborate system to start sorting.",
      },
      { type: 'h2', text: '1. Start with two bins' },
      {
        type: 'p',
        text: 'Instead of buying four colored bins on day one, two containers in the kitchen are enough: one for recyclable packaging, one for everything else. Once the habit sticks, you can collect glass and paper separately.',
      },
      { type: 'h2', text: '2. Empty packaging and give it a quick rinse' },
      {
        type: 'p',
        text: "Leftover food in a yogurt pot or a tin can soils the clean paper next to it. It doesn't need a perfect wash; emptying it and giving it a quick rinse is enough.",
      },
      { type: 'h2', text: '3. Reduce the volume' },
      {
        type: 'p',
        text: 'Crushing plastic bottles and flattening cardboard boxes means the bin fills up more slowly. This small step makes sorting much easier to keep up.',
      },
      { type: 'h2', text: "4. When in doubt, leave it out" },
      {
        type: 'p',
        text: "Greasy pizza boxes, dirty napkins and multi-layer packaging often can't be recycled. If you're not sure, put it in general waste; one wrongly sorted item can lower the value of the whole bag.",
      },
      { type: 'h2', text: "5. Learn your city's collection points" },
      {
        type: 'ul',
        items: [
          'Note where the packaging recycling bins in your neighborhood are.',
          "Check your city's website for separate drop-off points for batteries, electronic waste and cooking oil.",
          'Add collection days to your calendar.',
        ],
      },
      {
        type: 'p',
        text: 'The next step? Join a cleanup event near you. We sort the waste we collect on streets and beaches before handing it over, too.',
      },
    ],
  },
  'ornek-sahil-temizligi-raporu': {
    title: 'After the beach cleanup: what we collected and what we learned',
    author: 'The reLeaf team',
    excerpt:
      'We sorted the waste we collected on the beach over one morning by type. Here are the items we found most often and our notes for the next event.',
    body: [
      {
        type: 'p',
        text: 'This post is a sample that shows what event reports will look like. After a real event it should be updated with the amount of waste collected, the number of participants and photos.',
      },
      { type: 'h2', text: 'How the event went' },
      {
        type: 'ol',
        items: [
          'At the meeting point we handed out gloves and bags and went over the safety rules.',
          'Volunteers split into small groups and divided the shoreline into sections.',
          'We sorted the collected waste into plastic, glass, metal and other, and weighed it.',
          'We handed the sorted waste over to the city collection team.',
        ],
      },
      { type: 'h2', text: 'What we found most often' },
      {
        type: 'ul',
        items: [
          "Cigarette butts: they're easy to miss because they're small, but they're usually the most numerous item.",
          'Plastic bottles and caps.',
          'Single-use plastic forks, straws and pieces of packaging.',
        ],
      },
      { type: 'h2', text: 'For next time' },
      {
        type: 'p',
        text: "Bringing small containers for cigarette butts speeds things up. Sorting waste on site is also much easier than doing it afterwards. See you at the next event.",
      },
    ],
  },
};

export default POSTS_EN;
