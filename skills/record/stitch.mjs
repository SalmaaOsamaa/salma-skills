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
const MAX_SCENARIO_CLIP_SECONDS = 60;
const FONT_CANDIDATES = [
  'C:/Windows/Fonts/segoeui.ttf',
  'C:/Windows/Fonts/arial.ttf',
  '/System/Library/Fonts/Supplemental/Arial.ttf',
  '/Library/Fonts/Arial.ttf',
  '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
];
const ENCODE = ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '28', '-pix_fmt', 'yuv420p', '-r', String(FPS), '-an'];
const EXIT = { usage: 1, missingTool: 2, redRun: 3 };
const PROOFS = ['journey', 'film', 'offscreen', 'manual', 'gap'];
const RUN_PROOFS = ['film', 'offscreen'];
const NOT_FILMED_REASON = { manual: 'check by hand', gap: 'no spec yet' };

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
    'primary-project': { type: 'string' },
    'dry-run': { type: 'boolean', default: false },
    'print-run': { type: 'boolean', default: false }
  }
});

const readPlan = path => {
  if (!path) exitWith('--plan <plan.json> is required: it names the acceptance criteria the video films');
  if (!existsSync(path)) exitWith(`No plan at ${path}`);
  const plan = JSON.parse(readFileSync(path, 'utf8'));
  if (!Array.isArray(plan.criteria)) {
    exitWith(
      `${path} has no criteria list, so it predates AC-only recording. Rewrite it in the shape record's step 2 gives.`
    );
  }
  const malformed = plan.criteria.filter(
    criterion =>
      !criterion.id ||
      !criterion.text ||
      !PROOFS.includes(criterion.proof) ||
      (RUN_PROOFS.includes(criterion.proof) && (!criterion.title || !criterion.spec))
  );
  if (malformed.length > 0) {
    exitWith(
      [
        `Every criterion needs id, text and proof (${PROOFS.join(' | ')}), and a title and spec when the proof is ${RUN_PROOFS.join(' or ')}:`,
        ...malformed.map(criterion => `  ${JSON.stringify(criterion)}`)
      ].join('\n')
    );
  }
  return { captions: plan.captions ?? {}, criteria: plan.criteria };
};

const plan = readPlan(args.plan);
const criteriaProvedBy = proof => plan.criteria.filter(criterion => criterion.proof === proof);
const criteriaToRun = plan.criteria.filter(criterion => RUN_PROOFS.includes(criterion.proof));
const asShellSafeGrep = title => title.trim().replace(/[^A-Za-z0-9 ]/g, '.');

if (args['print-run']) {
  process.stdout.write(
    `${JSON.stringify(
      {
        files: [...new Set(criteriaToRun.map(criterion => criterion.spec))],
        grep: criteriaToRun.map(criterion => asShellSafeGrep(criterion.title)).join('|')
      },
      null,
      2
    )}\n`
  );
  process.exit(0);
}

if (!args.report?.length && !args.journey?.length) {
  exitWith('Pass at least one --journey or --report <playwright json report>, in the order to play them');
}
if (!args.out && !args['dry-run']) exitWith('--out <file.mp4> is required');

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

const withCaption = test => ({ ...test, caption: plan.captions[test.title] ?? '' });
const journeyTests = (args.journey ?? []).flatMap(readReport).map(withCaption);
const reportTests = (args.report ?? []).flatMap(readReport).map(withCaption);
const allTests = [...journeyTests, ...reportTests];

const projectOrder = [...new Set(allTests.map(test => test.project))];
const primaryProject = args['primary-project'] ?? projectOrder[0];
const passed = test => test.status === 'passed';
const hasVideo = test => test.videos.length > 0;
const scenarioKey = test => `${test.file}:${test.line}:${test.title}`;
const inProjectOrder = tests => projectOrder.flatMap(project => tests.filter(test => test.project === project));
const groupByScenario = tests => [
  ...tests
    .reduce((groups, test) => groups.set(scenarioKey(test), [...(groups.get(scenarioKey(test)) ?? []), test]), new Map())
    .values()
];

