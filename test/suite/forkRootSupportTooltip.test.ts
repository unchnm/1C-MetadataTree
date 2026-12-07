// 1C-MetadataTree: checks where support information is shown in the tree.
import * as assert from 'assert';
import { MetadataType } from '../../src/models/treeNode';
import { installVscodeModuleStubForCoreTests } from '../helpers/vscodeModuleStub';

installVscodeModuleStubForCoreTests();
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { buildTreeItem } = require('../../src/providers/treeItemBuilder') as typeof import('../../src/providers/treeItemBuilder');

const options = {
  hasChildren: true,
  bindingDeco: undefined,
  isExtensionInfobaseBindingRoot: false,
  rawSearchQuery: '',
  isRegex: false,
  nodeMatchesSearch: false,
  configDirPath: null,
};

suite('Root support tooltip', () => {
  test('shows configuration support and sync status only on hover', () => {
    const item = buildTreeItem({
      id: 'root',
      type: MetadataType.Configuration,
      name: 'CRM',
      properties: {},
    }, {
      ...options,
      supportDecoration: {
        kind: 'configuration',
        mode: 'unknown',
        tooltip: 'Состояние поддержки неизвестно.',
        contextTokens: ['supportUnknown'],
        syncHealth: { state: 'stale', tooltip: 'Состояние синхронизации устарело.' },
      },
    });

    assert.strictEqual(item.label, 'CRM');
    assert.strictEqual(item.description, undefined);
    assert.match(String(item.tooltip), /Состояние поддержки неизвестно/);
    assert.match(String(item.tooltip), /Состояние синхронизации устарело/);
  });

  test('preserves support indicators on individual metadata objects', () => {
    const item = buildTreeItem({
      id: 'Catalog.Customer',
      type: MetadataType.Catalog,
      name: 'Customer',
      properties: {},
    }, {
      ...options,
      supportDecoration: {
        kind: 'object',
        objectId: 'customer',
        effectiveMode: 'notEditable',
        locked: true,
        iconIntent: 'lock',
        tooltip: 'Объект заблокирован.',
        contextTokens: ['supportLocked'],
      },
    });

    assert.strictEqual(item.description, '🔒 поддержка: заблокирован');
    assert.match(String(item.tooltip), /Объект заблокирован/);
  });
});
