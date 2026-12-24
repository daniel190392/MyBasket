import { readFileSync } from 'fs';
import { join } from 'path';

const APP_DIR = join(__dirname, '../../../app');
const RES_DIR = join(APP_DIR, 'src/main/res');

describe('native header back button label', () => {
  // AppCompat translations win over `values` on a matching phone language, so
  // the override is needed in both folders and the other translations are not
  // packaged.
  it.each(['values', 'values-es'])('is "Volver" in %s', (folder) => {
    const xml = readFileSync(join(RES_DIR, folder, 'strings.xml'), 'utf8');

    expect(xml).toContain(
      '<string name="abc_action_bar_up_description">Volver</string>'
    );
  });

  it('packages no other library translations', () => {
    const gradle = readFileSync(join(APP_DIR, 'build.gradle.kts'), 'utf8');

    expect(gradle).toContain('localeFilters += "es"');
  });
});
