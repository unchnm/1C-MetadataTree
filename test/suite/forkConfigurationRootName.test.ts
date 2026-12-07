// 1C-MetadataTree: covers configuration names in descriptors and tree caches.
import * as assert from 'assert';
import * as fs from 'fs/promises';
import * as os from 'os';
import * as path from 'path';
import { installVscodeModuleStubForCoreTests } from '../helpers/vscodeModuleStub';

installVscodeModuleStubForCoreTests();
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { DesignerParser } = require('../../src/parsers/designerParser') as typeof import('../../src/parsers/designerParser');
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { EdtParser } = require('../../src/parsers/edtParser') as typeof import('../../src/parsers/edtParser');
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { loadTreeFromCache, saveTreeToCache } = require('../../src/utils/diskCache') as typeof import('../../src/utils/diskCache');

suite('Configuration root name', () => {
  let dir: string;
  let cacheDir: string;

  setup(async () => {
    dir = await fs.mkdtemp(path.join(os.tmpdir(), 'cdt-root-name-'));
    cacheDir = path.join(dir, 'storage');
  });

  teardown(async () => {
    await fs.rm(dir, { recursive: true, force: true });
  });

  test('Designer caches the technical name and rebuilds entries from older versions', async () => {
    const descriptor = path.join(dir, 'Configuration.xml');
    await fs.writeFile(descriptor, '<MetaDataObject><Configuration><Properties><Name>CRM</Name><Synonym>Продажи</Synonym></Properties></Configuration></MetaDataObject>');
    const root = await DesignerParser.parseStructureOnly(dir);
    assert.strictEqual(root.properties.configurationName, 'CRM');
    await saveTreeToCache(cacheDir, dir, root);
    assert.strictEqual((await loadTreeFromCache(cacheDir, dir))?.properties.configurationName, 'CRM');

    const entriesDir = path.join(cacheDir, '1cviewer-tree-cache');
    const [entryName] = await fs.readdir(entriesDir);
    const entryPath = path.join(entriesDir, entryName);
    const entry = JSON.parse(await fs.readFile(entryPath, 'utf8')) as Record<string, unknown>;
    entry.version = '1.0';
    await fs.writeFile(entryPath, JSON.stringify(entry));
    assert.strictEqual(await loadTreeFromCache(cacheDir, dir), null);
  });

  test('EDT caches and validates the name using Configuration.mdo', async () => {
    const folder = path.join(dir, 'src', 'Configuration');
    await fs.mkdir(folder, { recursive: true });
    const descriptor = path.join(folder, 'Configuration.mdo');
    await fs.writeFile(descriptor, '<mdclass:Configuration xmlns:mdclass="http://g5.1c.ru/v8/dt/metadata/mdclass"><name>CRM_EDT</name></mdclass:Configuration>');
    const root = await EdtParser.parseStructureOnly(dir);
    assert.strictEqual(root.properties.configurationName, 'CRM_EDT');
    await saveTreeToCache(cacheDir, dir, root, undefined, descriptor);
    const cached = await loadTreeFromCache(cacheDir, dir, descriptor);
    assert.strictEqual(cached?.properties.configurationName, 'CRM_EDT');
    assert.strictEqual(cached?.filePath, descriptor);

    await fs.writeFile(descriptor, '<mdclass:Configuration><name>Renamed</name></mdclass:Configuration>');
    assert.strictEqual(await loadTreeFromCache(cacheDir, dir, descriptor), null);
    assert.strictEqual((await EdtParser.parseStructureOnly(dir)).properties.configurationName, 'Renamed');
  });

  test('a descriptor with no technical name leaves the fallback available', async () => {
    await fs.writeFile(path.join(dir, 'Configuration.xml'), '<Configuration><Properties><Synonym>Продажи</Synonym></Properties></Configuration>');
    assert.strictEqual((await DesignerParser.parseStructureOnly(dir)).properties.configurationName, undefined);
  });
});
