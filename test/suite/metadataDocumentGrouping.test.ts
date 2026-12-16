// 1C-MetadataTree: covers document-related folders in the metadata tree.
import * as assert from 'assert';
import * as path from 'path';
import { MetadataType, type TreeNode } from '../../src/models/treeNode';
import { fakeTreeLoadContext } from '../helpers/fakeTreeLoadContext';
import { installVscodeModuleStubForCoreTests } from '../helpers/vscodeModuleStub';

installVscodeModuleStubForCoreTests();
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { MetadataTreeDataProvider } = require('../../src/providers/treeDataProvider') as typeof import('../../src/providers/treeDataProvider');
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { MetadataParser } = require('../../src/parsers/metadataParser') as typeof import('../../src/parsers/metadataParser');
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { ConfigFormat } = require('../../src/parsers/formatDetector') as typeof import('../../src/parsers/formatDetector');
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { normalizeEmptyPlaceholderTree } = require('../../src/utils/treeNormalization') as typeof import('../../src/utils/treeNormalization');
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { isRootObjectCreateInTypeFolder } = require('../../src/services/elementOperations') as typeof import('../../src/services/elementOperations');

suite('Document type grouping', () => {
  for (const format of [ConfigFormat.Designer, ConfigFormat.EDT]) {
    test(`${format}: auxiliary folders survive document loading and are reachable by search and file navigation`, async () => {
      const provider = new MetadataTreeDataProvider();
      const configPath = path.resolve('document-grouping-test');
      const context = fakeTreeLoadContext(configPath, format);
      const root: TreeNode = { id: 'root', name: 'Configuration', type: MetadataType.Configuration, properties: {} };
      normalizeEmptyPlaceholderTree(root, { configPath, format });
      normalizeEmptyPlaceholderTree(root, { configPath, format });
      const documents = root.children?.find((node) => node.id === 'Documents');
      assert.ok(documents);
      assert.deepStrictEqual(documents.children?.map((node) => node.id), ['DocumentNumerators', 'Sequences']);
      assert.ok(!root.children?.some((node) => ['DocumentNumerators', 'Sequences'].includes(node.id)));

      const [numerators, sequences] = documents.children!;
      const metadataPath = format === ConfigFormat.EDT ? path.join(configPath, 'src') : configPath;
      assert.strictEqual(numerators.filePath, path.join(metadataPath, 'DocumentNumerators'));
      assert.strictEqual(sequences.filePath, path.join(metadataPath, 'Sequences'));
      assert.ok(isRootObjectCreateInTypeFolder(numerators));
      assert.ok(isRootObjectCreateInTypeFolder(sequences));

      const originalParse = MetadataParser.parseTypeIndex;
      MetadataParser.parseTypeIndex = async (_configPath, folderId) => {
        switch (folderId) {
          case 'Documents':
            return [{ id: 'Documents.Order', name: 'Order', type: MetadataType.Document, properties: {} }];
          case 'DocumentNumerators':
            return [{ id: 'DocumentNumerators.Numbering', name: 'Numbering', type: MetadataType.DocumentNumerator, properties: {} }];
          case 'Sequences':
            return [{ id: 'Sequences.Posting', name: 'Posting', type: MetadataType.Sequence, properties: {} }];
          default:
            return [];
        }
      };
      try {
        provider.setRootNode(root, context);
        const children = await provider.getChildren(documents);
        assert.deepStrictEqual(children.map((node) => node.id), ['DocumentNumerators', 'Sequences', 'Documents.Order']);
        assert.strictEqual(provider.getParent(sequences), documents);
        assert.deepStrictEqual((await provider.getChildren(numerators)).map((node) => node.id), ['DocumentNumerators.Numbering']);
        const posting = await provider.findNodeByLocation({ configRoot: configPath, objectType: 'Sequences', objectName: 'Posting' });
        assert.strictEqual(posting?.id, 'Sequences.Posting');
        assert.deepStrictEqual((await provider.getChildren(sequences)).map((node) => node.id), ['Sequences.Posting']);
        assert.ok(posting);
        posting.children = [];
        normalizeEmptyPlaceholderTree(root, { configPath, format });
        assert.strictEqual(sequences.children?.[0], posting);
        assert.ok(posting.children?.some((child) => child.id === 'Dimensions'));

        provider.setSearchQuery('Posting');
        assert.deepStrictEqual((await provider.getChildren(documents)).map((node) => node.id), ['Sequences']);
        provider.setSearchQuery('');
        provider.invalidateLoadedChildren(documents);
        const reloaded = await provider.getChildren(documents);
        assert.strictEqual(reloaded[0], numerators);
        assert.strictEqual(reloaded[1], sequences);
        assert.strictEqual(reloaded[2]?.id, 'Documents.Order');
      } finally {
        provider.dispose();
        MetadataParser.parseTypeIndex = originalParse;
      }
    });
  }
});
