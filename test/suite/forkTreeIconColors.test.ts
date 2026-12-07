// 1C-MetadataTree: verifies neutral metadata icons.
import * as assert from 'assert';
import * as path from 'path';
import { installVscodeModuleStubForCoreTests } from '../helpers/vscodeModuleStub';
import { MetadataType } from '../../src/models/treeNode';

installVscodeModuleStubForCoreTests();
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { getIconForType } = require('../../src/providers/treeIconMapper') as typeof import('../../src/providers/treeIconMapper');

suite('Metadata tree icon colors', () => {
  test('metadata types with colorful symbol defaults use the neutral theme color', () => {
    for (const type of [
      MetadataType.Enum,
      MetadataType.EnumValue,
      MetadataType.ChartOfCharacteristicTypes,
      MetadataType.CommonAttribute,
      MetadataType.Interface,
      MetadataType.FunctionalOptionsParameter,
    ]) {
      const icon = getIconForType(type);
      assert.ok('id' in icon);
      assert.strictEqual(icon.color?.id, 'icon.foreground');
    }
    const catalogIcon = getIconForType(MetadataType.Catalog);
    assert.ok('id' in catalogIcon);
    assert.strictEqual(catalogIcon.color, undefined);
  });

  test('calculation charts use separate SVG files for light and dark themes', () => {
    const icon = getIconForType(MetadataType.ChartOfCalculationTypes);
    assert.ok('light' in icon);
    assert.strictEqual(path.basename(icon.light.fsPath), 'chartsOfCalculationType.svg');
    assert.strictEqual(path.basename(path.dirname(icon.light.fsPath)), 'light');
    assert.strictEqual(path.basename(icon.dark.fsPath), 'chartsOfCalculationType.svg');
    assert.strictEqual(path.basename(path.dirname(icon.dark.fsPath)), 'dark');
  });
});
