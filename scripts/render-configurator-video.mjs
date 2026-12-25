import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderVideoScenario } from './video/capture-engine.mjs';
import { parseFormats, VIDEO_FORMATS } from './video/formats.mjs';
import { addInscriptionScenario } from './video/scenarios/add-inscription.mjs';
import { configuratorHeroScenario } from './video/scenarios/configurator-hero.mjs';
import { foreverShiningBronzePlaque3dScenario } from './video/scenarios/forever-shining-bronze-plaque-3d.mjs';
import { foreverShiningButterfliesMotif3dScenario } from './video/scenarios/forever-shining-butterflies-motif-3d.mjs';
import { foreverShiningGranitePoll2Scenario } from './video/scenarios/forever-shining-granite-poll-2.mjs';
import { foreverShiningGranitePoll3Scenario } from './video/scenarios/forever-shining-granite-poll-3.mjs';
import { foreverShiningNatureMotif3dScenario } from './video/scenarios/forever-shining-nature-motif-3d.mjs';
import { foreverShiningReligiousMotif3dScenario } from './video/scenarios/forever-shining-religious-motif-3d.mjs';
import { headstonesDesignerGranitePollScenario } from './video/scenarios/headstones-designer-granite-poll.mjs';
import { headstonesDesignerHeartsMotif3dScenario } from './video/scenarios/headstones-designer-hearts-motif-3d.mjs';
import { headstonesDesignerInscription3dScenario } from './video/scenarios/headstones-designer-inscription-3d.mjs';
import { headstonesDesignerLaserPortraitScenario } from './video/scenarios/headstones-designer-laser-portrait.mjs';
import { headstonesDesignerMotif3dScenario } from './video/scenarios/headstones-designer-motif-3d.mjs';
import { headstonesDesignerShapePollScenario } from './video/scenarios/headstones-designer-shape-poll.mjs';
import { peterHiggsMemorialScenario } from './video/scenarios/peter-higgs-memorial.mjs';

const scenarios = new Map(
  [
    configuratorHeroScenario,
    addInscriptionScenario,
    foreverShiningBronzePlaque3dScenario,
    foreverShiningButterfliesMotif3dScenario,
    foreverShiningGranitePoll2Scenario,
    foreverShiningGranitePoll3Scenario,
    foreverShiningNatureMotif3dScenario,
    foreverShiningReligiousMotif3dScenario,
    headstonesDesignerGranitePollScenario,
    headstonesDesignerHeartsMotif3dScenario,
    headstonesDesignerShapePollScenario,
    headstonesDesignerInscription3dScenario,
    headstonesDesignerLaserPortraitScenario,
    headstonesDesignerMotif3dScenario,
    peterHiggsMemorialScenario,
  ].map((scenario) => [scenario.id, scenario]),
);
const rootDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);

function readArgument(name) {
  const index = process.argv.indexOf(`--${name}`);
  return index === -1 ? undefined : process.argv[index + 1];
}

async function main() {
  if (process.argv.includes('--list')) {
    for (const scenario of scenarios.values())
      console.log(`${scenario.id}\t${scenario.title}`);
    console.log(`formats\t${Object.keys(VIDEO_FORMATS).join(', ')}`);
    return;
  }
  const scenarioId = readArgument('scenario') ?? 'configurator-hero';
  const scenario = scenarios.get(scenarioId);
  if (!scenario)
    throw new Error(
      `Unknown scenario: ${scenarioId}. Available scenarios: ${[...scenarios.keys()].join(', ')}`,
    );
  const formats = parseFormats(
    readArgument('formats'),
    scenario.defaultFormats,
  );
  const baseUrl =
    readArgument('base-url') ??
    process.env.VIDEO_BASE_URL ??
    process.env.HERO_VIDEO_BASE_URL ??
    'http://127.0.0.1:3100';
  const outputDir = path.resolve(
    rootDir,
    readArgument('output-dir') ?? path.join('public', 'videos'),
  );
  console.log(`Rendering ${scenario.id}: ${formats.join(', ')}`);
  const outputs = await renderVideoScenario({
    rootDir,
    outputDir,
    baseUrl,
    scenario,
    formats,
  });
  if (
    outputDir === path.join(rootDir, 'public', 'videos') &&
    formats.includes('vertical')
  ) {
    const { syncGuides } = await import('./video/guides.mjs');
    await syncGuides();
  }
  for (const output of outputs) console.log(`Created ${output.mp4Output}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
