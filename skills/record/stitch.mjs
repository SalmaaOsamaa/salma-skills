import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

const CANVAS = { width: 1280, height: 800 };
const FPS = 25;
const CARD_SECONDS = { min: 3, max: 8, base: 1.5, wordsPerSecond: 3.5 };
const LIST_CARD_MAX_SECONDS = 12;
const OPENING_CARD_SECONDS = 4;
const SECTION_CARD_SECONDS = 3;
const WRAP_AT = 46;
const BACKGROUND = { heading: '0x0b1f3a', scenario: '0x172b4d', letterbox: '0x0d0f12' };
const BACKDROP_SHADE = 'black@0.80';
const BACKDROP_BLUR_SIGMA = 3;
const BACKDROP_FALLBACK_SECONDS_FROM_END = 2;
const DEFAULT_MAX_TOTAL_SECONDS = 600;
const MAX_SCENARIO_CLIP_SECONDS = 10;
const CLOSING_CARDS_BUDGET_SECONDS = 40;
const FONT_CANDIDATES = [
  'C:/Windows/Fonts/segoeui.ttf',
  'C:/Windows/Fonts/arial.ttf',
  '/System/Library/Fonts/Supplemental/Arial.ttf',
  '/Library/Fonts/Arial.ttf',
  '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
];
const ENCODE = ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '28', '-pix_fmt', 'yuv420p', '-r', String(FPS), '-an'];
const EXIT = { usage: 1, missingTool: 2, redRun: 3 };

const exitWith = (message, code = EXIT.usage) => {
  process.stderr.write(`${message}\n`);
  process.exit(code);
};

const { values: args } = parseArgs({
  options: {
    journey: { type: 'string', multiple: true },
    report: { type: 'string', multiple: true },
    plan: { type: 'string' },
    out: { type: 'string' },
    heading: { type: 'string', default: 'Recording' },
    commit: { type: 'string' },
    backdrop: { type: 'string' },
    font: { type: 'string' },
    'max-seconds': { type: 'string' },
    'primary-project': { type: 'string' },
    'dry-run': { type: 'boolean', default: false }
  }
});

if (!args.report?.length && !args.journey?.length) {
  exitWith('Pass at least one --journey or --report <playwright json report>, in the order to play them');
}
if (!args.out && !args['dry-run']) exitWith('--out <file.mp4> is required');

const MAX_TOTAL_SECONDS = Number(args['max-seconds'] ?? DEFAULT_MAX_TOTAL_SECONDS);

const withoutTags = title => title.replace(/\s+@[\w-]+/g, '').trim();

const firstFailedStep = steps => {
  for (const step of steps ?? []) {
    const inner = firstFailedStep(step.steps);
    if (inner) return inner;
    if (step.error) return step.title;
  }
  return '';
};

const collectTests = (suite, describes, into) => {
  for (const spec of suite.specs ?? []) {
    for (const test of spec.tests ?? []) {
      const result = test.results?.at(-1);
      into.push({
        project: test.projectName || 'default',
        file: spec.file,
        line: spec.line,
        criterion: describes.map(withoutTags).join(' › '),
        title: withoutTags(spec.title),
        status: result?.status ?? 'skipped',
        failedStep: firstFailedStep(result?.steps),
        videos: (result?.attachments ?? [])
          .filter(attachment => attachment.name === 'video' && attachment.path)
          .map(attachment => attachment.path),
        backdrops: (result?.attachments ?? [])
          .filter(attachment => attachment.name === 'backdrop' && attachment.path)
          .map(attachment => attachment.path)
      });
    }
  }
  for (const child of suite.suites ?? []) collectTests(child, [...describes, child.title], into);
};

const readReport = path => {
  if (!existsSync(path)) exitWith(`No report at ${path}`);
  const report = JSON.parse(readFileSync(path, 'utf8'));
  const tests = [];
  for (const fileSuite of report.suites ?? []) collectTests(fileSuite, [], tests);
  return tests;
};

const readPlan = path => {
  if (!path) return { captions: {}, shownInJourney: [], categories: {}, offscreen: [], manual: [] };
  if (!existsSync(path)) exitWith(`No plan at ${path}`);
  const plan = JSON.parse(readFileSync(path, 'utf8'));
  return {
    captions: plan.captions ?? {},
    shownInJourney: plan.shownInJourney ?? [],
    categories: plan.categories ?? {},
    offscreen: plan.offscreen ?? [],
    manual: plan.manual ?? []
  };
};

