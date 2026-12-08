import { getMetadataTypeDescriptorByFolder } from '../constants/metadataTypeDescriptors';
// 1C-MetadataTree: begin document type grouping
import { getDocumentAuxiliaryFolders, isGroupedDocumentTypeFolder } from '../utils/documentTypeGrouping';
// 1C-MetadataTree: end document type grouping
import { MetadataType, type TreeNode } from '../models/treeNode';

/** Returns true for registered type folders in the configuration tree. */
export function isTypeIndexFolder(root: TreeNode, node: TreeNode): boolean {
  const descriptor = getMetadataTypeDescriptorByFolder(node.id);
  if (!descriptor || node.type !== descriptor.type) {
    return false;
  }
  if (node.parent === root) {
    return root.type === MetadataType.Configuration;
  }
  // 1C-MetadataTree: begin recognize grouped document type folders
  if (root.type === MetadataType.Configuration && isGroupedDocumentTypeFolder(node, root)) {
    return true;
  }
  // 1C-MetadataTree: end recognize grouped document type folders
  return node.parent?.id === 'Common'
    && node.parent.type === MetadataType.Unknown
    && node.parent.parent === root
    && root.type === MetadataType.Configuration;
}

export function getTypeIndexFolders(root: TreeNode): TreeNode[] {
  if (root.type !== MetadataType.Configuration) {
    return [];
  }
  const folders: TreeNode[] = [];
  for (const child of root.children ?? []) {
    if (isTypeIndexFolder(root, child)) {
      folders.push(child);
    }
    // 1C-MetadataTree: begin discover nested document type folders
    if (child.parent === root) {
      folders.push(...getDocumentAuxiliaryFolders(child));
    }
    // 1C-MetadataTree: end discover nested document type folders
    if (child.id === 'Common' && child.type === MetadataType.Unknown && child.parent === root) {
      for (const commonChild of child.children ?? []) {
        if (isTypeIndexFolder(root, commonChild)) {
          folders.push(commonChild);
        }
      }
    }
  }
  return folders;
}

export function isTypeIndexLoaded(node: TreeNode): boolean {
  // 1C-MetadataTree: begin group folders do not count as loaded document objects
  return (node.properties as Record<string, unknown> | undefined)?._indexLoaded === true
    || (node.children?.length ?? 0) > getDocumentAuxiliaryFolders(node).length;
  // 1C-MetadataTree: end group folders do not count as loaded document objects
}
