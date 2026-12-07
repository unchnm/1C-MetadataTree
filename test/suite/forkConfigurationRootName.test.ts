// 1C-MetadataTree: covers configuration names in Designer and EDT exports.
import * as assert from 'assert';
import * as fs from 'fs/promises';
import * as os from 'os';
import * as path from 'path';
import { installVscodeModuleStubForCoreTests } from '../helpers/vscodeModuleStub';

installVscodeModuleStubForCoreTests();
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { readConfigurationRootName } = require('../../src/extension/configurationRootName') as typeof import('../../src/extension/configurationRootName');

suite('Configuration root name', () => {
  test('reads the technical name from Designer and EDT descriptors', async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'cdt-root-name-'));
    try {
      const designer = path.join(dir, 'Configuration.xml');
      const edt = path.join(dir, 'Configuration.mdo');
      await fs.writeFile(designer, '<MetaDataObject><Configuration><Properties><Name>CRM</Name><Synonym>Продажи</Synonym></Properties></Configuration></MetaDataObject>');
      await fs.writeFile(edt, '<mdclass:Configuration xmlns:mdclass="http://g5.1c.ru/v8/dt/metadata/mdclass"><name>CRM_EDT</name></mdclass:Configuration>');
      assert.strictEqual(await readConfigurationRootName(designer), 'CRM');
      assert.strictEqual(await readConfigurationRootName(edt), 'CRM_EDT');
      assert.strictEqual(await readConfigurationRootName(path.join(dir, 'missing.xml')), undefined);
    } finally {
      await fs.rm(dir, { recursive: true, force: true });
    }
  });
});