const plan = readPlan(args.plan);
const enrich = test => ({
  ...test,
  caption: plan.captions[test.title] ?? '',
  category: plan.categories[test.title] ?? ''
});
const journeyTests = (args.journey ?? []).flatMap(readReport).map(enrich);
const reportTests = (args.report ?? []).flatMap(readReport).map(enrich);
const allTests = [...journeyTests, ...reportTests];

const shownInJourney = new Set(plan.shownInJourney);
const offscreen = new Set(plan.offscreen);
const categoryOrder = [...new Set(Object.values(plan.categories))];
const projectOrder = [...new Set(allTests.map(test => test.project))];
const inProjectOrder = tests => projectOrder.flatMap(project => tests.filter(test => test.project === project));
const inCategoryOrder = tests =>
  [...categoryOrder, ''].flatMap(category => inProjectOrder(tests.filter(test => test.category === category)));
const hasVideo = test => test.videos.length > 0;
const scenarioKey = test => `${test.file}:${test.line}:${test.title}`;
const countScenarios = tests => new Set(tests.map(scenarioKey)).size;

const primaryProject = args['primary-project'] ?? projectOrder[0];
const isDeviceCategory = category => /device/i.test(category ?? '');
const dedupeByProject = tests => {
  const groups = new Map();
  for (const test of tests) {
    const key = scenarioKey(test);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(test);
  }
  return [...groups.values()].flatMap(group =>
    isDeviceCategory(group[0].category) ? group : [group.find(test => test.project === primaryProject) ?? group[0]]
  );
};

const runTool = (tool, toolArgs, cwd) => {
  const run = spawnSync(tool, ['-hide_banner', '-loglevel', 'error', ...toolArgs], { cwd, encoding: 'utf8' });
  if (run.error?.code === 'ENOENT') {
    exitWith(`${tool} is not installed. Windows: winget install Gyan.FFmpeg · macOS: brew install ffmpeg`, EXIT.missingTool);
  }
  if (run.status !== 0) exitWith(`${tool} failed: ${(run.stderr ?? '').trim().split('\n').slice(-5).join('\n')}`);
  return run.stdout;
};

runTool('ffmpeg', ['-version']);
runTool('ffprobe', ['-version']);

const probeSeconds = path => parseFloat(runTool('ffprobe', ['-show_entries', 'format=duration', '-of', 'csv=p=0', resolve(path)])) || 0;
const clipSeconds = test => test.videos.reduce((sum, video) => sum + probeSeconds(video), 0);

const countWords = text => text.split(/\s+/).filter(Boolean).length;
const readingSeconds = (text, max = CARD_SECONDS.max) => {
  const { min, base, wordsPerSecond } = CARD_SECONDS;
  return Math.min(max, Math.max(min, base + countWords(text) / wordsPerSecond));
};

const journeyClips = inProjectOrder(dedupeByProject(journeyTests.filter(hasVideo)));

const candidatePart2 = inCategoryOrder(
  dedupeByProject(reportTests.filter(test => hasVideo(test) && !shownInJourney.has(test.title) && !offscreen.has(test.title)))
);

let budgetLeft = MAX_TOTAL_SECONDS - OPENING_CARD_SECONDS - CLOSING_CARDS_BUDGET_SECONDS;
if (journeyClips.length > 0) budgetLeft -= SECTION_CARD_SECONDS;
for (const test of journeyClips) budgetLeft -= readingSeconds(`${test.title} ${test.caption}`) + clipSeconds(test);
if (candidatePart2.length > 0) budgetLeft -= SECTION_CARD_SECONDS;

const remainingClips = [];
const cutForLength = [];
for (const test of candidatePart2) {
  const rawDuration = clipSeconds(test);
  const trimSeconds = rawDuration > MAX_SCENARIO_CLIP_SECONDS ? rawDuration - MAX_SCENARIO_CLIP_SECONDS : 0;
  const cost = readingSeconds(`${test.title} ${test.caption}`) + Math.min(rawDuration, MAX_SCENARIO_CLIP_SECONDS);
  if (cost <= budgetLeft) {
    remainingClips.push({ ...test, trimSeconds });
    budgetLeft -= cost;
  } else {
    cutForLength.push(test);
  }
}

const offscreenTests = reportTests.filter(test => offscreen.has(test.title));
const played = [...journeyClips, ...remainingClips];

