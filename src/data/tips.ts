import type { TipGuide } from '../types';

export const TIP_GUIDES: TipGuide[] = [
  {
    id: 'floor-zone-setup',
    title: 'Designing a 2×2 Meter Training Zone',
    category: 'Setup',
    readMinutes: 3,
    summary:
      'Friction kills home training more than lack of willpower. A dedicated floor patch that stays permanently ready doubles weekly adherence.',
    keyPrinciple: 'Reduce setup time under 30 seconds.',
    imageKey: 'corner',
    paragraphs: [
      'Most people fail to train at home not because the workouts are ineffective, but because moving the coffee table, searching for a band, and unrolling a dusty mat burns the small spark of motivation before the first rep.',
      'Claim one calm corner with at least two meters by two meters of unobstructed floor space. Keep your primary tool visible on a low shelf or upright beside a wall rather than buried inside a closet.',
      'Good ventilation and natural window light change how the space feels psychologically. When the corner feels like a small architectural studio rather than a cluttered storage spot, short daily sessions become natural.',
    ],
    checklist: [
      'Measure a clear 2×2 m floor patch free of sharp furniture edges',
      'Store mat and one primary weight within immediate arm’s reach',
      'Check ceiling clearance if doing overhead presses or swings',
      'Keep a filled steel water bottle dedicated to your training corner',
    ],
  },
  {
    id: 'overload-without-plates',
    title: 'Progressive Overload Without Heavy Plates',
    category: 'Strength',
    readMinutes: 4,
    summary:
      'You do not need a rack of iron plates to keep getting stronger. Manipulating tempo, leverage, pauses, and density creates genuine adaptation.',
    keyPrinciple: 'Change one lever per week instead of everything at once.',
    imageKey: 'strength',
    hasProgressionHelper: true,
    paragraphs: [
      'When your home dumbbells stay the same weight for months, muscle growth stalls only if your execution stays identical. Tension over time—and mechanical leverage—speak the exact same language to muscle fibers as extra steel.',
      'Start with tempo: a 3-second lowering phase and a 1-second bottom pause turn 10 ordinary push-ups or goblet squats into a demanding set that builds tendons as well as strength.',
      'Next, shift leverage: elevate the back foot into a split squat, press single-arm to force trunk bracing, or shorten rest intervals by 10 seconds every two weeks. Track your chosen lever cleanly so progression remains measurable.',
    ],
    checklist: [
      'Slow lowering phase from 1 second to 3 full seconds',
      'Add a dead-stop 1–2 second pause at the hardest position',
      'Shift from two-limb movements to staggered or single-limb work',
      'Increase clean reps before reaching for a heavier weight',
    ],
  },
  {
    id: 'quiet-apartment-conditioning',
    title: 'Quiet Conditioning for Shared Floors',
    category: 'Conditioning',
    readMinutes: 3,
    summary:
      'High-output conditioning does not require jumping jacks or floor-shaking burpees. Use low-impact density and isometric fatigue instead.',
    keyPrinciple: 'High heart rate comes from large muscle demand, not impact noise.',
    imageKey: 'hero',
    paragraphs: [
      'Worrying about downstairs neighbors subtly degrades workout quality—people half-rep movements or skip cardio altogether. Enable Quiet Mode in your Homefield profile to filter out every jumping and stomping drill.',
      'Replace high-impact drills with rhythmic compound pairings: alternating reverse lunges straight into slow mountain climbers, tempo squats to overhead reach, or crisp shadow boxing in socks.',
      'Isometric holds like wall sits and long-lever planks build intense metabolic burn in complete silence while sparing knees and ankles from unnecessary pounding.',
    ],
    checklist: [
      'Toggle Quiet Mode in your Profile to swap out high-impact drills',
      'Pair lower-body strength with upper-body push/pull for peripheral heart action',
      'Exhale rhythmically rather than holding your breath during long sets',
      'Use a dense cork or rubber mat to absorb footsteps and kettlebell touches',
    ],
  },
  {
    id: 'two-minute-rule',
    title: 'The Ten-Minute Minimum Standard',
    category: 'Habits',
    readMinutes: 3,
    summary:
      'Consistency outperforms heroic sporadic workouts. Establishing a non-negotiable minimum keeps momentum alive through busy weeks.',
    keyPrinciple: 'Never break the rhythm twice in a row.',
    imageKey: 'mobility',
    paragraphs: [
      'Ambitious 60-minute plans collapse the first week work runs late or sleep drops short. Instead of aiming for perfection, define a floor you can clear on your worst Tuesday: ten clean minutes.',
      'Psychologically, starting is the only expensive step. Tell yourself you only owe one round of today’s circuit or one quick Desk Reset. Often you will finish the whole session; on exhausted days, stopping at ten minutes preserves your identity as someone who trains.',
      'Track weekly active minutes instead of obsessing over a single streak number. Missing one day is normal recovery; three consecutive zero-day resets are what erode momentum.',
    ],
    checklist: [
      'Set a realistic weekly minute target inside your Profile',
      'Anchor training to an existing daily cue (after morning coffee or closing laptop)',
      'Keep a 10-minute Quiet session saved in Ideas for chaotic days',
      'Log short mobility flows — recovery counts toward consistency',
    ],
  },
  {
    id: 'breathing-mechanics',
    title: 'Breathing Mechanics Under Load',
    category: 'Recovery',
    readMinutes: 3,
    summary:
      'Proper rib positioning and nasal pacing immediately boost core stability, reduce neck tension, and speed heart-rate recovery between sets.',
    keyPrinciple: 'Quiet exhales during effort; full nasal recovery during rest.',
    paragraphs: [
      'Most home exercisers breathe shallowly into the collarbones during demanding reps, which triggers unnecessary shoulder shrugging and spikes perceived fatigue.',
      'Before lowering into a squat or push-up, take a calm 360-degree inhale around your lower ribs and waist. Exhale smoothly through the hardest sticking point to keep your spine supported without straining the neck.',
      'During rest periods, close your mouth and take slow nasal breaths with a slightly longer exhale (for example 4 seconds in, 6 seconds out) to bring your pulse down before the next set.',
    ],
    checklist: [
      'Practice 4-4-4-4 box breathing for 60 seconds after hard intervals',
      'Switch to nasal-only breathing during warm-ups and mobility work',
      'Keep jaw and shoulders unclenched during isometric holds',
      'Avoid breath-holding on long plank or wall-sit sets',
    ],
  },
  {
    id: 'equipment-hierarchy',
    title: 'The Minimalist Buying Hierarchy',
    category: 'Setup',
    readMinutes: 4,
    summary:
      'Spend money slowly and deliberately. Four compact items cover almost every athletic quality you can train inside an apartment.',
    keyPrinciple: 'Earn each piece of gear after two consistent months.',
    imageKey: 'conditioning',
    paragraphs: [
      'First tier: a dense non-slip mat (6–8 mm cork or natural rubber). It anchors your space, protects wrists and knees, and silences floor contact.',
      'Second tier: a single medium-weight kettlebell or a compact pair of adjustable dumbbells. With one honest weight you can hinge, squat, row, press, and carry.',
      'Third tier: a looped resistance band for pull-aparts, assisted pull-ups, and anti-rotation core work. Fourth tier: a doorframe pull-up bar or wooden gymnastic rings once pulling strength becomes a priority.',
    ],
    checklist: [
      'Tier 1: Non-slip cork or dense rubber mat',
      'Tier 2: One kettlebell or pair of dumbbells matching your press/squat strength',
      'Tier 3: Heavy + medium looped resistance bands',
      'Tier 4: Doorframe pull-up bar for vertical pulling balance',
    ],
  },
  {
    id: 'tendon-friendly-warmups',
    title: 'Five-Minute Warm-Ups That Actually Work',
    category: 'Recovery',
    readMinutes: 3,
    summary:
      'Skip static hamstring holds before strength work. Use gentle joint rotation, glute activation, and two crisp ramp-up sets instead.',
    keyPrinciple: 'Raise tissue temperature, groove the pattern, then add effort.',
    paragraphs: [
      'Cold joints resist full depth and force the lower back or shoulders to compensate. A good warm-up is brief, active, and specific to the movements coming next.',
      'Spend 60 seconds moving through Cat-Cow or World’s Greatest Stretch, 60 seconds waking up hips with Glute Bridges, and 60 seconds getting light heat via shadow boxing or brisk squats.',
      'Reserve longer static stretching and deep breathing for the end of your session when tissues are warm and ready to downshift.',
    ],
    checklist: [
      'Mobilize hips, ankles, and thoracic spine before loading',
      'Never skip the first slow exploratory rep of a new exercise',
      'Cut warm-up to 3 minutes on tight schedules rather than cutting the whole workout',
      'Save 60 seconds of slow exhales for the cool-down',
    ],
  },
  {
    id: 'retesting-cadence',
    title: 'How Often to Run Benchmark Tests',
    category: 'Habits',
    readMinutes: 2,
    summary:
      'Frequent testing causes burnout; never testing removes clear proof of progress. Aim for a calm monthly checkpoint.',
    keyPrinciple: 'Train most days, test once every 4 to 6 weeks.',
    paragraphs: [
      'When you train at home without gym machines or coaching eyes, it is easy to wonder whether the work is paying off. Standardized tests remove guesswork.',
      'Pick one or two tests every 4–6 weeks—ideally on a rested morning under similar conditions. Keep form standards honest; a smaller honest number gives far better feedback than inflated half-reps.',
      'Use your Homefield Tests radar to spot imbalances early. If push capacity climbs quickly while mobility or recovery heart rate lags behind, nudge your weekly focus for the next month.',
    ],
    checklist: [
      'Re-test every 4–6 weeks rather than every week',
      'Keep identical rest, footwear, and chair height between re-tests',
      'Compare only against your own previous baseline',
      'Adjust your Profile goal once a test highlights a clear weak link',
    ],
  },
];