const footageOf = (tests, bothViewports = false) =>
  groupByScenario(tests).flatMap(group => {
    const watchable = group.filter(passed);
    if (bothViewports) return inProjectOrder(watchable);
    const primary = watchable.find(test => test.project === primaryProject) ?? watchable[0];
    return primary ? [primary] : [];
  });

const testsFor = criterion => reportTests.filter(test => test.title === criterion.title);
const isProved = criterion =>
  criterion.proof === 'journey' ? journeyTests.some(passed) : testsFor(criterion).some(passed);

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

const journeyFootage = footageOf(journeyTests);
const journeyClips = journeyFootage.filter(hasVideo);

const filmedFootage = criteriaProvedBy('film').map(criterion => ({
  criterion,
  footage: footageOf(testsFor(criterion), criterion.bothViewports === true)
}));
const filmedCriteria = filmedFootage.filter(({ footage }) => footage.some(hasVideo));
const criterionClips = filmedCriteria.flatMap(({ criterion, footage }, index) =>
  footage.filter(hasVideo).map(test => ({
    ...test,
    acceptance: criterion,
    position: { index: index + 1, total: filmedCriteria.length },
    trimSeconds: Math.max(0, clipSeconds(test) - MAX_SCENARIO_CLIP_SECONDS)
  }))
);

const played = [...journeyClips, ...criterionClips];
const namedTitles = new Set(criteriaToRun.map(criterion => criterion.title));

const failed = allTests.filter(test => !passed(test) && test.status !== 'skipped');
const withoutVideo = [...journeyFootage, ...filmedFootage.flatMap(({ footage }) => footage)].filter(
  test => !hasVideo(test)
);
const withoutCaption = played.filter(test => !test.caption);
const unproved = plan.criteria.filter(
  criterion => ['journey', ...RUN_PROOFS].includes(criterion.proof) && !isProved(criterion)
);
const notInPlan = groupByScenario(reportTests.filter(test => !namedTitles.has(test.title))).map(group => group[0]);

const describeTest = test => ({
  project: test.project,
  criterion: test.criterion,
  title: test.title,
  status: test.status,
  ...(test.failedStep ? { failedStep: test.failedStep } : {}),
  spec: `${test.file}:${test.line}`
});
const describeCriterion = criterion =>
  `${criterion.id} · ${criterion.proof === 'journey' ? 'the journey' : criterion.title}`;
const idsProvedBy = proof => criteriaProvedBy(proof).map(criterion => criterion.id);

const summary = {
  criteria: plan.criteria.length,
  inJourney: idsProvedBy('journey'),
  filmed: idsProvedBy('film'),
  offscreen: idsProvedBy('offscreen'),
  manual: idsProvedBy('manual'),
  gaps: idsProvedBy('gap'),
  clips: { journey: journeyClips.length, criteria: criterionClips.length },
  projects: projectOrder,
  primaryProject,
  failed: failed.map(describeTest),
  withoutVideo: withoutVideo.map(describeTest),
  withoutCaption: withoutCaption.map(describeTest),
  unproved: unproved.map(describeCriterion),
  notInPlan: notInPlan.map(describeTest)
};