const failed = allTests.filter(test => test.status !== 'passed' && test.status !== 'skipped');
const withoutVideo = allTests.filter(test => !hasVideo(test) && !offscreen.has(test.title));
const withoutCaption = args.plan ? played.filter(test => !test.caption) : [];
const withoutCategory = journeyClips.length > 0 ? remainingClips.filter(test => !test.category) : [];
const knownTitles = new Set(allTests.map(test => test.title));
const unmatchedPlanTitles = [
  ...new Set([...shownInJourney, ...offscreen, ...Object.keys(plan.captions), ...Object.keys(plan.categories)])
].filter(title => !knownTitles.has(title));

const describeTest = test => ({
  project: test.project,
  ...(test.category ? { category: test.category } : {}),
  criterion: test.criterion,
  title: test.title,
  status: test.status,
  ...(test.failedStep ? { failedStep: test.failedStep } : {}),
  spec: `${test.file}:${test.line}`
});

const summary = {
  scenarios: countScenarios(allTests),
  journey: { scenarios: countScenarios(journeyClips), clips: journeyClips.length },
  remaining: { scenarios: countScenarios(remainingClips), clips: remainingClips.length },
  shownInJourney: countScenarios(reportTests.filter(test => shownInJourney.has(test.title))),
  offscreen: countScenarios(offscreenTests),
  manual: plan.manual.length,
  categories: Object.fromEntries(
    categoryOrder.map(category => [
      category,
      countScenarios(remainingClips.filter(test => test.category === category))
    ])
  ),
  projects: projectOrder,
  primaryProject,
  maxSeconds: MAX_TOTAL_SECONDS,
  cutForLength: cutForLength.map(describeTest),
  failed: failed.map(describeTest),
  withoutVideo: withoutVideo.map(describeTest),
  withoutCaption: withoutCaption.map(describeTest),
  withoutCategory: withoutCategory.map(describeTest),
  unmatchedPlanTitles
};

if (args['dry-run']) {
  const order = [
    ...journeyClips.map(test => ({ part: 1, ...describeTest(test) })),
    ...remainingClips.map(test => ({ part: 2, ...describeTest(test) }))
  ];
  process.stdout.write(`${JSON.stringify({ ...summary, order }, null, 2)}\n`);
  process.exit(0);
}

if (failed.length > 0) {
  const lines = failed.map(
    test => `  ${test.project} · ${test.title}${test.failedStep ? ` · at ${test.failedStep}` : ''}`
  );
  exitWith(
    [`${failed.length} failed. A red run is fixed, not filmed:`, ...lines].join('\n'),
    EXIT.redRun
  );
}

if (played.length === 0) exitWith('No test in these reports has a video to play. Was the run made with E2E_VIDEO=on?');

const fontPath = args.font ?? FONT_CANDIDATES.find(candidate => existsSync(candidate));
if (!fontPath) exitWith('No font found for the title cards. Pass one with --font <file.ttf>');

const outPath = resolve(args.out);
const partsDir = outPath.replace(/\.mp4$/i, '') + '-parts';
rmSync(partsDir, { recursive: true, force: true });
mkdirSync(partsDir, { recursive: true });
mkdirSync(dirname(outPath), { recursive: true });
copyFileSync(fontPath, join(partsDir, 'font.ttf'));

const wrap = (text, width) =>
  text.split(/\s+/).reduce((lines, word) => {
    const last = lines.at(-1);
    if (last !== undefined && `${last} ${word}`.length <= width) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
    return lines;
  }, []);

const small = text => wrap(text, WRAP_AT * 1.6).map(line => ({ text: line, size: 24, alpha: 0.72 }));
const medium = text => wrap(text, WRAP_AT * 1.35).map(line => ({ text: line, size: 28, alpha: 0.92 }));
const large = text => wrap(text, WRAP_AT).map(line => ({ text: line, size: 40, alpha: 1 }));
const gap = () => [{ text: '', size: 16, alpha: 0 }];
const plural = (count, word) => `${count} ${count === 1 ? word : `${word}s`}`;
const sentenceCase = text => text.charAt(0).toUpperCase() + text.slice(1);

const BACKDROP_FILE = 'backdrop.png';

