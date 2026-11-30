/* PSYCHE·LAB — data layer
 * Items, traits, reference norms, archetypes and narrative copy.
 * Edit this file to change wording, norms or archetypes; no other file hard-codes them.
 */
(function (root) {
  'use strict';
  const PSY = (root.PSY = root.PSY || {});

  PSY.VERSION = '1.0.0';

  PSY.SCALE = [
    { v: 1, label: 'Strongly disagree' },
    { v: 2, label: 'Disagree' },
    { v: 3, label: 'Neutral' },
    { v: 4, label: 'Agree' },
    { v: 5, label: 'Strongly agree' }
  ];

  /* Display order of the five domains (spells OCEAN). */
  PSY.TRAIT_ORDER = ['O', 'C', 'E', 'A', 'N'];

  PSY.TRAITS = {
    O: {
      name: 'Openness',
      tagline: 'Curiosity, imagination, appetite for novelty',
      color: '#a78bfa',
      facets: { int: 'Intellectual curiosity', ima: 'Imagination & novelty' }
    },
    C: {
      name: 'Conscientiousness',
      tagline: 'Order, discipline, follow-through',
      color: '#22d3ee',
      facets: { ord: 'Orderliness', drv: 'Self-discipline' }
    },
    E: {
      name: 'Extraversion',
      tagline: 'Sociability, energy, assertiveness',
      color: '#ffb020',
      facets: { soc: 'Sociability', asr: 'Assertiveness' }
    },
    A: {
      name: 'Agreeableness',
      tagline: 'Compassion, trust, cooperation',
      color: '#3dffa8',
      facets: { com: 'Compassion', coo: 'Cooperation & trust' }
    },
    N: {
      name: 'Neuroticism',
      tagline: 'Emotional reactivity, worry, mood swings',
      color: '#ff4d8d',
      facets: { anx: 'Anxiety', vol: 'Mood volatility' }
    }
  };

  /* [id, trait, facet, key (+1 / -1 reverse-keyed), statement]
   * Original statements written in the spirit of public-domain IPIP Big-Five markers.
   * 10 per trait, 5 per facet. */
  const RAW = [
    [1, 'E', 'soc', 1, 'I feel energized at parties and large gatherings.'],
    [2, 'E', 'soc', 1, 'I start conversations with strangers easily.'],
    [3, 'E', 'soc', -1, 'I prefer to spend my free time alone.'],
    [4, 'E', 'soc', -1, 'I tend to stay in the background in group settings.'],
    [5, 'E', 'soc', 1, 'I make new friends easily.'],
    [6, 'E', 'asr', 1, 'I take charge when a group lacks direction.'],
    [7, 'E', 'asr', 1, 'I speak up readily in meetings.'],
    [8, 'E', 'asr', 1, 'I have plenty of energy throughout the day.'],
    [9, 'E', 'asr', -1, 'I find it draining to be the center of attention.'],
    [10, 'E', 'asr', 1, 'I am usually the one who gets things moving.'],

    [11, 'A', 'com', 1, "I sympathize with other people's feelings."],
    [12, 'A', 'com', 1, 'I make time for others, even when I am busy.'],
    [13, 'A', 'com', -1, "I am not really interested in other people's problems."],
    [14, 'A', 'com', 1, "I feel others' emotions as if they were my own."],
    [15, 'A', 'com', 1, 'I go out of my way to help people in need.'],
    [16, 'A', 'coo', 1, 'I trust that most people mean well.'],
    [17, 'A', 'coo', -1, 'I can be sharp-tongued when people annoy me.'],
    [18, 'A', 'coo', 1, 'I look for a compromise when we disagree.'],
    [19, 'A', 'coo', -1, "I suspect hidden motives behind people's kindness."],
    [20, 'A', 'coo', -1, 'I would rather win an argument than keep the peace.'],

    [21, 'C', 'ord', 1, 'I keep my belongings tidy and organized.'],
    [22, 'C', 'ord', -1, 'I leave my things lying around.'],
    [23, 'C', 'ord', 1, 'I like to plan before I start something.'],
    [24, 'C', 'ord', 1, 'I follow a schedule.'],
    [25, 'C', 'ord', -1, 'My workspace tends to be chaotic.'],
    [26, 'C', 'drv', 1, 'I get chores done right away.'],
    [27, 'C', 'drv', -1, 'I often put things off until the last minute.'],
    [28, 'C', 'drv', 1, 'I finish what I start.'],
    [29, 'C', 'drv', -1, 'I find it hard to stay focused on tedious tasks.'],
    [30, 'C', 'drv', 1, 'I set high standards for myself and work to meet them.'],

    [31, 'N', 'anx', 1, 'I worry about things a lot.'],
    [32, 'N', 'anx', -1, 'I am relaxed most of the time.'],
    [33, 'N', 'anx', 1, 'I get stressed out easily.'],
    [34, 'N', 'anx', -1, 'I stay calm under pressure.'],
    [35, 'N', 'anx', 1, 'I replay awkward moments in my head long afterward.'],
    [36, 'N', 'vol', 1, 'My mood shifts quickly.'],
    [37, 'N', 'vol', 1, 'I get irritated easily.'],
    [38, 'N', 'vol', -1, 'I rarely feel sad or down.'],
    [39, 'N', 'vol', 1, 'Strong emotions sometimes overwhelm me.'],
    [40, 'N', 'vol', -1, 'I bounce back quickly after setbacks.'],

    [41, 'O', 'int', 1, 'I enjoy exploring abstract ideas.'],
    [42, 'O', 'int', 1, 'I like learning how things work, even outside my field.'],
    [43, 'O', 'int', -1, 'I avoid philosophical discussions.'],
    [44, 'O', 'int', 1, 'I like to question conventional wisdom.'],
    [45, 'O', 'int', -1, 'I find theoretical discussions boring.'],
    [46, 'O', 'ima', 1, 'I have a vivid imagination.'],
    [47, 'O', 'ima', 1, 'I am moved by art, music, or film.'],
    [48, 'O', 'ima', -1, 'I rarely notice beauty in everyday surroundings.'],
    [49, 'O', 'ima', 1, 'I enjoy trying unfamiliar foods, places, and experiences.'],
    [50, 'O', 'ima', -1, 'I prefer routine to novelty.']
  ];

  PSY.ITEMS = RAW.map(([id, trait, facet, key, text]) => ({ id, trait, facet, key, text }));

  /* Semantically opposed (+ / −) statement pairs used for the consistency check. */
  PSY.PAIRS = [
    [1, 3],
    [11, 13],
    [21, 25],
    [26, 27],
    [31, 32],
    [33, 34],
    [41, 45],
    [49, 50]
  ];

  /* Illustrative reference distribution on the 0–100 domain scale.
   * These are rounded, approximate values for percentile estimation — NOT clinical norms.
   * Replace with your own sample statistics if you collect data. */
  PSY.NORMS = {
    O: { mean: 67, sd: 16 },
    C: { mean: 60, sd: 19 },
    E: { mean: 52, sd: 21 },
    A: { mean: 68, sd: 17 },
    N: { mean: 52, sd: 21 }
  };

  /* Archetypes: target z-score vectors in trait space. The nearest vector wins. */
  PSY.ARCHETYPES = [
    {
      id: 'architect', name: 'The Architect', code: 'ARC',
      vec: { O: 1.2, C: 1.2, E: 0, A: -0.2, N: -0.5 },
      tagline: 'Systems thinker who turns ideas into durable structures.',
      description: 'You pair curiosity with discipline: you like to understand how things work and then build something solid from it. Composed under pressure, you tend to value substance over small talk.',
      strengths: ['Long-range planning', 'Turning abstractions into concrete plans'],
      growth: ['Trusting other people’s methods', 'Leaving room for spontaneity']
    },
    {
      id: 'catalyst', name: 'The Catalyst', code: 'CAT',
      vec: { O: 0.9, C: 0.2, E: 1.3, A: 0.6, N: -0.2 },
      tagline: 'Sparks energy and pulls people into motion.',
      description: 'Outgoing, warm and idea-rich, you tend to make things happen by bringing others along. Momentum is your native language.',
      strengths: ['Rallying and motivating groups', 'Fast, social learning'],
      growth: ['Finishing what you start', 'Making space for quieter voices']
    },
    {
      id: 'guardian', name: 'The Guardian', code: 'GRD',
      vec: { O: -0.7, C: 1.3, E: 0.1, A: 1.0, N: -0.3 },
      tagline: 'Dependable, caring and steady when it counts.',
      description: 'You value reliability, loyalty and proven methods. People tend to lean on you because you do what you say and look after the team.',
      strengths: ['Consistency and follow-through', 'Building trust over time'],
      growth: ['Experimenting with unfamiliar approaches', 'Asking for help as readily as you give it']
    },
    {
      id: 'explorer', name: 'The Explorer', code: 'EXP',
      vec: { O: 1.4, C: -1.0, E: 1.0, A: 0.2, N: 0 },
      tagline: 'Driven by novelty, people and possibility.',
      description: 'You are pulled toward new places, ideas and experiences and happiest when the path is not fully mapped. Structure tends to feel like a cage unless it serves the adventure.',
      strengths: ['Adaptability and curiosity', 'Comfort with ambiguity'],
      growth: ['Building light routines for essentials', 'Closing loops before opening new ones']
    },
    {
      id: 'sentinel', name: 'The Sentinel', code: 'SNT',
      vec: { O: -0.2, C: 1.1, E: -0.6, A: 0.1, N: 1.0 },
      tagline: 'Vigilant, thorough and quietly prepared.',
      description: 'You notice risks early and prepare carefully. Your standards are high and your inner alarm system is sensitive, which makes you excellent at catching what others miss.',
      strengths: ['Risk awareness and preparation', 'Attention to detail'],
      growth: ['Setting boundaries around worry', 'Building deliberate recovery routines']
    },
    {
      id: 'empath', name: 'The Empath', code: 'EMP',
      vec: { O: 1.0, C: 0, E: 0.2, A: 1.4, N: 0.8 },
      tagline: 'Attuned to people, meaning and nuance.',
      description: 'You feel the emotional weather in a room and care deeply about others. Imaginative and sensitive, you tend to find meaning in connection and creativity.',
      strengths: ['Emotional insight', 'Creating psychological safety'],
      growth: ['Protecting your energy', 'Stating needs and limits plainly']
    },
    {
      id: 'strategist', name: 'The Strategist', code: 'STR',
      vec: { O: 0.7, C: 1.1, E: 0.3, A: -1.2, N: -0.8 },
      tagline: 'Cool-headed, competitive and plan-driven.',
      description: 'You separate emotion from analysis, play the long game and are comfortable with hard calls. You respect results more than approval.',
      strengths: ['Decisive, unsentimental judgment', 'Negotiation and resilience under pressure'],
      growth: ['Softening delivery of blunt feedback', 'Investing in trust, not just outcomes']
    },
    {
      id: 'maverick', name: 'The Maverick', code: 'MAV',
      vec: { O: 1.1, C: -1.0, E: 0.5, A: -1.0, N: 0.2 },
      tagline: 'Unconventional, independent, allergic to rules.',
      description: 'You question defaults and follow your own compass, often into territory others have not considered. Rules and routines are suggestions at best.',
      strengths: ['Originality and nerve', 'Challenging groupthink'],
      growth: ['Choosing battles', 'Making commitments others can count on']
    },
    {
      id: 'anchor', name: 'The Anchor', code: 'ANC',
      vec: { O: 0, C: 0.5, E: 0.2, A: 0.8, N: -1.3 },
      tagline: 'Calm, warm and hard to rattle.',
      description: 'Your emotional steadiness is your signature. You stay level when things get turbulent, and that helps everyone around you do the same.',
      strengths: ['Composure in a crisis', 'Steady, kind presence'],
      growth: ['Noticing distress in others that you do not feel yourself', 'Pushing past comfortable defaults']
    },
    {
      id: 'observer', name: 'The Observer', code: 'OBS',
      vec: { O: 1.0, C: 0.2, E: -1.3, A: 0.1, N: 0.2 },
      tagline: 'Reflective, inward and idea-hungry.',
      description: 'You process the world deeply and prefer meaningful depth over broad social contact. Rich inner life, careful speech, and a taste for ideas.',
      strengths: ['Deep focus and original thinking', 'Thoughtful one-to-one connection'],
      growth: ['Sharing half-formed ideas earlier', 'Letting people see more of your thinking']
    },
    {
      id: 'equilibrist', name: 'The Equilibrist', code: 'EQL',
      vec: { O: 0, C: 0, E: 0, A: 0, N: 0 },
      tagline: 'Balanced across the board; flexes with context.',
      description: 'No single dimension dominates your profile. You tend to meet situations on their terms, drawing on whichever style fits.',
      strengths: ['Versatility', 'Few extreme blind spots'],
      growth: ['Deciding which strengths to deliberately amplify', 'Choosing a direction rather than defaulting to the middle']
    }
  ];

  /* Narrative copy per trait and band group (low <35th pct, mid 35–65, high >65). */
  PSY.NARRATIVE = {
    O: {
      low: {
        summary: 'You value the practical, proven and concrete, and prefer clear methods to speculation. Novelty needs to earn its place.',
        strength: 'Grounded judgment and dependable execution of established methods.',
        watch: 'You may dismiss unconventional ideas too quickly. Try small, low-risk experiments.'
      },
      mid: {
        summary: 'You mix curiosity with pragmatism: open to new ideas when they show clear value, comfortable with the familiar when they do not.',
        strength: 'Balanced approach to innovation and tradition.',
        watch: 'Under pressure you may default to the familiar. Deliberately sample new inputs.'
      },
      high: {
        summary: 'You are imaginative, curious and drawn to ideas, art and novelty. You question assumptions and enjoy exploring possibilities.',
        strength: 'Creativity, learning agility and the ability to connect distant ideas.',
        watch: 'Many ideas, fewer finished. Pair exploration with deadlines and checkpoints.'
      }
    },
    C: {
      low: {
        summary: 'You favor flexibility and spontaneity over rigid structure. You adapt quickly but may find routines and deadlines draining.',
        strength: 'Improvisation and comfort with ambiguity.',
        watch: 'Loose ends can accumulate. Externalize commitments with one or two simple systems.'
      },
      mid: {
        summary: 'You can be organized when it matters and relaxed when it does not. Effort tends to follow interest and stakes.',
        strength: 'Pragmatic, context-aware effort.',
        watch: 'Consistency may swing with motivation. Anchor important goals to routines.'
      },
      high: {
        summary: 'You plan, prepare and follow through. High standards and self-discipline are central to how you work.',
        strength: 'Reliability, execution and attention to detail.',
        watch: 'Perfectionism and inflexibility. Schedule slack for the unplanned.'
      }
    },
    E: {
      low: {
        summary: 'You recharge in quieter settings and prefer depth over breadth in social contact. You tend to observe before acting and rarely seek the spotlight.',
        strength: 'Focused listening, independent work and thoughtful one-to-one connection.',
        watch: 'Your contributions can go unnoticed in loud groups. Practice voicing ideas early.'
      },
      mid: {
        summary: 'You flex between social and solitary modes depending on context. You can engage a crowd and also protect your downtime.',
        strength: 'Adaptable in groups of any size.',
        watch: 'You may over-commit socially or under-invest in recharge time. Notice which you need.'
      },
      high: {
        summary: 'You draw energy from people and activity. You tend to speak up, build momentum and enjoy being in the thick of things.',
        strength: 'Momentum, networking and motivating others.',
        watch: 'You may dominate airtime or struggle with long stretches of solitude. Leave room for quieter voices.'
      }
    },
    A: {
      low: {
        summary: 'You are direct and skeptical, and weigh facts above feelings in a dispute. You are comfortable challenging people when you disagree.',
        strength: 'Candid feedback, hard negotiation and resistance to groupthink.',
        watch: 'Bluntness can read as hostility. Softening delivery protects relationships.'
      },
      mid: {
        summary: 'You balance cooperation with self-advocacy, extending trust while still checking the evidence.',
        strength: 'Fair-minded mediation.',
        watch: 'You may hesitate between harmony and honesty. Decide in advance which matters more in each situation.'
      },
      high: {
        summary: 'You are warm, trusting and quick to help. Harmony and other people’s wellbeing weigh heavily in your decisions.',
        strength: 'Empathy, team cohesion and trust-building.',
        watch: 'You may avoid necessary conflict or over-give. Practice stating needs plainly.'
      }
    },
    N: {
      low: {
        summary: 'You stay even-keeled under pressure and recover quickly from setbacks. Stress registers, but rarely derails you.',
        strength: 'Calm in a crisis and steady decision-making.',
        watch: 'You may under-read risk or other people’s distress. Check in deliberately.'
      },
      mid: {
        summary: 'You experience a typical range of worry and mood shifts: sometimes unsettled, usually recoverable.',
        strength: 'Balanced awareness of risk.',
        watch: 'Stress can build unnoticed. Build regular recovery habits.'
      },
      high: {
        summary: 'You feel emotions intensely and notice threats early. Worry and stress can run hot, especially in uncertain situations.',
        strength: 'Vigilance, emotional depth and early warning on risks.',
        watch: 'Rumination and overload. Sleep, movement and structured reflection help; if distress is persistent, a professional can help.'
      }
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
