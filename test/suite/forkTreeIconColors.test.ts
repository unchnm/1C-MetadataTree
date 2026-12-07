// 1C-MetadataTree: verifies neutral metadata icons.
import * as assert from 'assert';
import { installVscodeModuleStubForCoreTests } from '../helpers/vscodeModuleStub';
import { MetadataType } from '../../src/models/treeNode';

installVscodeModuleStubForCoreTests();
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { getIconForType } = require('../../src/providers/treeIconMapper') as typeof import('../../src/providers/treeIconMapper');

suite('Metadata tree icon colors', () => {
  test('enums and characteristic charts use the neutral theme color', () => {
    for (const type of [MetadataType.Enum, MetadataType.EnumValue, MetadataType.ChartOfCharacteristicTypes]) {
      assert.strictEqual(getIconForType(type).color?.id, 'icon.foreground');
    }
    assert.strictEqual(getIconForType(MetadataType.Catalog).color, undefined);
  });
});