const shadeIntoBackdrop = inputArgs => {
  const shade = [
    `scale=${CANVAS.width}:${CANVAS.height}:force_original_aspect_ratio=increase`,
    `crop=${CANVAS.width}:${CANVAS.height}`,
    `gblur=sigma=${BACKDROP_BLUR_SIGMA}`,
    `drawbox=x=0:y=0:w=iw:h=ih:color=${BACKDROP_SHADE}:t=fill`
  ].join(',');
  runTool('ffmpeg', ['-y', ...inputArgs, '-vf', shade, '-frames:v', '1', BACKDROP_FILE], partsDir);
  return true;
};

const journeyScreenshot = () => {
  const withScreenshot = journeyTests.filter(test => test.backdrops.length > 0);
  const widest = withScreenshot.find(test => /desktop/i.test(test.project)) ?? withScreenshot.at(-1);
  return widest?.backdrops.at(-1);
};

const prepareBackdrop = () => {
  const screenshot = args.backdrop ?? journeyScreenshot();
  if (screenshot && existsSync(screenshot)) return shadeIntoBackdrop(['-i', resolve(screenshot)]);
  const lastJourneyClip = journeyClips.at(-1)?.videos.at(-1);
  if (lastJourneyClip) {
    return shadeIntoBackdrop(['-sseof', `-${BACKDROP_FALLBACK_SECONDS_FROM_END}`, '-i', resolve(lastJourneyClip)]);
  }
  return false;
};

const hasBackdrop = prepareBackdrop();

const segments = [];
const nextSegmentName = () => `${String(segments.length).padStart(3, '0')}.mp4`;

const cardInput = (background, seconds) =>
  hasBackdrop
    ? ['-loop', '1', '-framerate', String(FPS), '-t', String(seconds), '-i', BACKDROP_FILE]
    : ['-f', 'lavfi', '-i', `color=c=${background}:s=${CANVAS.width}x${CANVAS.height}:d=${seconds}:r=${FPS}`];

const addCard = (lines, background, seconds) => {
  const name = nextSegmentName();
  const lineHeight = line => Math.round(line.size * 1.5);
  const blockHeight = lines.reduce((sum, line) => sum + lineHeight(line), 0);
  let top = Math.max(24, Math.round((CANVAS.height - blockHeight) / 2));
  const drawn = lines.flatMap((line, index) => {
    const y = top;
    top += lineHeight(line);
    if (!line.text) return [];
    const textFile = `${name}-${index}.txt`;
    writeFileSync(join(partsDir, textFile), line.text, 'utf8');
    return [
      `drawtext=fontfile=font.ttf:textfile=${textFile}:expansion=none:fontsize=${line.size}:fontcolor=white@${line.alpha}:x=(w-text_w)/2:y=${y}`
    ];
  });
  runTool('ffmpeg', ['-y', ...cardInput(background, seconds), '-vf', drawn.join(',') || 'null', ...ENCODE, name], partsDir);
  segments.push(name);
};

const addClip = (videoPath, trimStartSeconds = 0) => {
  const name = nextSegmentName();
  const fit = [
    `scale=${CANVAS.width}:${CANVAS.height}:force_original_aspect_ratio=decrease`,
    `pad=${CANVAS.width}:${CANVAS.height}:(ow-iw)/2:(oh-ih)/2:color=${BACKGROUND.letterbox}`,
    'setsar=1',
    `fps=${FPS}`
  ].join(',');
  const seek = trimStartSeconds > 0 ? ['-ss', String(trimStartSeconds)] : [];
  runTool('ffmpeg', ['-y', ...seek, '-i', resolve(videoPath), '-vf', fit, ...ENCODE, name], partsDir);
  segments.push(name);
};

const positionsInProject = clips =>
  new Map(
    projectOrder.flatMap(project => {
      const inProject = clips.filter(test => test.project === project);
      return inProject.map((test, index) => [test, { index: index + 1, total: inProject.length }]);
    })
  );

const addScenario = (test, { index, total }) => {
  const position = total > 1 ? ` · ${index} of ${total}` : '';
  const category = test.category ? `${test.category} · ` : '';
  addCard(
    [
      ...small(`${category}${test.project}${position}`),
      ...gap(),
      ...(test.criterion ? small(test.criterion) : []),
      ...large(sentenceCase(test.title)),
      ...(test.caption ? [...gap(), ...gap(), ...medium(test.caption)] : [])
    ],
    BACKGROUND.scenario,
    readingSeconds(`${test.title} ${test.caption}`)
  );
  for (const video of test.videos) addClip(video, test.trimSeconds ?? 0);
};