if (args['dry-run']) {
  const order = [
    ...journeyClips.map(test => ({ part: 1, ...describeTest(test) })),
    ...criterionClips.map(test => ({ part: 2, ac: test.acceptance.id, ...describeTest(test) }))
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

if (unproved.length > 0) {
  exitWith(
    [
      'These criteria have no passing test in the reports, so the video would claim what the run never proved:',
      ...unproved.map(criterion => `  ${describeCriterion(criterion)}`)
    ].join('\n')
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
const acceptanceCriteria = count => `${count} acceptance ${count === 1 ? 'criterion' : 'criteria'}`;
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

const addJourneyClip = (test, { index, total }) => {
  const position = total > 1 ? ` · ${index} of ${total}` : '';
  addCard(
    [
      ...small(`${test.project}${position}`),
      ...gap(),
      ...(test.criterion ? small(test.criterion) : []),
      ...large(sentenceCase(test.title)),
      ...(test.caption ? [...gap(), ...gap(), ...medium(test.caption)] : [])
    ],
    BACKGROUND.scenario,
    readingSeconds(`${test.title} ${test.caption}`)
  );
  for (const video of test.videos) addClip(video);
};

const addCriterionClip = test => {
  const { acceptance, position } = test;
  addCard(
    [
      ...small(`${acceptance.id} · ${position.index} of ${position.total} · ${test.project}`),
      ...gap(),
      ...large(sentenceCase(acceptance.text)),
      ...(test.caption ? [...gap(), ...gap(), ...medium(test.caption)] : []),
      ...gap(),
      ...small(sentenceCase(test.title))
    ],
    BACKGROUND.scenario,
    readingSeconds(`${acceptance.text} ${test.caption}`)
  );
  for (const video of test.videos) addClip(video, test.trimSeconds);
};

const projectsOf = tests => [...new Set(tests.map(test => test.project))];
const hasJourney = journeyClips.length > 0;
const journeyMoments = criteriaProvedBy('journey').map(criterion =>
  criterion.step ? `${criterion.id} at step ${criterion.step}` : criterion.id
);

addCard(
  [
    ...large(args.heading),
    ...gap(),
    ...(hasJourney ? small("Part 1 · A guest's visit") : []),
    ...(filmedCriteria.length > 0
      ? small(`${hasJourney ? 'Part 2 · ' : ''}${acceptanceCriteria(filmedCriteria.length)}`)
      : []),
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
      ...small(`One visit, start to finish, on ${projectsOf(journeyClips).join(' then ')}`),
      ...(journeyMoments.length > 0 ? small(`Shows ${journeyMoments.join(' · ')}`) : [])
    ],
    BACKGROUND.heading,
    Math.max(SECTION_CARD_SECONDS, readingSeconds(journeyMoments.join(' ')))
  );
  const journeyPositions = positionsInProject(journeyClips);
  for (const test of journeyClips) addJourneyClip(test, journeyPositions.get(test));
}

if (criterionClips.length > 0) {
  if (hasJourney) {
    addCard(
      [
        ...large('Part 2 · The acceptance criteria'),
        ...gap(),
        ...small(filmedCriteria.map(({ criterion }) => criterion.id).join(' · '))
      ],
      BACKGROUND.heading,
      SECTION_CARD_SECONDS
    );
  }
  for (const test of criterionClips) addCriterionClip(test);
}

const offscreenCriteria = criteriaProvedBy('offscreen');
if (offscreenCriteria.length > 0) {
  const passedOn = criterion => projectsOf(inProjectOrder(testsFor(criterion).filter(passed)));
  const items = offscreenCriteria.map(
    criterion => `${criterion.id} · ${sentenceCase(criterion.text)} · passed on ${passedOn(criterion).join(', ')}`
  );
  addCard(
    [...large('Checked in this run, not visible on screen'), ...gap(), ...items.flatMap(item => [...medium(item), ...gap()])],
    BACKGROUND.heading,
    readingSeconds(items.join(' '), LIST_CARD_MAX_SECONDS)
  );
}

const notFilmedCriteria = plan.criteria.filter(criterion => Object.hasOwn(NOT_FILMED_REASON, criterion.proof));
if (notFilmedCriteria.length > 0) {
  const items = notFilmedCriteria.map(
    criterion => `${criterion.id} · ${sentenceCase(criterion.text)} · ${NOT_FILMED_REASON[criterion.proof]}`
  );
  addCard(
    [...large('Not in this video'), ...gap(), ...items.flatMap(item => [...medium(item), ...gap()])],
    BACKGROUND.heading,
    readingSeconds(items.join(' '), LIST_CARD_MAX_SECONDS)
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