const projectsOf = tests => [...new Set(tests.map(test => test.project))];
const hasJourney = journeyClips.length > 0;
const partTwoTitle = "Part 2 · What a normal visit can't show";

addCard(
  [
    ...large(args.heading),
    ...gap(),
    ...(hasJourney
      ? [
          ...small("Part 1 · A guest's visit"),
          ...(remainingClips.length > 0
            ? small(`Part 2 · ${plural(countScenarios(remainingClips), 'case')} a normal visit can't show`)
            : [])
        ]
      : small(plural(countScenarios(played), 'scenario'))),
    ...small(projectOrder.join(' then ')),
    ...(args.commit ? small(`commit ${args.commit}`) : [])
  ],
  BACKGROUND.heading,
  OPENING_CARD_SECONDS
);

if (hasJourney) {
  addCard(
    [
      ...large("Part 1 · A guest's visit"),
      ...gap(),
      ...small(`One visit, start to finish, on ${projectsOf(journeyClips).join(' then ')}`)
    ],
    BACKGROUND.heading,
    SECTION_CARD_SECONDS
  );
  const journeyPositions = positionsInProject(journeyClips);
  for (const test of journeyClips) addScenario(test, journeyPositions.get(test));
}

if (remainingClips.length > 0) {
  if (hasJourney) {
    const categories = categoryOrder.filter(category => remainingClips.some(test => test.category === category));
    addCard(
      [
        ...large(partTwoTitle),
        ...gap(),
        ...small(plural(countScenarios(remainingClips), 'case')),
        ...(categories.length > 0 ? small(categories.join(' · ')) : [])
      ],
      BACKGROUND.heading,
      SECTION_CARD_SECONDS
    );
  }
  const remainingPositions = positionsInProject(remainingClips);
  for (const test of remainingClips) addScenario(test, remainingPositions.get(test));
}

if (cutForLength.length > 0) {
  const scenarios = [...new Map(cutForLength.map(test => [scenarioKey(test), test])).values()];
  const passedOn = scenario => cutForLength.filter(test => scenarioKey(test) === scenarioKey(scenario)).map(test => test.project);
  const items = scenarios.map(scenario => `${sentenceCase(scenario.title)} · passed on ${passedOn(scenario).join(', ')}`);
  addCard(
    [
      ...large(`Also proved · trimmed to keep this under ${Math.round(MAX_TOTAL_SECONDS / 60)} minutes`),
      ...gap(),
      ...items.flatMap(item => [...medium(item), ...gap()])
    ],
    BACKGROUND.heading,
    readingSeconds(items.join(' '), LIST_CARD_MAX_SECONDS)
  );
}

if (offscreenTests.length > 0) {
  const scenarios = [...new Map(offscreenTests.map(test => [scenarioKey(test), test])).values()];
  const passedOn = scenario =>
    offscreenTests.filter(test => scenarioKey(test) === scenarioKey(scenario)).map(test => test.project);
  const items = scenarios.map(scenario => `${sentenceCase(scenario.title)} · passed on ${passedOn(scenario).join(', ')}`);
  addCard(
    [...large('Checked in this run, not visible on screen'), ...gap(), ...items.flatMap(item => [...medium(item), ...gap()])],
    BACKGROUND.heading,
    readingSeconds(items.join(' '), LIST_CARD_MAX_SECONDS)
  );
}

if (plan.manual.length > 0) {
  addCard(
    [
      ...large('Not in this video · check by hand'),
      ...gap(),
      ...plan.manual.flatMap(item => [...medium(item), ...gap()])
    ],
    BACKGROUND.heading,
    readingSeconds(plan.manual.join(' '), LIST_CARD_MAX_SECONDS)
  );
}

writeFileSync(join(partsDir, 'list.txt'), segments.map(name => `file '${name}'`).join('\n'), 'utf8');
runTool('ffmpeg', ['-y', '-f', 'concat', '-safe', '0', '-i', 'list.txt', '-c', 'copy', '-movflags', '+faststart', outPath], partsDir);

const seconds = Number(
  runTool('ffprobe', ['-show_entries', 'format=duration', '-of', 'csv=p=0', outPath], partsDir).trim()
);
rmSync(partsDir, { recursive: true, force: true });

process.stdout.write(
  `${JSON.stringify(
    {
      out: outPath,
      megabytes: Math.round((statSync(outPath).size / 1024 / 1024) * 10) / 10,
      seconds: Math.round(seconds),
      ...summary
    },
    null,
    2
  )}\n`
);
